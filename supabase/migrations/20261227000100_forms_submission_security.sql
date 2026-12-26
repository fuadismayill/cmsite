create table if not exists private.form_rate_limits (
  bucket text primary key,
  window_started_at timestamptz not null,
  hits integer not null check (hits >= 0)
);
revoke all on table private.form_rate_limits from public, anon, authenticated;

create or replace function public.consume_form_rate_limit(bucket text)
returns boolean
language plpgsql
security definer
set search_path=''
as $$
declare
  current_hits integer;
begin
  if bucket is null or bucket !~ '^[a-f0-9]{64}$' then
    raise exception 'Invalid rate-limit bucket';
  end if;

  insert into private.form_rate_limits(bucket, window_started_at, hits)
  values (bucket, clock_timestamp(), 1)
  on conflict (bucket) do update
    set window_started_at = case
          when private.form_rate_limits.window_started_at < clock_timestamp() - interval '15 minutes'
          then clock_timestamp()
          else private.form_rate_limits.window_started_at
        end,
        hits = case
          when private.form_rate_limits.window_started_at < clock_timestamp() - interval '15 minutes'
          then 1
          else private.form_rate_limits.hits + 1
        end
  returning hits into current_hits;

  if random() < 0.01 then
    delete from private.form_rate_limits
    where window_started_at < clock_timestamp() - interval '1 day';
  end if;

  return current_hits <= 5;
end;
$$;

revoke all on function public.consume_form_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_form_rate_limit(text) to service_role;

revoke execute on function public.answer_form(uuid, uuid, jsonb) from anon;
