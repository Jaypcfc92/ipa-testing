-- DROP PROCEDURE public.upsert_log_from_tmp(text);

CREATE OR REPLACE PROCEDURE public.upsert_log_from_tmp(IN trx_id text)
 LANGUAGE plpgsql
AS $procedure$
BEGIN

    -- Update existing rows in the Log table
    UPDATE public."Log" l
    SET
      url = t.url,
      "event" = t."event",
      "type" = t."type",
      status = t.status,
      "userId" = t."userId",
      duration = t.duration,
      "currentTime" = t."currentTime"
    FROM public."TMP_LogInsert" t
    WHERE l.id = t.id
      AND t."trxId" = trx_id;

    -- Insert new rows into the Log table
insert
    into
    public."Log" (id,
    url,
    "event",
    "type",
    status,
    "userId",
    "createdAt",
    "duration",
    "currentTime")
select
    t.id,
    t.url,
    t."event",
    t."type",
    'processed',
    t."userId",
    t."createdAt",
    t.duration,
    t."currentTime"
from
    public."TMP_LogInsert" t
where
    t."trxId" = trx_id
    and exists (
    select
        1
    from
        public."User" u
    where
        u.id = t."userId"
  )
    and not exists (
    select
        1
    from
        public."Log" l
    where
        l.id = t.id
  );

    -- Delete rows from TMP_LogInsert 
    DELETE FROM public."TMP_LogInsert"
    WHERE "trxId" = trx_id;
END;
$procedure$
;