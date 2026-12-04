# Books for Your Pocket — visão do projeto

## Propósito

Books for Your Pocket é uma plataforma brasileira para descobrir leituras e comparar promoções e ofertas de livros, quadrinhos e mangás em diferentes lojas. A agregação de ofertas e a descoberta de bons preços são partes centrais da proposta; o produto não se limita a manter um catálogo.

O contexto é o mercado brasileiro de leitura e comércio, com preços e ofertas reais disponibilizados pela própria plataforma. A visão aprovada prevê uma experiência futura na qual a pessoa descreve em linguagem natural o que deseja ler e recebe ajuda para encontrar obras relevantes no catálogo e ofertas disponíveis. IA não deve inventar obras, preços ou ofertas.

## Estado atual

O backend implementa consultas de catálogo, ofertas e histórico de preços, busca Google Books e importação de volumes Google Books para o catálogo por `POST /api/v1/catalog/imports/google-books`. A importação usa schemas e serviço de persistência, identificadores externos, idempotência e transação controlada pela rota.

O frontend já tem uma primeira página funcional de listagem de obras: busca por título, filtro por tipo, paginação e estados de carregamento, erro, nova tentativa e lista vazia. Os cards apresentam dados básicos da obra e usam placeholder de capa. Essa primeira entrega não equivale à plataforma completa de descoberta ou comparação de ofertas.

Não há integração funcional com Open Library, ingestão automática de ofertas, integração com lojas ou atualização automatizada de preços. A pesquisa inteligente em linguagem natural com IA é uma visão futura aprovada, ainda sem implementação nem fornecedor/modelo escolhido; deverá trabalhar com obras e ofertas reais da plataforma, sem inventar preços ou disponibilidade.

## Stack

Backend: Python 3.11+, FastAPI, SQLAlchemy 2.0, Pydantic/Pydantic Settings, PostgreSQL, Psycopg 3, Alembic e HTTPX. Poetry gerencia dependências; Pytest e Ruff são dependências de desenvolvimento. Frontend: Next.js 16.4.6, React 19.3.0, TypeScript e CSS Modules.

## Referências

- [README](../README.md)
- [Arquitetura](02-architecture.md)
- [Status e roadmap](10-roadmap-and-status.md)
- [Auditoria do backend](03-backend.md)
