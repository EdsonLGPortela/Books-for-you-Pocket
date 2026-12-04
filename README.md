# Books for Your Pocket

Plataforma brasileira para descobrir livros, quadrinhos e mangás e, como visão de produto, encontrar ofertas reais. O estado atual reúne uma API de catálogo e uma primeira interface web de listagem; a plataforma completa de descoberta e comparação de ofertas ainda está em construção.

## Implementado

- **Backend:** API FastAPI com consultas de catálogo, ofertas e histórico de preços, busca Google Books e importação de volumes para o catálogo.
- **Frontend:** Next.js 16.4.6, React 19.3.0, TypeScript e CSS Modules. A página inicial exibe uma listagem de obras com busca por título, filtro por tipo e paginação.
- **Importação:** `POST /api/v1/catalog/imports/google-books`, com persistência idempotente e transação controlada pela rota.

Configure `NEXT_PUBLIC_API_BASE_URL` para apontar o frontend à API. No backend, `GOOGLE_BOOKS_API_KEY` é opcional.

## Limitações atuais

A interface cobre apenas a primeira listagem de catálogo; os cards usam placeholder para capa. Não há telas implementadas de detalhes, ofertas, comparação de preços ou recomendações. Também não há integração funcional com Open Library, ingestão automática de ofertas, integração com lojas ou atualização automatizada de preços. A pesquisa inteligente em linguagem natural com IA é uma visão futura aprovada, ainda sem implementação nem fornecedor/modelo escolhido.

Consulte a [visão do projeto](docs/01-project-overview.md), a [arquitetura](docs/02-architecture.md) e o [status e roadmap](docs/10-roadmap-and-status.md) para detalhes e limitações.
