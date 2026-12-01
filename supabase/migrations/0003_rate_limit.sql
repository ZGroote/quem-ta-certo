-- Hashed client IP per judged case, to cap AI spend per person (raw IPs are never stored).
create table public.judge_log (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index judge_log_ip_time on public.judge_log (ip_hash, created_at desc);
alter table public.judge_log enable row level security;
revoke all on public.judge_log from anon, authenticated;
grant select, insert, delete on public.judge_log to service_role;
