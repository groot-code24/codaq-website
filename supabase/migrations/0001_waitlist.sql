-- CODAQ waitlist. Only the server, using the secret (service role) key, may touch any of this.

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) <= 254),
  role text check (role in ('owner', 'researcher', 'professional', 'partner', 'other')),
  status text not null default 'pending' check (status in ('pending', 'confirmed')),
  token_hash text unique,
  token_expires_at timestamptz,
  consent_version text not null,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);

-- Keyed hashes only: no email or IP address is stored here. Rows live for less than 24 hours.
create table public.waitlist_attempts (
  id bigint generated always as identity primary key,
  email_key text not null,
  ip_key text not null,
  created_at timestamptz not null default now()
);
create index waitlist_attempts_email on public.waitlist_attempts (email_key, created_at);
create index waitlist_attempts_ip on public.waitlist_attempts (ip_key, created_at);
create index waitlist_attempts_created on public.waitlist_attempts (created_at);

-- Row level security with no policies: nobody but the service role gets in.
alter table public.waitlist enable row level security;
alter table public.waitlist_attempts enable row level security;
revoke all on public.waitlist, public.waitlist_attempts from public, anon, authenticated;
grant select, insert, update, delete on public.waitlist, public.waitlist_attempts to service_role;

-- Attempts go after 23 hours, so an hourly run keeps the 24-hour promise.
-- Sign-ups never confirmed go 30 days after their last link expired.
create function public.waitlist_cleanup() returns void
language sql security invoker set search_path = ''
as $$
  delete from public.waitlist_attempts where created_at < now() - interval '23 hours';
  delete from public.waitlist
    where status = 'pending' and token_expires_at < now() - interval '30 days';
$$;

-- Starts or restarts a sign-up. Limits: 3 an hour per address, 10 an hour per IP.
-- outcome: 'limited' | 'pending' | 'already_confirmed'
create function public.waitlist_begin(
  p_email text,
  p_role text,
  p_token_hash text,
  p_consent_version text,
  p_email_key text,
  p_ip_key text
) returns table (outcome text, entry_id uuid)
language plpgsql security invoker set search_path = ''
as $$
declare
  v_id uuid;
  v_status text;
begin
  -- Parallel attempts wait for each other, so the limits cannot be raced.
  perform pg_catalog.pg_advisory_xact_lock(1, pg_catalog.hashtext(p_email_key));
  perform pg_catalog.pg_advisory_xact_lock(2, pg_catalog.hashtext(p_ip_key));
  perform public.waitlist_cleanup();

  if (select count(*) from public.waitlist_attempts a
      where a.email_key = p_email_key and a.created_at > now() - interval '1 hour') >= 3
    or (select count(*) from public.waitlist_attempts a
      where a.ip_key = p_ip_key and a.created_at > now() - interval '1 hour') >= 10
  then
    return query select 'limited'::text, null::uuid;
    return;
  end if;

  insert into public.waitlist_attempts (email_key, ip_key) values (p_email_key, p_ip_key);

  insert into public.waitlist as w (email, role, token_hash, token_expires_at, consent_version)
  values (p_email, p_role, p_token_hash, now() + interval '48 hours', p_consent_version)
  on conflict (email) do update set
    role = coalesce(excluded.role, w.role),
    token_hash = excluded.token_hash,
    token_expires_at = excluded.token_expires_at,
    consent_version = excluded.consent_version
    where w.status = 'pending'
  returning w.id into v_id;

  if v_id is not null then
    return query select 'pending'::text, v_id;
    return;
  end if;

  -- Already confirmed: leave the record exactly as it is.
  select w.id into v_id from public.waitlist w where w.email = p_email;
  return query select 'already_confirmed'::text, v_id;
end;
$$;

-- Confirms once. A used, unknown or expired token returns false.
create function public.waitlist_confirm(p_token_hash text) returns boolean
language plpgsql security invoker set search_path = ''
as $$
begin
  update public.waitlist
    set status = 'confirmed', confirmed_at = now(), token_hash = null, token_expires_at = null
    where token_hash = p_token_hash and status = 'pending' and token_expires_at > now();
  return found;
end;
$$;

create function public.waitlist_remove(p_id uuid) returns void
language sql security invoker set search_path = ''
as $$
  delete from public.waitlist where id = p_id;
$$;

revoke execute on function
  public.waitlist_cleanup(),
  public.waitlist_begin(text, text, text, text, text, text),
  public.waitlist_confirm(text),
  public.waitlist_remove(uuid)
from public, anon, authenticated;
grant execute on function
  public.waitlist_cleanup(),
  public.waitlist_begin(text, text, text, text, text, text),
  public.waitlist_confirm(text),
  public.waitlist_remove(uuid)
to service_role;
