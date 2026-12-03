-- Owners can also be listed by email, so an owner is recognised as soon as they
-- sign up and confirm that address. Rows are added from the SQL editor only.

create table public.admin_emails (
  email citext primary key,
  added_at timestamptz not null default now()
);
alter table public.admin_emails enable row level security;
-- No policies: nobody reads or writes this table through the API.

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
      or exists (
        select 1
        from auth.users u
        join public.admin_emails a on a.email = u.email::citext
        where u.id = auth.uid() and u.email_confirmed_at is not null and not u.is_anonymous
      );
$$;
