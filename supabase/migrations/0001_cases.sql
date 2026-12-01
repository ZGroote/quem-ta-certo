-- Cases are only touched by the server (service-role key). RLS on with no policies = anon/publishable key sees nothing.
create table public.cases (
  id uuid primary key,
  created_at timestamptz not null default now(),
  title text not null check (char_length(title) <= 80),
  category text not null,
  judge text not null,
  mode text not null check (mode in ('rapido', 'duelo')),
  name_a text not null check (char_length(name_a) <= 30),
  name_b text not null check (char_length(name_b) <= 30),
  story_a text not null check (char_length(story_a) <= 2000),
  story_b text check (char_length(story_b) <= 2000),
  invite_token text not null,
  status text not null default 'aguardando' check (status in ('aguardando', 'julgado')),
  verdict jsonb
);

alter table public.cases enable row level security;
revoke all on public.cases from anon, authenticated;
grant select, insert, update on public.cases to service_role;
