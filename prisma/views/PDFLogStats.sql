-- public."PDFLogStats" source

CREATE OR REPLACE VIEW public."PDFLogStats"
AS WITH first_events AS (
         SELECT "Log"."userId",
            "Log".url,
            min("Log"."createdAt") AS first_event_time
           FROM "Log"
          WHERE "Log".type = 'pdf'::text
          GROUP BY "Log"."userId", "Log".url
        ), last_events AS (
         SELECT "Log"."userId",
            "Log".url,
            max("Log"."createdAt") AS last_event_time
           FROM "Log"
          WHERE "Log".type = 'pdf'::text AND NOT ("Log"."createdAt" IN ( SELECT min("Log_1"."createdAt") AS min
                   FROM "Log" "Log_1"
                  WHERE "Log_1".type = 'pdf'::text
                  GROUP BY "Log_1"."userId", "Log_1".url))
          GROUP BY "Log"."userId", "Log".url
        )
 SELECT u.username,
    v."B" AS url,
    COALESCE(count(
        CASE
            WHEN l.event = 'load page'::text THEN 1
            ELSE NULL::integer
        END), 0::bigint) AS link_abierto,
    to_char(fe.first_event_time, 'YYYY-MM-DD'::text) AS fecha_primer_evento,
    (fe.first_event_time - '05:00:00'::interval)::time without time zone AS hora_primer_evento,
    to_char(le.last_event_time, 'YYYY-MM-DD'::text) AS fecha_ultimo_evento,
    (le.last_event_time - '05:00:00'::interval)::time without time zone AS hora_ultimo_evento
   FROM "User" u
     JOIN "Group" g ON u."group" = g.name
     JOIN "_GroupToVideo" v ON g.id = v."A"
     LEFT JOIN "Log" l ON u.id = l."userId" AND v."B" = l.url
     LEFT JOIN first_events fe ON u.id = fe."userId" AND v."B" = fe.url
     LEFT JOIN last_events le ON u.id = le."userId" AND v."B" = le.url
  WHERE u."group" IS NOT NULL AND l.type = 'pdf'::text
  GROUP BY u.username, v."B", fe.first_event_time, le.last_event_time
  ORDER BY u.username, v."B";