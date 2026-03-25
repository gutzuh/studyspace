# ROADMAP STUDYSPACE

Plano oficial de desenvolvimento do STUDYSPACE, com abordagem Markdown-first e IA como copiloto sob demanda.

## Visao

Criar uma plataforma de estudos com escrita limpa, organizacao academica e recursos de IA discretos, sem poluir a interface.

## Pilares

- Editor Markdown como area central (inspiracao Obsidian)
- Organizacao academica (tarefas + cronograma)
- Personalizacao por temas
- IA complementar e opcional

## Diretriz de IA

- Priorizar modelos gratuitos `:free` do OpenRouter
- Manter bloqueio de modelos pagos por padrao no backend
- Expor recursos de IA por botoes contextuais (sob demanda)
- Preservar saidas em formato Markdown para integracao direta nas notas

## Fases

1. Conceituacao e design
- MVP: tarefas, cronograma e editor Markdown
- Visual galactico azul/roxo e foco em legibilidade
- Planejamento de sistema de temas

2. Setup e estrutura base
- Next.js + TypeScript + Tailwind
- Organizacao de componentes, utilitarios e API
- Layout principal preparado para temas

3. Funcionalidades de organizacao e edicao
- CRUD de tarefas
- Calendario academico
- Editor Markdown com preview e atalhos essenciais
- Persistencia com Supabase

4. Recursos de IA complementares
- Route Handler seguro para OpenRouter
- Resumo de notas
- Flashcards automáticos
- Explicacao simplificada
- Evolucoes: voz para texto, autocomplete e sugestoes personalizadas

5. Polimento e UX
- Temas claro/escuro/custom
- Responsividade completa
- Busca interna otimizada
- Notificacoes configuraveis

6. Expansao
- Integracao bidirecional com Google Agenda

## Estado atual

- Workspace Markdown com preview implementado
- Acoes de IA sob demanda no fluxo Markdown
- Sistema inicial de temas implementado
- Endpoint `/api/chat` ativo com politica de modelos gratuitos
