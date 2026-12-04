# Regras de negócio

Este documento diferencia regras já implementadas das regras de negócio aprovadas para a importação Google Books. O endpoint público `POST /api/v1/catalog/imports/google-books`, seus schemas, serviço de persistência e testes HTTP estão implementados; as regras específicas do MVP não definem limites permanentes da arquitetura.

## Implementadas atualmente

- A busca de obras permite filtros simultâneos por trecho do título, autor, gênero e tipo, com paginação.
- Consultas de ofertas retornam apenas ofertas ativas e ordenam por preço crescente, usando UUID para desempate. Oferta ativa continua visível mesmo se o vendedor estiver inativo.
- Histórico é acessível para oferta ativa, pode ser filtrado por limites inclusivos de data e é ordenado do mais recente para o mais antigo.
- A busca Google Books exige exatamente um critério entre título, autor e ISBN. Registros sem dados mínimos/título utilizável são descartados na normalização.

Referências: `backend/app/services/catalog.py`, `backend/app/services/offers.py`, `backend/app/api/routes/` e `backend/app/services/external_books/google_books.py`.

## Importação Google Books — implementada e regras do MVP

1. Uma Edition pode possuir identificadores de diferentes providers por meio de `edition_external_identifiers`.
2. `ExternalIdentifierSource` é separado de `MetadataSource` e contém apenas `google_books` e `open_library`; esse enum não contém o valor `manual`.
3. `(source, external_id)` é a chave natural de idempotência. Reimportações reutilizam a mesma Edition; o MVP não cria mecanismo ou tabela adicional de idempotência.
4. A importação segue uma política conservadora: não sobrescreve campos já preenchidos e completa somente campos vazios.
5. `metadata_source=manual` protege metadados de Edition contra alterações automáticas, mas não impede registrar identificador externo.
6. Os campos legados `Edition.metadata_source`, `metadata_external_id` e `metadata_updated_at` representam a proveniência principal dos metadados da Edition. `EditionExternalIdentifier` registra a identidade da Edition em provedores externos. As duas estruturas têm responsabilidades distintas e não devem ser usadas como substitutas uma da outra.
7. Uma Edition nova recebe proveniência `google_books`, `provider_id` e timestamp em `metadata_updated_at`. Para Edition existente com `metadata_source=manual`, os três campos são preservados. Se a fonte existente for outra, a proveniência é preservada. Se `metadata_source` estiver ausente, a proveniência Google Books, incluindo ID externo e timestamp, é preenchida quando houver metadados efetivamente importados. Em todos os cenários, o identificador é registrado em `EditionExternalIdentifier`.
8. O mapeamento implementado é: Google Books `title` → `Work.title`; `description` → `Work.description` somente ao criar Work; `publisher` → `Edition.publisher`; `publishedDate` → `Edition.publication_date`; `pageCount` → `Edition.page_count`; `language` → `Edition.language`; `imageLinks.thumbnail` → `Edition.cover_url`; `authors` → relação Work–Author; `categories` → relação Work–Genre.
9. Ao importar para Work existente, a descrição do volume não é copiada para `Work.description`, mesmo quando esse campo está vazio.
10. Nomes de autores são normalizados por espaços e comparados sem diferenciar maiúsculas de minúsculas. Um autor é criado se não houver correspondência e uma correspondência única é reutilizada. Quando há várias correspondências, o autor não é associado automaticamente, um warning é gerado e a importação continua. Variantes ou nomes semelhantes não são unificados sem identificador confiável.
11. O slug de gênero é determinístico: usa minúsculas, remove acentos, converte espaços/separadores em hífens, remove caracteres especiais desnecessários e elimina hífens duplicados ou nas extremidades. Um gênero é criado se não houver correspondência e uma correspondência única é reutilizada. Em caso de ambiguidade/colisão, não há associação e um warning é gerado. Categorias não são divididas automaticamente.
12. Ao importar para Work existente, as associações de autores e gêneros ainda ausentes são adicionadas, correspondências únicas são reutilizadas, associações não são duplicadas e relações existentes nunca são removidas. Correspondências ambíguas não são associadas; os warnings aprovados são emitidos e a importação continua. Para Work nova, as associações são criadas normalmente.
13. A política aditiva de associações é específica do MVP; não é uma limitação definitiva da arquitetura.
14. A identidade e as relações usam `Genre.id`; `name` serve à apresentação e pesquisa textual; `slug` serve a URLs e referências legíveis. Pesquisa e apresentação de promoções não devem depender do slug.
15. ISBN-10 e ISBN-13 são validados por checksum. ISBN inválido é ignorado com warning; ISBN ausente não impede importação. ISBN válido já associado a outra Edition é ignorado com warning, sem sobrescrever ou reassociar, e a importação continua.
16. `publishedDate` é aceito somente quando é uma data válida no formato `YYYY-MM-DD`. Data parcial ou inválida é ignorada com warning, sem completar componentes por suposição.
17. A ausência de idioma exige fallback explícito do cliente somente na criação de uma nova Edition.
18. Works não são mescladas automaticamente apenas pelo título.
19. Quando uma Edition existente é encontrada, sua Work é autoritativa; `work_target` contraditório resulta em HTTP 409.
20. Quando a Edition não é encontrada, `work_target` é obrigatório. A união discriminada usa `kind`: `existing` contém `work_id`; `new` contém `work_type`.
21. `edition_format` é opcional no schema da requisição e é obrigatório quando uma nova Edition é criada.
22. `language_fallback` é opcional e é obrigatório quando o provider não informa idioma e uma nova Edition é criada.
23. Metadados vêm do provider, não são enviados livremente pelo cliente.
24. O provider é consultado antes da transação de persistência. A rota controla a transação com `session.begin()`; o serviço recebe a sessão da rota e executa `flush()`, sem abrir, confirmar, reverter ou fechar a sessão. Falhas de persistência provocam rollback integral.
25. Recovery automático de `IntegrityError`, reconsulta em nova sessão e reconciliação avançada de concorrência não fazem parte do escopo atual; podem ser avaliados como melhorias futuras.

### Warnings aprovados para o MVP

`warnings` é uma lista de objetos com `code` estável e `message` legível. Códigos: `isbn_invalid`, `isbn_already_assigned`, `publication_date_incomplete`, `publication_date_invalid`, `author_ambiguous`, `genre_ambiguous` e `genre_slug_collision`. Não gerar warning apenas pela ausência de campo opcional.

Falha inesperada de persistência resulta em HTTP 500 após rollback integral; detalhes técnicos não são expostos na resposta ao cliente. O endpoint público e seus testes HTTP estão implementados. Os demais status e contrato estão em [Decisões técnicas](05-technical-decisions.md).

O contrato completo, status HTTP aprovados e fluxo transacional estão em [Decisões técnicas](05-technical-decisions.md). A arquitetura deverá permitir no futuro atualização seletiva e proveniência por campo; a política acima não é limite permanente.
