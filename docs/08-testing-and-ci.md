# Testes e CI

## Testes

Pytest está configurado em `backend/pyproject.toml`, com `pythonpath = ["."]` e `testpaths = ["tests"]`. Os testes de services e API usam SQLite em memória; os testes do provider Google Books simulam transporte HTTP. Há testes para health check, configuração de banco, schemas, consultas de catálogo, ofertas/histórico, models, identificadores externos, API externa, importação Google Books e mapeamento de erros.

SQLite não valida integralmente comportamento específico de PostgreSQL, incluindo enum nativo. A última execução confirmada do Backend CI na `main`, no commit `cc125213d53d9f2f6fe4af149b5de552dab859b0`, foi concluída com sucesso: 216 testes aprovados e um aviso de depreciação do Starlette sobre o uso de `httpx` com `starlette.testclient`.

### Cobertura da importação Google Books

Os testes cobrem schemas, consulta ao provider por ID e rota pública `POST /api/v1/catalog/imports/google-books`, incluindo validação HTTP, mapeamento de erros e respostas de criação/reutilização. Também cobrem persistência com SQLite em memória, criação/reutilização de Work e Edition, idempotência, ISBN e warnings, autores e gêneros, proveniência, metadados manuais, conflitos de destino, `flush()` e rollback da transação.

O workflow de CI não executa testes de frontend, não sobe PostgreSQL e não valida migrations em um banco PostgreSQL. Testes de concorrência em banco real, recovery automático de `IntegrityError` e validação de migrations com PostgreSQL podem ser avaliados como melhorias futuras; os testes SQLite não comprovam essas propriedades.

## Ruff

Ruff é dependência de desenvolvimento. O workflow invoca `poetry run ruff check app tests alembic`. A auditoria não encontrou configuração Ruff explícita no `pyproject.toml`.

## CI

`.github/workflows/backend-ci.yml` executa em push para `main`, `feature/**`, `fix/**` e pull request para `main`. Usa Ubuntu, Python 3.11 e Poetry 2.4.1; instala dependências de desenvolvimento e roda:

```bash
poetry run ruff check app tests alembic
poetry run pytest -v
```

O workflow não sobe PostgreSQL nem executa migrations. Não há validação automatizada de upgrade/downgrade das migrations em banco PostgreSQL.

## Referências

`backend/pyproject.toml`, `backend/tests/*.py` e `.github/workflows/backend-ci.yml`.
