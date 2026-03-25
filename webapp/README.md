# STUDYSPACE Web App

Aplicacao web para organizacao academica com foco em escrita Markdown e IA complementar via OpenRouter.

Identidade visual atual: base galactica azul/roxo com temas alternativos.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS v4
- Route Handler para proxy seguro de IA

## Funcionalidades MVP ja implementadas

- Workspace Markdown com edicao e preview lado a lado
- Acoes de IA sob demanda no Markdown (resumo, flashcards, explicacao simplificada)
- Painel de tarefas com CRUD local (criar, concluir e remover)
- Cronograma academico com eventos principais
- Assistente de IA com selecao de modelos gratuitos
- Sistema de temas (Galaxy, Midnight, Paper)
- Modo Deep Work para reduzir distracoes visuais

## Politica de IA gratuita (OpenRouter)

- O projeto prioriza modelos gratuitos do OpenRouter (sufixo `:free`).
- O backend bloqueia modelos pagos por padrao.
- Para liberar modelos pagos em ambiente especifico, use `OPENROUTER_FREE_ONLY=false`.
- A disponibilidade de modelos gratuitos pode variar conforme a OpenRouter.

## Diretriz de UX

- Interface minimalista inspirada no Obsidian
- Markdown como superficie principal de trabalho
- IA discreta, acionada por contexto/acao do usuario

## Setup local

1. Instale dependencias:

```bash
npm install
```

2. Configure variaveis de ambiente:

```bash
cp .env.example .env.local
```

3. Preencha a chave da OpenRouter em `.env.local`:

```env
OPENROUTER_API_KEY=or-v1-sua-chave
OPENROUTER_REFERER=http://localhost:3000
OPENROUTER_FREE_ONLY=true
```

4. Rode em desenvolvimento:

```bash
npm run dev
```

5. Validacao de qualidade:

```bash
npm run lint
npm run build
```

## Endpoint de IA

- `POST /api/chat`
- Arquivo: `app/api/chat/route.ts`
- Envia mensagens para OpenRouter sem expor a chave no frontend
- Modo padrao: apenas modelos gratuitos

## Backend de API Keys e Addons (MVP)

- Autenticacao backend por header: `Authorization: Bearer <user-id>`
- Alternativa para testes locais: `x-user-id: <user-id>`
- Rate limit de chat por usuario: `CHAT_RATE_LIMIT_PER_MINUTE` (padrao: 30)
- Timeout de chamada ao provedor: `CHAT_REQUEST_TIMEOUT_MS` (padrao: 45000)
- Chaves por usuario em memoria com criptografia no processo (nao persistente)

### Endpoints novos

- `GET /api/keys`: lista metadados de chaves do usuario
- `PUT /api/keys`: salva/atualiza chave de provider
	- Body: `{ "provider": "openrouter", "apiKey": "or-v1-..." }`
- `DELETE /api/keys`: remove chave de provider
	- Body: `{ "provider": "openrouter" }`
- `GET /api/addons/market`: lista catalogo interno de addons
- `GET /api/addons/install`: lista addons instalados do usuario
- `POST /api/addons/install`: instala/habilita/desabilita/remove addon
	- Body: `{ "addonId": "addon-summary-pro", "action": "install|enable|disable|uninstall" }`
- `GET /api/usage`: resumo de consumo do usuario (requisicoes/tokens/erros)
- `GET /api/admin/overview`: visao global do backend (protegida por `x-admin-token`)

## Dashboard Admin

- Path: `/admin`
- Preencha `ADMIN_DASHBOARD_TOKEN` no `.env.local`
- No painel, informe o token para consultar o endpoint `/api/admin/overview`
- O dashboard mostra: totais de chaves/addons, erros, tokens, latencia media, top usuarios e eventos recentes

### Importante para producao

- O armazenamento atual e em memoria de processo (MVP backend-first).
- Para producao, trocar por banco (ex.: Supabase Postgres + RLS) e manter servicos atuais como camada de dominio.
- Defina `BACKEND_MASTER_KEY` com segredo forte para criptografia das chaves no servidor.

## Proximas entregas sugeridas

- Persistencia de tarefas e eventos com Supabase
- Autenticacao de usuarios
- Notificacoes e tema escuro
