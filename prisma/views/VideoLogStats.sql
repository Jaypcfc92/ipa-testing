-- public."VideoLogStats" source

CREATE OR REPLACE VIEW public."VideoLogStats"
AS WITH first_events AS (
         SELECT "Log"."userId",
            "Log".url,
            min("Log"."createdAt") AS first_event_time
           FROM "Log"
          WHERE "Log".type = 'video'::text
          GROUP BY "Log"."userId", "Log".url
        ), last_events AS (
         SELECT "Log"."userId",
            "Log".url,
            max("Log"."createdAt") FILTER (WHERE "Log".event = 'load page'::text) AS last_event_time
           FROM "Log"
          WHERE "Log".type = 'video'::text
          GROUP BY "Log"."userId", "Log".url
        )
 SELECT u.username,
    v."B" AS url,
    COALESCE(count(
        CASE
            WHEN l.event = 'load page'::text THEN 1
            ELSE NULL::integer
        END), 0::bigint) AS link_abierto,
    COALESCE(count(
        CASE
            WHEN l.event = 'ended'::text THEN 1
            ELSE NULL::integer
        END), 0::bigint) AS veces_video_reproducido,
    to_char(fe.first_event_time, 'YYYY-MM-DD'::text) AS fecha_primer_evento,
    (fe.first_event_time - '05:00:00'::interval)::time without time zone AS hora_primer_evento,
        CASE
            WHEN fe.first_event_time = le.last_event_time THEN NULL::text
            ELSE to_char(le.last_event_time, 'YYYY-MM-DD'::text)
        END AS fecha_ultimo_evento,
        CASE
            WHEN fe.first_event_time = le.last_event_time THEN NULL::time without time zone
            ELSE (le.last_event_time - '05:00:00'::interval)::time without time zone
        END AS hora_ultimo_evento
   FROM "User" u
     JOIN "Group" g ON u."group" = g.name
     JOIN "_GroupToVideo" v ON g.id = v."A"
     LEFT JOIN "Log" l ON u.id = l."userId" AND v."B" = l.url
     LEFT JOIN first_events fe ON u.id = fe."userId" AND v."B" = fe.url
     LEFT JOIN last_events le ON u.id = le."userId" AND v."B" = le.url
  WHERE u."group" IS NOT NULL AND l.type = 'video'::text
  GROUP BY u.username, v."B", fe.first_event_time, le.last_event_time
  ORDER BY u.username, v."B";