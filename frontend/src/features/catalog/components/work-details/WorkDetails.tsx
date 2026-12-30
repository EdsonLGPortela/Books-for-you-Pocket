"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { HttpError } from "@/lib/api/client";
import { getWork, listWorkOffers } from "@/services/api/catalog";
import type {
  AvailabilityStatus,
  EditionFormat,
  EditionRead,
  OfferCondition,
  OfferRead,
  PaginatedResponse,
  WorkDetailRead,
  WorkType,
} from "@/types/api";
import styles from "./WorkDetails.module.css";

const OFFER_PAGE_SIZE = 20;

const workTypeLabels: Record<WorkType, string> = {
  book: "Livro",
  manga: "Mangá",
  comic: "Quadrinho",
};

const editionFormatLabels: Record<EditionFormat, string> = {
  paperback: "Capa comum",
  hardcover: "Capa dura",
  ebook: "eBook",
  audiobook: "Audiolivro",
  digital: "Digital",
  other: "Outro",
};

const offerConditionLabels: Record<OfferCondition, string> = {
  new: "Novo",
  used: "Usado",
};

const availabilityLabels: Record<AvailabilityStatus, string> = {
  in_stock: "Em estoque",
  out_of_stock: "Esgotado",
  preorder: "Pré-venda",
  unknown: "Disponibilidade desconhecida",
};

interface WorkRequestState {
  key: string;
  data: WorkDetailRead | null;
  error: string | null;
  notFound: boolean;
}

interface OffersRequestState {
  key: string;
  data: PaginatedResponse<OfferRead> | null;
  error: string | null;
}

function getRequestError(error: unknown, fallback: string): string {
  return error instanceof HttpError ? error.message : fallback;
}

function formatPrice(amount: string, currency: string): string {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount)) {
    return `${amount} ${currency}`;
  }

  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency,
    }).format(numericAmount);
  } catch (error) {
    if (error instanceof RangeError) {
      return `${amount} ${currency}`;
    }
    throw error;
  }
}

function formatPublicationDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" }).format(date);
}

function formatCheckedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function EditionDetails({ edition }: { edition: EditionRead }) {
  return (
    <article className={styles.edition}>
      {edition.cover_url && (
        <Image
          className={styles.cover}
          src={edition.cover_url}
          alt={`Capa da edição${edition.publisher ? ` da editora ${edition.publisher}` : ""}`}
          width={96}
          height={144}
          unoptimized
        />
      )}
      <div className={styles.editionContent}>
        <h3 className={styles.editionTitle}>
          {edition.publisher ?? "Edição"}
          {edition.volume_number !== null && ` · Volume ${edition.volume_number}`}
        </h3>
        <dl className={styles.editionMetadata}>
          <div>
            <dt>Idioma</dt>
            <dd>{edition.language}</dd>
          </div>
          <div>
            <dt>Formato</dt>
            <dd>{editionFormatLabels[edition.format]}</dd>
          </div>
          {edition.isbn_10 && (
            <div>
              <dt>ISBN-10</dt>
              <dd>{edition.isbn_10}</dd>
            </div>
          )}
          {edition.isbn_13 && (
            <div>
              <dt>ISBN-13</dt>
              <dd>{edition.isbn_13}</dd>
            </div>
          )}
          {edition.publication_date && (
            <div>
              <dt>Publicação</dt>
              <dd>{formatPublicationDate(edition.publication_date)}</dd>
            </div>
          )}
          {edition.page_count !== null && (
            <div>
              <dt>Páginas</dt>
              <dd>{edition.page_count}</dd>
            </div>
          )}
        </dl>
      </div>
    </article>
  );
}

