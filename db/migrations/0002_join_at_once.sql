-- Joining takes one step: whoever submits the form is on the list, with no link to press first.

-- The confirmation link and everything it needed go.
drop function public.waitlist_begin(text, text, text, text, text, text);
--> next
drop function public.waitlist_confirm(text);
--> next
drop function public.waitlist_unfinished(integer);
--> next
-- Nobody who was still unconfirmed agreed to this, so they are not carried over.
delete from public.waitlist where status = 'pending';
--> next
alter table public.waitlist
  drop column status,
  drop column token_hash,
  drop column token_expires_at,
  drop column confirmed_at;
--> next

-- Attempts only matter for an hour.
create or replace function public.waitlist_cleanup() returns void
language sql security invoker set search_path = ''
as $$
  delete from public.waitlist_attempts where created_at < now() - interval '1 hour';
$$;
--> next

-- Puts an address on the list. Limits: 3 an hour per address, 10 an hour per IP.
-- outcome: 'limited' | 'joined' | 'already_joined'
create function public.waitlist_join(
  p_email text,
  p_role text,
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

  insert into public.waitlist as w (email, role, consent_version)
  values (p_email, p_role, p_consent_version)
  on conflict (email) do nothing
  returning w.id into v_id;

  if v_id is not null then
    return query select 'joined'::text, v_id;
    return;
  end if;

  -- Already there: leave the record exactly as it is.
  select w.id into v_id from public.waitlist w where w.email = p_email;
  return query select 'already_joined'::text, v_id;
end;
$$;
--> next

-- People with a step still open. Missing thank-you emails come first, so that a newsletter list
-- that cannot be reached never holds them up. Ten minutes leaves the first try time to finish.
create function public.waitlist_unfinished(p_limit integer)
returns table (entry_id uuid, entry_email text, welcomed boolean, on_newsletter boolean)
language sql security invoker set search_path = ''
as $$
  select w.id, w.email, w.welcomed_at is not null, w.newsletter_at is not null
  from public.waitlist w
  where (w.welcomed_at is null or w.newsletter_at is null)
    and w.created_at < now() - interval '10 minutes'
  order by w.welcomed_at is not null, w.created_at limit p_limit;
$$;
--> next

revoke execute on function
  public.waitlist_join(text, text, text, text, text),
  public.waitlist_unfinished(integer)
from public;
