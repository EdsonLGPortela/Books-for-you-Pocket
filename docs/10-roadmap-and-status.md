# Roadmap e status

Os status abaixo distinguem funcionalidades presentes, decisões aprovadas ainda pendentes e possibilidades. Model, enum, diretório ou protocolo sem fluxo funcional não conta como funcionalidade completa.

## Implementado

### Backend

- **Catálogo:** listagem filtrada/paginada e detalhe de Work com edições, autores e gêneros.
- **Ofertas e preços:** leitura de ofertas ativas por edição/Work, detalhes de oferta e histórico paginado com filtro temporal.
- **Pesquisa Google Books:** busca por título, autor ou ISBN; consulta por ID no provider; normalização de volumes e mapeamento de erros.
- **Importação Google Books:** endpoint `POST /api/v1/catalog/imports/google-books`, schemas e serviço de persistência, identificadores externos e idempotência por `(source, external_id)`. A rota controla a transação e diferencia criação (`201`) de reutilização (`200`), conforme o contrato aprovado.
- **Identificadores externos:** model, enum, constraint e migration para identificadores por Edition.

### Primeira entrega do frontend

- **Listagem de catálogo:** a página inicial renderiza `CatalogListing`, com busca por título, filtro por tipo e paginação.
- **Estados de interface:** carregamento, erro com tentativa novamente e lista vazia.
- **Cards de obra:** exibem tipo e dados básicos disponíveis (título, subtítulo e idioma original); capa ainda é placeholder.
- **Stack:** Next.js 16.4.6, React 19.3.0, TypeScript e CSS Modules; comunicação com a API via `NEXT_PUBLIC_API_BASE_URL`.

Essa entrega é somente a interface inicial de listagem, não a plataforma completa de descoberta e comparação de ofertas.

## Aprovado para futuro, ainda não implementado

- **Pesquisa inteligente em linguagem natural com IA:** visão aprovada para ajudar a encontrar obras e ofertas reais já presentes na plataforma. A IA não deverá inventar obras, preços ou disponibilidade. A integração ainda não existe e nenhum fornecedor/modelo foi escolhido.
- **Flexibilidade de metadados:** diretriz arquitetural aprovada para permitir evoluir além da política conservadora do MVP. As possibilidades incluem atualização seletiva, proveniência por campo e sincronização. Não são funcionalidades já implementadas nem entregas com prazo ou compromisso de implementação definido.

## Ideias futuras ou sem decisão aprovada como entrega

- **Open Library:** aparece nos enums, sem provider ou integração funcional e sem decisão aprovada para implementação.
- **Ingestão automática de ofertas, integrações com lojas e atualização automatizada de preços:** não identificadas no código nem aprovadas como entregas comprometidas.
- **Telas de detalhes, ofertas, comparação de preços e recomendações:** não identificadas como implementadas; não há decisão aprovada aqui que as transforme em entregas comprometidas.
- **Gestão administrativa de catálogo, recovery automático de `IntegrityError` e reconciliação avançada de concorrência:** possibilidades de evolução, não capacidades atuais.

## Limitações e pontos não confirmados

- O frontend atual limita-se à listagem; os cards não exibem capas reais e não há outras telas funcionais de catálogo/ofertas observadas.
- O estado efetivo do banco implantado não foi consultado. O head esperado pelas migrations no repositório é `b71e942efc61`.
- O CI executa apenas Ruff e Pytest do backend; não executa testes de frontend, não sobe PostgreSQL e não valida migrations em banco PostgreSQL.
- O health check verifica somente se o processo da API está ativo; não valida banco ou Google Books.

## Referências

O código de rotas, services, models, migrations e componentes documenta o estado implementado. Decisões aprovadas para a importação e a visão futura de IA constam em [Decisões técnicas](05-technical-decisions.md); o objetivo do produto está na [visão do projeto](01-project-overview.md).
