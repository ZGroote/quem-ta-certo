# Quem Tá Certo?

> Você discute. A gente julga.

Uma pessoa abre um caso e conta sua versão. A outra parte recebe um link e conta a dela. A IA julga: % de razão para cada lado, veredito, justificativa, sentença engraçada e sugestão. O resultado vira um card para compartilhar.

- [Briefing do MVP](docs/briefing.md)
- [Fluxo da demo em vídeo](docs/fluxo-video-demo.md)

Primeiro web (mobile-first, sem instalar), depois Android/iOS.

## Stack

Um código só para **web, iOS e Android**: Expo Router (SDK 58) com rotas de API no servidor (`src/app/api`).
- IA: Claude Haiku 5.5 (`src/lib/server/judge.ts`), chave só no servidor.
- Banco: Supabase (`supabase/migrations`), acessado só pelo servidor. Sem `SUPABASE_URL`, usa memória (dev).
- Sem `ANTHROPIC_API_KEY` em dev, o veredito é fictício para testar a interface.

## Rodar

```bash
npm install
cp .env.example .env.local   # preencha as chaves
npx expo start               # w = navegador, ou escaneie o QR com o Expo Go
bash scripts/check-api.sh    # teste da API (com o servidor rodando)
```
