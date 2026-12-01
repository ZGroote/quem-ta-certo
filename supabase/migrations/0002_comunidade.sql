-- Optional login, public cases (both sides consent), community votes, reports, admin.
-- Everything is server-only (service_role), same as cases.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text check (char_length(display_name) <= 30),
  is_admin boolean not null default false,
  banned boolean not null default false,
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name) values (new.id, left(split_part(new.email, '@', 1), 30));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.cases
  add column owner_token text,
  add column owner_id uuid references auth.users on delete set null,
  add column answerer_id uuid references auth.users on delete set null,
  add column public_a boolean not null default false,
  add column public_b boolean not null default false,
  -- only duels can go public: in "rapido" the other side never agreed to anything
  add column is_public boolean generated always as (public_a and public_b and mode = 'duelo') stored,
  add column hidden boolean not null default false,
  add column votes_a int not null default 0,
  add column votes_b int not null default 0,
  add column funny_count int not null default 0,
  add column report_count int not null default 0;

create index cases_public_funny on public.cases (funny_count desc) where is_public and not hidden;
create index cases_public_recent on public.cases (created_at desc) where is_public and not hidden;
create index cases_owner on public.cases (owner_id);
create index cases_answerer on public.cases (answerer_id);

create table public.votes (
  case_id uuid not null references public.cases on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  side text check (side in ('a', 'b')),
  funny boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (case_id, user_id)
);

-- Recount instead of +/-1 so counters can't drift.
create function public.recount_votes() returns trigger language plpgsql set search_path = '' as $$
declare cid uuid := coalesce(new.case_id, old.case_id);
begin
  update public.cases set
    votes_a = (select count(*) from public.votes where case_id = cid and side = 'a'),
    votes_b = (select count(*) from public.votes where case_id = cid and side = 'b'),
    funny_count = (select count(*) from public.votes where case_id = cid and funny)
  where id = cid;
  return null;
end $$;
create trigger votes_recount after insert or update or delete on public.votes for each row execute function public.recount_votes();

create table public.reports (
  id bigint generated always as identity primary key,
  case_id uuid not null references public.cases on delete cascade,
  reporter_id uuid references auth.users on delete set null,
  reason text not null check (char_length(reason) <= 300),
  status text not null default 'aberta' check (status in ('aberta', 'resolvida', 'ignorada')),
  created_at timestamptz not null default now(),
  unique (case_id, reporter_id)
);

-- ponytail: auto-hide at 3 reports until an admin reviews; tune the threshold when traffic is real.
create function public.count_report() returns trigger language plpgsql set search_path = '' as $$
begin
  update public.cases set report_count = report_count + 1, hidden = hidden or report_count + 1 >= 3 where id = new.case_id;
  return null;
end $$;
create trigger reports_count after insert on public.reports for each row execute function public.count_report();

alter table public.profiles enable row level security;
alter table public.votes enable row level security;
alter table public.reports enable row level security;
revoke all on public.profiles, public.votes, public.reports from anon, authenticated;
grant select, insert, update, delete on public.profiles, public.votes, public.reports to service_role;
grant delete on public.cases to service_role;
revoke execute on function public.handle_new_user, public.recount_votes, public.count_report from public, anon, authenticated;
