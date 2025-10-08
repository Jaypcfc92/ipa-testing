-- public."UserVideoWatchStatus" source

CREATE OR REPLACE VIEW public."UserVideoWatchStatus"
AS WITH segments AS (
         SELECT l_1."userId",
            l_1.url,
            l_1."currentTime",
            l_1.event,
            date_trunc('day'::text, l_1."createdAt") AS view_date,
            lag(l_1."currentTime") OVER (PARTITION BY l_1."userId", l_1.url, (date_trunc('day'::text, l_1."createdAt")) ORDER BY l_1."createdAt") AS prev_time,
            lag(l_1.event) OVER (PARTITION BY l_1."userId", l_1.url, (date_trunc('day'::text, l_1."createdAt")) ORDER BY l_1."createdAt") AS prev_event,
            lag(l_1."createdAt") OVER (PARTITION BY l_1."userId", l_1.url, (date_trunc('day'::text, l_1."createdAt")) ORDER BY l_1."createdAt") AS prev_createdat
           FROM "Log" l_1
        ), watched_segments AS (
         SELECT s."userId",
            s.url,
            s.view_date,
            s.prev_time AS start_time,
            s."currentTime" AS end_time
           FROM segments s
          WHERE (s.event = ANY (ARRAY['progress'::text, 'time update'::text])) AND (s.prev_event = ANY (ARRAY['play'::text, 'time update'::text, 'progress'::text])) AND s."currentTime" >= s.prev_time
        ), skipped_segments AS (
         SELECT s."userId",
            s.url,
            s.view_date,
            s.prev_time AS skipped_from,
            s."currentTime" AS skipped_to
           FROM segments s
          WHERE (s.event = 'play'::text OR s.event = 'progress'::text OR s.event = 'seeking'::text OR s.event = 'time update'::text) AND (s.prev_event = 'seeking'::text OR s.prev_event = 'pause'::text) AND s."currentTime" > s.prev_time AND NOT (s.event = 'play'::text AND s.prev_event = 'pause'::text)
        UNION ALL
         SELECT s."userId",
            s.url,
            s.view_date,
            s.prev_time AS skipped_from,
            s."currentTime" AS skipped_to
           FROM segments s
          WHERE s.event = 'seeking'::text AND s.prev_event = 'suspended'::text
        ), total_watched_time AS (
         SELECT ws."userId",
            ws.url,
            ws.view_date,
            sum(ws.end_time - ws.start_time) AS total_watched
           FROM watched_segments ws
          GROUP BY ws."userId", ws.url, ws.view_date
        ), total_skipped_time AS (
         SELECT ss."userId",
            ss.url,
            ss.view_date,
            sum(ss.skipped_from - ss.skipped_to) AS total_skipped
           FROM skipped_segments ss
          GROUP BY ss."userId", ss.url, ss.view_date
        ), video_durations AS (
         SELECT "Log".url,
            max("Log".duration) AS duration
           FROM "Log"
          GROUP BY "Log".url
        ), max_time_watched AS (
         SELECT "Log"."userId",
            "Log".url,
            date_trunc('day'::text, "Log"."createdAt") AS view_date,
            max("Log"."currentTime") AS max_time
           FROM "Log"
          WHERE "Log".event = ANY (ARRAY['time update'::text, 'seeked'::text])
          GROUP BY "Log"."userId", "Log".url, (date_trunc('day'::text, "Log"."createdAt"))
        ), log_dates AS (
         SELECT "Log"."userId",
            "Log".url,
            date_trunc('day'::text, "Log"."createdAt") AS view_date,
            min("Log"."createdAt") AS min_createdat,
            max("Log"."createdAt") FILTER (WHERE "Log".event = 'load page'::text) AS max_createdat
           FROM "Log"
          WHERE "Log".type = 'video'::text
          GROUP BY "Log"."userId", "Log".url, (date_trunc('day'::text, "Log"."createdAt"))
        )
 SELECT DISTINCT ON (u.username, v."B", ld.view_date, (COALESCE(twt.total_watched, 0::double precision)), (COALESCE(tst.total_skipped, 0::double precision))) u.username,
    v."B" AS url,
    ld.view_date AS fecha_vista,
        CASE
            WHEN (COALESCE(twt.total_watched, 0::double precision) + COALESCE(tst.total_skipped, 0::double precision)) >= (vd.duration * 0.95::double precision) THEN 'Complete'::text
            ELSE 'Incomplete'::text
        END AS watch_status,
    round((COALESCE(twt.total_watched, 0::double precision) + COALESCE(tst.total_skipped, 0::double precision))::numeric, 2) AS max_time_watched,
    round(COALESCE(twt.total_watched, 0::double precision)::numeric, 2) AS total_watched,
    round(COALESCE(tst.total_skipped, 0::double precision)::numeric, 2) AS total_skipped,
    to_char(ld.min_createdat, 'YYYY-MM-DD'::text) AS fecha_primer_evento,
    (ld.min_createdat - '05:00:00'::interval)::time without time zone AS hora_primer_evento,
        CASE
            WHEN ld.min_createdat = ld.max_createdat THEN NULL::text
            ELSE to_char(ld.max_createdat, 'YYYY-MM-DD'::text)
        END AS fecha_ultimo_evento,
        CASE
            WHEN ld.min_createdat = ld.max_createdat THEN NULL::time without time zone
            ELSE (ld.max_createdat - '05:00:00'::interval)::time without time zone
        END AS hora_ultimo_evento
   FROM "User" u
     JOIN "Group" g ON u."group" = g.name
     JOIN "_GroupToVideo" v ON g.id = v."A"
     LEFT JOIN log_dates ld ON u.id = ld."userId" AND v."B" = ld.url
     LEFT JOIN video_durations vd ON v."B" = vd.url
     LEFT JOIN total_watched_time twt ON u.id = twt."userId" AND v."B" = twt.url AND twt.view_date = ld.view_date
     LEFT JOIN total_skipped_time tst ON u.id = tst."userId" AND v."B" = tst.url AND tst.view_date = ld.view_date
  WHERE u."group" IS NOT NULL
  GROUP BY u.username, v."B", ld.view_date, vd.duration, twt.total_watched, tst.total_skipped, ld.min_createdat, ld.max_createdat
  ORDER BY u.username, v."B", ld.view_date;