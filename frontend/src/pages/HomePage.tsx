import { Link } from "react-router-dom";
import { useI18n } from "../lib/i18n";
import { useBand, useConcerts, useReleases, useSiteSettings } from "../lib/hooks";
import { ConcertRow, ReleaseCard, QueryState } from "../components/Widgets";

export function HomePage() {
  const { t, pick, lang } = useI18n();
  const settings = useSiteSettings();
  const concerts = useConcerts();
  const releases = useReleases();
  const band = useBand();

  const description = pick(settings.data?.description?.ru, settings.data?.description?.en);
  const upcoming = (concerts.data ?? [])
    .filter((c) => c.status === 0 && new Date(c.startsAt).getTime() >= Date.now() - 24 * 3600 * 1000)
    .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt))
    .slice(0, 3);
  const latestRelease = (releases.data ?? [])[0];

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__content">
            <p className="hero__eyebrow">
              {lang === "ru" ? "Официальный сайт · " : ""}
              {t.hero.tagline}
            </p>
            <h1 className="hero__title">
              {lang === "ru" ? (
                <>Вектор <em>отражений</em></>
              ) : (
                <>Reflection <em>Vector</em></>
              )}
            </h1>
            <p className="hero__subtitle">
              {lang === "ru" ? "Музыка, афиша и новости группы. Одно пространство, где встречаются звук и его отражение." : "Music, live dates and news. One space where sound meets its reflection."}
            </p>
            <div className="hero__actions">
              <Link className="btn btn--primary" to="/music">{t.hero.listen}</Link>
              <Link className="btn btn--ghost" to="/order">{t.hero.book}</Link>
            </div>
            {latestRelease && (
              <div className="hero__latest">
                <Link to="/music" className="card card--link" style={{ padding: "18px 22px", maxWidth: 460 }}>
                  <div className="card__meta">{lang === "en" ? "Latest release" : "Новый релиз"}</div>
                  <div className="card__title" style={{ marginBottom: 0 }}>{pick(latestRelease.title, latestRelease.titleEn)}</div>
                </Link>
              </div>
            )}
          </div>
          <div className="hero__art" aria-hidden="true">
            <div className="hero__art-lines"><i /><i /></div>
            <img src="/brand/logo-red.png" alt="" width={1536} height={1024} decoding="async" />
          </div>
        </div>
      </section>

      {description && (
        <section className="section section--tight section--alt">
          <div className="container">
            <p className="eyebrow">{t.sections.about}</p>
            <p style={{ fontSize: "1.15rem", margin: 0, maxWidth: "70ch", color: "var(--text)" }}>{description}</p>
            <p style={{ marginTop: 20 }}>
              <Link className="btn btn--ghost btn--sm" to="/about">{t.common.readMore}</Link>
            </p>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container">
          <div className="section__head">
            <div>
              <p className="eyebrow">{t.sections.concerts}</p>
              <h2 className="section__title">{lang === "en" ? "Upcoming shows" : "Афиша"}</h2>
            </div>
            <Link to="/concerts" className="btn btn--ghost btn--sm">{lang === "en" ? "All dates" : "Все даты"}</Link>
          </div>
          {upcoming.length > 0 ? (
            <div className="grid">
              {upcoming.map((c) => (
                <ConcertRow key={c.id} concert={c} />
              ))}
            </div>
          ) : (
            <p className="card__meta">{lang === "en" ? "No upcoming shows announced yet." : "Ближайшие концерты пока не анонсированы."}</p>
          )}
        </div>
      </section>

      <section className="section section--alt">
        <div className="container">
          <div className="section__head">
            <div>
              <p className="eyebrow">{t.sections.music}</p>
              <h2 className="section__title">{lang === "en" ? "Listen" : "Слушайте"}</h2>
            </div>
            <Link to="/music" className="btn btn--ghost btn--sm">{lang === "en" ? "All releases" : "Все релизы"}</Link>
          </div>
          <QueryState query={releases}>
            {(items) => (
              <div className="grid grid--2">
                {items.slice(0, 2).map((release) => (
                  <ReleaseCard key={release.id} release={release} />
                ))}
              </div>
            )}
          </QueryState>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <div>
              <p className="eyebrow">{t.sections.band}</p>
              <h2 className="section__title">{lang === "en" ? "The band" : "Кто на сцене"}</h2>
            </div>
            <Link to="/band" className="btn btn--ghost btn--sm">{lang === "en" ? "Meet the band" : "Подробнее о составе"}</Link>
          </div>
          <QueryState query={band}>
            {(items) => (
              <div className="grid grid--4">
                {items.slice(0, 4).map((m) => (
                  <article key={m.id} className="member">
                    <div className="member__body">
                      <h3 className="member__name">{pick(m.name, m.nameEn)}</h3>
                      <p className="member__role">{pick(m.role, m.roleEn)}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </QueryState>
        </div>
      </section>
    </>
  );
}
