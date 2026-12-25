-- Messages from the contact page. Only the admin can read them.
create table public.contact_messages (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  name text check (char_length(name) <= 60),
  -- A phone number or an email address, only if the person wants an answer.
  contact text check (char_length(contact) <= 120),
  message text not null check (char_length(message) between 10 and 2000),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index contact_messages_open_idx on public.contact_messages (created_at desc) where closed_at is null;
create index contact_messages_user_idx on public.contact_messages (user_id, created_at desc);

create function public.send_message(p_message text, p_name text default null, p_contact text default null) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_message text := btrim(coalesce(p_message, ''), E' \t\r\n');
  v_name text := nullif(btrim(coalesce(p_name, '')), '');
  v_contact text := nullif(btrim(coalesce(p_contact, '')), '');
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;
  if char_length(v_message) not between 10 and 2000 or char_length(v_name) > 60 or char_length(v_contact) > 120 then
    raise exception 'BAD_MESSAGE';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  if (select count(*) from public.contact_messages
      where user_id = v_user and created_at > now() - interval '1 day') >= 5 then
    raise exception 'MESSAGE_LIMIT';
  end if;
  insert into public.contact_messages (user_id, name, contact, message) values (v_user, v_name, v_contact, v_message);
  return true;
end $$;

create function public.admin_messages()
returns table (id bigint, name text, contact text, message text, sent_on text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  select m.id, m.name, m.contact, m.message, to_char(m.created_at at time zone 'Asia/Dhaka', 'YYYY-MM-DD')
  from public.contact_messages m where m.closed_at is null
  order by m.created_at desc, m.id desc limit 200;
end $$;

create function public.admin_close_message(p_id bigint) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.contact_messages set closed_at = now() where id = p_id and closed_at is null;
  return found;
end $$;

-- ---------- access ----------
alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;
revoke execute on function
  public.send_message(text, text, text), public.admin_messages(), public.admin_close_message(bigint)
  from public, anon, authenticated;
-- The admin functions can be called by anyone signed in, and refuse everyone who is not in public.admins.
grant execute on function
  public.send_message(text, text, text), public.admin_messages(), public.admin_close_message(bigint)
  to authenticated;

notify pgrst, 'reload schema';
