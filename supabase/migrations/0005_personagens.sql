-- Personagem escolhido por cada lado do caso (a reação animada do veredito depende deles). Nulo = sem personagem.
alter table public.cases
  add column char_a text check (char_a in ('malandro','esquentado','santinho','tantofaz','emocionado','deboa')),
  add column char_b text check (char_b in ('malandro','esquentado','santinho','tantofaz','emocionado','deboa'));
