-- CODAQ waitlist, for Neon Postgres. Run by scripts/setup.mjs, once, in one transaction.
-- Each "--> next" line ends a statement: Neon takes them one at a time.

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) <= 254),
  role text check (role in ('owner', 'researcher', 'professional', 'partner', 'other')),
  status text not null default 'pending' check (status in ('pending', 'confirmed')),
  token_hash text unique,
  token_expires_at timestamptz,
  consent_version text not null,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  -- When the "place booked" email went out, and when the address joined the newsletter list.
  welcomed_at timestamptz,
  newsletter_at timestamptz
);
--> next

-- Keyed hashes only: no email or IP address is stored here.
create table public.waitlist_attempts (
  id bigint generated always as identity primary key,
  email_key text not null,
  ip_key text not null,
  created_at timestamptz not null default now()
);
--> next
create index waitlist_attempts_email on public.waitlist_attempts (email_key, created_at);
--> next
create index waitlist_attempts_ip on public.waitlist_attempts (ip_key, created_at);
--> next
create index waitlist_attempts_created on public.waitlist_attempts (created_at);
--> next

-- Row level security with no policies: only the owner, which the website connects as, gets in.
alter table public.waitlist enable row level security;
--> next
alter table public.waitlist_attempts enable row level security;
--> next
revoke all on public.waitlist, public.waitlist_attempts from public;
--> next

-- Attempts only matter for an hour. Sign-ups never confirmed go 30 days after their last link expired.
create function public.waitlist_cleanup() returns void
language sql security invoker set search_path = ''
as $$
  delete from public.waitlist_attempts where created_at < now() - interval '1 hour';
  delete from public.waitlist
    where status = 'pending' and token_expires_at < now() - interval '30 days';
$$;
--> next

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
--> next

-- Confirms once, and returns who. A used, unknown or expired token returns no row.
create function public.waitlist_confirm(p_token_hash text) returns table (entry_id uuid, entry_email text)
language sql security invoker set search_path = ''
as $$
  update public.waitlist w
    set status = 'confirmed', confirmed_at = now(), token_hash = null, token_expires_at = null
    where w.token_hash = p_token_hash and w.status = 'pending' and w.token_expires_at > now()
    returning w.id, w.email;
$$;
--> next

-- Notes that a step after confirming is done: 'welcome' or 'newsletter'.
create function public.waitlist_mark(p_id uuid, p_step text) returns void
language sql security invoker set search_path = ''
as $$
  update public.waitlist set
    welcomed_at = case when p_step = 'welcome' then now() else welcomed_at end,
    newsletter_at = case when p_step = 'newsletter' then now() else newsletter_at end
  where id = p_id;
$$;
--> next

-- Confirmed people with a step still open, oldest first. Ten minutes leaves the first try time to finish.
create function public.waitlist_unfinished(p_limit integer)
returns table (entry_id uuid, entry_email text, welcomed boolean, on_newsletter boolean)
language sql security invoker set search_path = ''
as $$
  select w.id, w.email, w.welcomed_at is not null, w.newsletter_at is not null
  from public.waitlist w
  where w.status = 'confirmed' and (w.welcomed_at is null or w.newsletter_at is null)
    and w.confirmed_at < now() - interval '10 minutes'
  order by w.confirmed_at limit p_limit;
$$;
--> next

create function public.waitlist_find(p_id uuid) returns table (entry_email text, on_newsletter boolean)
language sql security invoker set search_path = ''
as $$
  select w.email, w.newsletter_at is not null from public.waitlist w where w.id = p_id;
$$;
--> next

create function public.waitlist_remove(p_id uuid) returns void
language sql security invoker set search_path = ''
as $$
  delete from public.waitlist where id = p_id;
$$;
--> next

revoke execute on function
  public.waitlist_cleanup(),
  public.waitlist_begin(text, text, text, text, text, text),
  public.waitlist_confirm(text),
  public.waitlist_mark(uuid, text),
  public.waitlist_unfinished(integer),
  public.waitlist_find(uuid),
  public.waitlist_remove(uuid)
from public;
