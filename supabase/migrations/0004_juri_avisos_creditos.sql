-- Júri (técnico = 3 IAs, popular = amigos por link), avisos in-app e estrutura de monetização (créditos, plano, compras).
-- Tudo server-only (service_role), como o resto.

alter table public.profiles
  add column credits int not null default 3 check (credits >= 0),
  add column plan text not null default 'free' check (plan in ('free', 'plus')),
  add column plan_until timestamptz;

create table public.credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  delta int not null,
  reason text not null,
  ref text,
  created_at timestamptz not null default now()
);
create index credit_ledger_user on public.credit_ledger (user_id, created_at desc);

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  product text not null,
  amount_cents int not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  provider text not null default 'teste',
  provider_ref text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index purchases_user on public.purchases (user_id, created_at desc);

create table public.user_judges (
  user_id uuid not null references auth.users on delete cascade,
  judge text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, judge)
);

alter table public.cases
  add column tier text not null default 'padrao' check (tier in ('padrao', 'premium')),
  add column jury_tech_requested boolean not null default false,
  add column jury_tech jsonb,
  add column jury_token text,
  add column jury_a int not null default 0,
  add column jury_b int not null default 0;

create table public.jury_votes (
  case_id uuid not null references public.cases on delete cascade,
  voter_key text not null,
  side text not null check (side in ('a', 'b')),
  created_at timestamptz not null default now(),
  primary key (case_id, voter_key)
);

create function public.recount_jury() returns trigger language plpgsql set search_path = '' as $$
declare cid uuid := coalesce(new.case_id, old.case_id);
begin
  update public.cases set
    jury_a = (select count(*) from public.jury_votes where case_id = cid and side = 'a'),
    jury_b = (select count(*) from public.jury_votes where case_id = cid and side = 'b')
  where id = cid;
  return null;
end $$;
create trigger jury_recount after insert or update or delete on public.jury_votes for each row execute function public.recount_jury();

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  case_id uuid references public.cases on delete cascade,
  kind text not null,
  title text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user on public.notifications (user_id, read, created_at desc);

-- Atomic credit moves: the balance can never go negative or be spent twice.
create function public.spend_credits(uid uuid, amount int, why text, ref text) returns int language plpgsql set search_path = '' as $$
declare remaining int;
begin
  update public.profiles set credits = credits - amount where id = uid and credits >= amount returning credits into remaining;
  if remaining is null then raise exception 'saldo_insuficiente'; end if;
  insert into public.credit_ledger (user_id, delta, reason, ref) values (uid, -amount, why, ref);
  return remaining;
end $$;

create function public.grant_credits(uid uuid, amount int, why text, ref text) returns int language plpgsql set search_path = '' as $$
declare total int;
begin
  update public.profiles set credits = credits + amount where id = uid returning credits into total;
  insert into public.credit_ledger (user_id, delta, reason, ref) values (uid, amount, why, ref);
  return total;
end $$;

alter table public.credit_ledger enable row level security;
alter table public.purchases enable row level security;
alter table public.user_judges enable row level security;
alter table public.jury_votes enable row level security;
alter table public.notifications enable row level security;
revoke all on public.credit_ledger, public.purchases, public.user_judges, public.jury_votes, public.notifications from anon, authenticated;
grant select, insert, update, delete on public.credit_ledger, public.purchases, public.user_judges, public.jury_votes, public.notifications to service_role;
revoke execute on function public.recount_jury, public.spend_credits, public.grant_credits from public, anon, authenticated;
grant execute on function public.spend_credits, public.grant_credits to service_role;