function OfferCard({ offer }: { offer: OfferRead }) {
  return (
    <li className={styles.offerItem}>
      <article className={styles.offerCard}>
        <div className={styles.offerHeader}>
          <h4>{offer.seller.name}</h4>
          <p className={styles.price}>
            {formatPrice(offer.price, offer.currency)}
          </p>
        </div>
        {offer.original_price && (
          <p className={styles.originalPrice}>
            Preço original:{" "}
            <del>{formatPrice(offer.original_price, offer.currency)}</del>
          </p>
        )}
        <dl className={styles.offerMetadata}>
          <div>
            <dt>Condição</dt>
            <dd>{offerConditionLabels[offer.condition]}</dd>
          </div>
          <div>
            <dt>Disponibilidade</dt>
            <dd>{availabilityLabels[offer.availability_status]}</dd>
          </div>
          <div>
            <dt>Verificada em</dt>
            <dd>{formatCheckedAt(offer.last_checked_at)}</dd>
          </div>
        </dl>
        <a
          className={styles.offerLink}
          href={offer.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ver oferta na {offer.seller.name}
          <span className={styles.visuallyHidden}> (abre em nova aba)</span>
        </a>
      </article>
    </li>
  );
}

export function WorkDetails({ workId }: { workId: string }) {
  const [workRetry, setWorkRetry] = useState(0);
  const [offersRetry, setOffersRetry] = useState(0);
  const [offersPage, setOffersPage] = useState(1);
  const [workState, setWorkState] = useState<WorkRequestState>({
    key: "",
    data: null,
    error: null,
    notFound: false,
  });
  const [offersState, setOffersState] = useState<OffersRequestState>({
    key: "",
    data: null,
    error: null,
  });
  const workQueryKey = JSON.stringify([workId, workRetry]);
  const offersQueryKey = JSON.stringify([
    workId,
    offersPage,
    offersRetry,
  ]);
  const currentWorkState =
    workState.key === workQueryKey ? workState : null;
  const work = currentWorkState?.data ?? null;
  const currentOffersState =
    offersState.key === offersQueryKey ? offersState : null;
  const offers = currentOffersState?.data ?? null;

  useEffect(() => {
    let active = true;

    void getWork(workId)
      .then((data) => {
        if (active) {
          setWorkState({
            key: workQueryKey,
            data,
            error: null,
            notFound: false,
          });
        }
      })
      .catch((error: unknown) => {
        if (!active) return;

        setWorkState({
          key: workQueryKey,
          data: null,
          error: getRequestError(
            error,
            "Não foi possível carregar os detalhes da obra. Tente novamente.",
          ),
          notFound: error instanceof HttpError && error.status === 404,
        });
      });

    return () => {
      active = false;
    };
  }, [workId, workQueryKey]);

  useEffect(() => {
    if (!work) return;

    let active = true;

    void listWorkOffers(workId, {
      page: offersPage,
      page_size: OFFER_PAGE_SIZE,
    })
      .then((data) => {
        if (active) {
          setOffersState({ key: offersQueryKey, data, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!active) return;

        setOffersState({
          key: offersQueryKey,
          data: null,
          error: getRequestError(
            error,
            "Não foi possível carregar as ofertas. Tente novamente.",
          ),
        });
      });

    return () => {
      active = false;
    };
  }, [offersPage, offersQueryKey, work, workId]);

  const offersByEdition = new Map<string, OfferRead[]>();
  for (const offer of offers?.items ?? []) {
    const editionOffers = offersByEdition.get(offer.edition_id) ?? [];
    editionOffers.push(offer);
    offersByEdition.set(offer.edition_id, editionOffers);
  }

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <Link className={styles.backLink} href="/">
          <span aria-hidden="true">←</span> Voltar ao catálogo
        </Link>

        {!currentWorkState && (
          <div className={styles.state} role="status" aria-live="polite">
            <span className={styles.spinner} aria-hidden="true" />
            <p>Carregando detalhes da obra…</p>
          </div>
        )}

        {currentWorkState?.notFound && (
          <div className={styles.state}>
            <h1>Obra não encontrada</h1>
            <p>Esta obra não está disponível no catálogo.</p>
          </div>
        )}

        {currentWorkState?.error && !currentWorkState.notFound && (
          <div className={styles.errorState} role="alert">
            <p>{currentWorkState.error}</p>
            <button
              className={styles.secondaryButton}
              type="button"
              onClick={() => setWorkRetry((retry) => retry + 1)}
            >
              Tentar carregar novamente
            </button>
          </div>
        )}

        {work && (
          <>
            <header className={styles.workHeader}>
              <p className={styles.eyebrow}>
                {workTypeLabels[work.work_type]}
              </p>
              <h1 className={styles.title}>{work.title}</h1>
              {work.subtitle && (
                <p className={styles.subtitle}>{work.subtitle}</p>
              )}
              {work.original_language && (
                <p className={styles.originalLanguage}>
                  Idioma original: {work.original_language}
                </p>
              )}
            </header>

            {work.description && (
              <section
                className={styles.section}
                aria-labelledby="description-heading"
              >
                <h2 id="description-heading">Sobre a obra</h2>
                <p className={styles.description}>{work.description}</p>
              </section>
            )}

            {(work.authors.length > 0 || work.genres.length > 0) && (
              <section
                className={styles.section}
                aria-label="Autores e gêneros"
              >
                {work.authors.length > 0 && (
                  <div className={styles.infoGroup}>
                    <h2>Autores</h2>
                    <ul className={styles.tagList}>
                      {work.authors.map((author) => (
                        <li key={author.id}>{author.name}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {work.genres.length > 0 && (
                  <div className={styles.infoGroup}>
                    <h2>Gêneros</h2>
                    <ul className={styles.tagList}>
                      {work.genres.map((genre) => (
                        <li key={genre.id}>{genre.name}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            <section
              className={styles.section}
              aria-labelledby="editions-heading"
            >
              <h2 id="editions-heading">Edições</h2>
              {work.editions.length > 0 ? (
                <div className={styles.editions}>
                  {work.editions.map((edition) => (
                    <EditionDetails key={edition.id} edition={edition} />
                  ))}
                </div>
              ) : (
                <p className={styles.emptyState}>
                  Esta obra ainda não possui edições cadastradas.
                </p>
              )}
            </section>

            <section
              className={styles.section}
              aria-labelledby="offers-heading"
            >
              <div className={styles.offersHeading}>
                <div>
                  <h2 id="offers-heading">Ofertas</h2>
                  {offers && (
                    <p className={styles.offerCount}>
                      {offers.total === 1
                        ? "1 oferta encontrada"
                        : `${offers.total} ofertas encontradas`}
                    </p>
                  )}
                </div>
              </div>

              {!currentOffersState && (
                <div className={styles.inlineState} role="status">
                  <span className={styles.spinner} aria-hidden="true" />
                  <p>Carregando ofertas…</p>
                </div>
              )}

              {currentOffersState?.error && (
                <div className={styles.errorState} role="alert">
                  <p>{currentOffersState.error}</p>
                  <button
                    className={styles.secondaryButton}
                    type="button"
                    onClick={() => setOffersRetry((retry) => retry + 1)}
                  >
                    Tentar carregar ofertas novamente
                  </button>
                </div>
              )}

              {offers && offers.total === 0 && (
                <p className={styles.emptyState}>
                  Não há ofertas disponíveis para esta obra no momento.
                </p>
              )}

              {offers && offers.total > 0 && (
                <>
                  {offers.items.length === 0 ? (
                    <p className={styles.emptyState}>
                      Não há ofertas nesta página.
                    </p>
                  ) : (
                    <div className={styles.offerGroups}>
                      {work.editions.map((edition) => {
                        const editionOffers =
                          offersByEdition.get(edition.id) ?? [];
                        if (editionOffers.length === 0) return null;

                        return (
                          <section
                            className={styles.offerGroup}
                            key={edition.id}
                            aria-labelledby={`offers-${edition.id}`}
                          >
                            <h3 id={`offers-${edition.id}`}>
                              Ofertas · {edition.publisher ?? "Edição"} ·{" "}
                              {editionFormatLabels[edition.format]}
                              {edition.volume_number !== null &&
                                ` · Volume ${edition.volume_number}`}
                            </h3>
                            <ul className={styles.offerList}>
                              {editionOffers.map((offer) => (
                                <OfferCard key={offer.id} offer={offer} />
                              ))}
                            </ul>
                          </section>
                        );
                      })}
                    </div>
                  )}

                  {offers.total_pages > 1 && (
                    <nav
                      className={styles.pagination}
                      aria-label="Paginação das ofertas"
                    >
                      <button
                        className={styles.secondaryButton}
                        type="button"
                        onClick={() => setOffersPage((page) => page - 1)}
                        disabled={offers.page <= 1}
                      >
                        Anterior
                      </button>
                      <p aria-live="polite">
                        Página {offers.page} de {offers.total_pages}
                      </p>
                      <button
                        className={styles.secondaryButton}
                        type="button"
                        onClick={() => setOffersPage((page) => page + 1)}
                        disabled={offers.page >= offers.total_pages}
                      >
                        Próxima
                      </button>
                    </nav>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
