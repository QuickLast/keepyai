-- Run as postgres in SQL Editor AFTER storing keepyai_project_url and
-- keepyai_push_cron_secret in Vault; names below are literal, values are not.
create extension if not exists pg_cron;
create extension if not exists pg_net;
do $$
begin
  if (select count(*) from vault.decrypted_secrets where name='keepyai_project_url' and decrypted_secret ~ '^https://[a-z0-9]+\.supabase\.co$')<>1
  or (select count(*) from vault.decrypted_secrets where name='keepyai_push_cron_secret' and length(decrypted_secret)>=43)<>1 then
    raise exception 'Missing or invalid KeepyAI Vault configuration.';
  end if;
end $$;
select cron.schedule('keepyai-push-dispatch', '* * * * *', $cron$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'keepyai_project_url') || '/functions/v1/keepyai-push',
    headers := jsonb_build_object('content-type','application/json','x-keepyai-cron',
      (select decrypted_secret from vault.decrypted_secrets where name='keepyai_push_cron_secret')),
    body := '{"action":"dispatch"}'::jsonb,
    timeout_milliseconds := 45000
  );
$cron$);
