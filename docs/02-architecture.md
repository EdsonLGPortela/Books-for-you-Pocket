# Arquitetura

## Arquitetura implementada

O backend é uma aplicação FastAPI organizada em rotas HTTP, schemas Pydantic, services de consulta, models SQLAlchemy e configuração/persistência em `core`. As rotas de catálogo dependem de sessão SQLAlchemy síncrona e delegam consultas aos services. A rota Google Books é assíncrona e recebe um provider construído com o cliente HTTP compartilhado no ciclo de vida da aplicação.

### Consulta ao catálogo

1. FastAPI valida parâmetros de rota e query.
2. A dependência `get_db` abre uma sessão e fecha-a ao final da requisição.
3. O router chama `services.catalog` ou `services.offers`.
4. O service consulta models e retorna registros/contagens; o router transforma ausência em 404 e serializa pelo schema de resposta.

### Pesquisa Google Books

1. A aplicação cria `httpx.AsyncClient` no lifespan com timeout de 5 segundos.
2. A dependência `get_book_provider` cria `GoogleBooksProvider` com esse cliente.
3. `GET /api/v1/external-books/search` valida um critério entre título, autor e ISBN.
4. O provider chama a API Google Books, normaliza os volumes e classifica falhas; a rota traduz erros de provider em status HTTP.

### Importação Google Books

1. `POST /api/v1/catalog/imports/google-books` valida o `provider_id`, o destino (`work_target`) e os campos opcionais para criação da edição.
2. A rota consulta o volume no Google Books por ID antes de iniciar a transação. `get_by_id()` é operação do provider usada nesse fluxo, não um endpoint público independente.
3. Dentro de `session.begin()`, a rota procura uma edição já associada ao ID externo e verifica se o destino é compatível.
4. `services.google_books_import` aplica as regras de persistência/idempotência e executa `flush()` na sessão da rota. A rota controla a transação e o rollback em falhas.
5. A resposta é `201` quando uma Work ou Edition é criada e `200` quando a Edition existente é reutilizada. Erros de provider, destino, validação e persistência são mapeados para os status previstos no contrato.

### Frontend existente

O Next.js renderiza `CatalogListing` na página inicial. A estrutura da primeira entrega é `app/page.tsx` → `features/catalog/components/CatalogListing` → hook `useCatalogWorks` → serviço `services/api/catalog` → cliente HTTP comum configurado por `NEXT_PUBLIC_API_BASE_URL`. `CatalogListing` oferece busca por título, filtro por tipo, paginação e estados de carregamento, erro com tentativa novamente e lista vazia. `WorkCard` mostra tipo, título, subtítulo e idioma original quando disponíveis; a capa é um placeholder.

Essa interface implementa somente a listagem de catálogo. Não foram identificadas telas de detalhes, ofertas, comparação de preços ou recomendações.

## Domínio e relações

`Work` representa a obra; `Edition` representa uma edição e contém ISBN e metadados editoriais. `EditionExternalIdentifier` associa uma edição a uma fonte e ID externos. `Author` e `Genre` ligam-se a `Work` por tabelas associativas. `Offer` liga edição a vendedor; `PriceHistory` armazena snapshots. Os detalhes de constraints e migrations estão em [Database](04-database.md).

## Arquitetura futura aprovada

A futura pesquisa inteligente deverá converter a intenção em linguagem natural em descoberta de obras do catálogo e ofertas reais da plataforma. A IA não deve ser fonte de preços ou ofertas inventados. A camada de IA deverá ficar desacoplada das regras centrais do domínio, permitindo substituir fornecedor ou modelo. Isso é requisito arquitetural aprovado, ainda sem implementação nem escolha aprovada de fornecedor/modelo.

A política conservadora de preenchimento de metadados descrita para a importação é específica do MVP. A arquitetura deverá permitir evolução posterior para atualização seletiva, proveniência por campo e sincronização, sem transformar a política inicial em limite permanente.

## Referências de implementação

- `backend/app/main.py`
- `backend/app/api/routes/`
- `backend/app/services/`
- `backend/app/schemas/`
- `backend/app/models/`
- `frontend/src/app/`
- `frontend/src/features/catalog/`
- `frontend/src/services/api/`
- [Integrações](07-integrations.md)
- [Decisões técnicas](05-technical-decisions.md)
