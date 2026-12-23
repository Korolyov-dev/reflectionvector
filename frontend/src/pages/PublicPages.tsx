import { Link } from "react-router-dom";
import { useI18n } from "../lib/i18n";
import { useBand, useConcerts, useMedia, useNews, useReleases, useSiteSettings } from "../lib/hooks";
import { ConcertRow, MediaCard, ReleaseCard, QueryState } from "../components/Widgets";
import { MessageForm, OrderForm } from "../components/Forms";
import { formatDate, telHref } from "../lib/format";
import type { ContactsDto } from "../lib/api";

function PageHeader({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="section__head" style={{ marginBottom: 32 }}>
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="section__title">{title}</h1>
      </div>
    </div>
  );
}

export function AboutPage() {
  const { t, pick, lang } = useI18n();
  const settings = useSiteSettings();
  const description = pick(settings.data?.description?.ru, settings.data?.description?.en);
  return (
    <section className="section">
      <div className="container">
        <PageHeader eyebrow={t.sections.about} title={lang === "en" ? "About the band" : "О группе"} />
        {description ? (
          <p style={{ fontSize: "1.15rem", maxWidth: "70ch" }}>{description}</p>
        ) : (
          <p className="card__meta">{lang === "en" ? "The band description has not been added yet." : "Описание группы пока не заполнено."}</p>
        )}
      </div>
    </section>
  );
}

export function MusicPage() {
  const { t, lang } = useI18n();
  const releases = useReleases();
  return (
    <section className="section">
      <div className="container">
        <PageHeader eyebrow={t.sections.music} title={lang === "en" ? "Releases" : "Релизы"} />
        <QueryState query={releases}>
          {(items) => (
            <div className="grid grid--2" style={{ alignItems: "start" }}>
              {items.map((release) => (
                <ReleaseCard key={release.id} release={release} />
              ))}
            </div>
          )}
        </QueryState>
      </div>
    </section>
  );
}

export function VideoPage() {
  const { t, lang } = useI18n();
  const media = useMedia();
  const videos = (media.data ?? []).filter((m) => m.type === 1);
  return (
    <section className="section">
      <div className="container">
        <PageHeader eyebrow={t.sections.video} title={lang === "en" ? "Video" : "Видео"} />
        <QueryState query={media}>
          {() =>
            videos.length > 0 ? (
              <div className="grid grid--2">
                {videos.map((item) => (
                  <MediaCard key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <p className="card__meta">{lang === "en" ? "No videos yet." : "Видео пока нет."}</p>
            )
          }
        </QueryState>
      </div>
    </section>
  );
}

export function GalleryPage() {
  const { t, lang } = useI18n();
  const media = useMedia();
  const photos = (media.data ?? []).filter((m) => m.type === 0);
  return (
    <section className="section">
      <div className="container">
        <PageHeader eyebrow={t.sections.gallery} title={lang === "en" ? "Gallery" : "Галерея"} />
        <QueryState query={media}>
          {() =>
            photos.length > 0 ? (
              <div className="grid grid--3">
                {photos.map((item) => (
                  <MediaCard key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <p className="card__meta">{lang === "en" ? "No photos yet." : "Фотографий пока нет."}</p>
            )
          }
        </QueryState>
      </div>
    </section>
  );
}

export function NewsPage() {
  const { t, pick, lang } = useI18n();
  const news = useNews();
  return (
    <section className="section">
      <div className="container">
        <PageHeader eyebrow={t.sections.news} title={lang === "en" ? "News" : "Новости"} />
        <QueryState query={news}>
          {(items) => (
            <div className="grid">
              {items.map((post) => (
                <article key={post.id} className="card">
                  <div className="card__meta">{formatDate(post.publishedAt, lang)}</div>
                  <h2 className="card__title">{pick(post.title, post.titleEn)}</h2>
                  <p className="card__text" style={{ whiteSpace: "pre-line" }}>{pick(post.body, post.bodyEn)}</p>
                </article>
              ))}
            </div>
          )}
        </QueryState>
      </div>
    </section>
  );
}

export function ConcertsPage() {
  const { t, lang } = useI18n();
  const concerts = useConcerts();
  return (
    <section className="section">
      <div className="container">
        <PageHeader eyebrow={t.sections.concerts} title={lang === "en" ? "Concerts" : "Концерты"} />
        <QueryState query={concerts}>
          {(items) => {
            const upcoming = items.filter((c) => c.status === 0).sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
            const past = items.filter((c) => c.status !== 0).sort((a, b) => +new Date(b.startsAt) - +new Date(a.startsAt));
            return (
              <>
                <h2 style={{ fontSize: "1.1rem", marginTop: 0 }}>{lang === "en" ? "Upcoming" : "Ближайшие"}</h2>
                {upcoming.length > 0 ? (
                  <div className="grid">
                    {upcoming.map((c) => (
                      <ConcertRow key={c.id} concert={c} />
                    ))}
                  </div>
                ) : (
                  <p className="card__meta">{lang === "en" ? "No upcoming concerts." : "Ближайших концертов пока нет."}</p>
                )}
                {past.length > 0 && (
                  <>
                    <h2 style={{ fontSize: "1.1rem", marginTop: 48 }}>{lang === "en" ? "Past" : "Прошедшие"}</h2>
                    <div className="grid">
                      {past.map((c) => (
                        <ConcertRow key={c.id} concert={c} past />
                      ))}
                    </div>
                  </>
                )}
              </>
            );
          }}
        </QueryState>
      </div>
    </section>
  );
}

export function BandPage() {
  const { t, pick, lang } = useI18n();
  const band = useBand();
  return (
    <section className="section">
      <div className="container">
        <PageHeader eyebrow={t.sections.band} title={lang === "en" ? "The band" : "Состав группы"} />
        <QueryState query={band}>
          {(items) => (
            <div className="grid grid--3">
              {items.map((m) => (
                <article key={m.id} className="member">
                  {m.photoUrl ? (
                    <img className="member__photo" src={m.photoUrl} alt={pick(m.name, m.nameEn)} loading="lazy" />
                  ) : (
                    <div className="member__photo member__photo--placeholder" aria-hidden="true">
                      {pick(m.name, m.nameEn).slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="member__body">
                    <h2 className="member__name">{pick(m.name, m.nameEn)}</h2>
                    <p className="member__role">{pick(m.role, m.roleEn)}</p>
                    {pick(m.bio, m.bioEn) && <p className="member__bio">{pick(m.bio, m.bioEn)}</p>}
                  </div>
                </article>
              ))}
            </div>
          )}
        </QueryState>
      </div>
    </section>
  );
}

function ContactDetails({ contacts }: { contacts: ContactsDto | null | undefined }) {
  const { t, lang } = useI18n();
  if (
    !contacts ||
    (!contacts.email && !contacts.phone && !contacts.maxChannelUrl && !contacts.telegramUrl && !contacts.vkUrl && !contacts.instagramUrl)
  ) {
    return <p className="card__meta">{lang === "en" ? "Contacts have not been added yet." : "Контакты пока не заполнены."}</p>;
  }
  return (
    <>
      <ul className="contact-list">
        {contacts.phone && (
          <li>
            <span className="contact-label">{lang === "en" ? "Phone" : "Телефон"}</span>
            <a className="contact-link" href={telHref(contacts.phone)}>{contacts.phone}</a>
          </li>
        )}
        {contacts.email && (
          <li>
            <span className="contact-label">{lang === "en" ? "E-mail" : "Почта"}</span>
            <a className="contact-link" href={`mailto:${contacts.email}`}>{contacts.email}</a>
          </li>
        )}
        {contacts.maxChannelUrl && (
          <li>
            <span className="contact-label">MAX</span>
            <a className="contact-link" href={contacts.maxChannelUrl} target="_blank" rel="noopener noreferrer">
              {lang === "en" ? "Our MAX channel" : "Наш канал в MAX"}
            </a>
          </li>
        )}
        {contacts.telegramUrl && (
          <li>
            <span className="contact-label">Telegram</span>
            <a className="contact-link" href={contacts.telegramUrl} target="_blank" rel="noopener noreferrer">
              {lang === "en" ? "Our Telegram channel" : "Наш Telegram-канал"}
            </a>
          </li>
        )}
        {contacts.vkUrl && (
          <li>
            <span className="contact-label">ВКонтакте</span>
            <a className="contact-link" href={contacts.vkUrl} target="_blank" rel="noopener noreferrer">
              {lang === "en" ? "We are on VK" : "Мы во ВКонтакте"}
            </a>
          </li>
        )}
        {contacts.instagramUrl && (
          <li>
            <span className="contact-label">Instagram</span>
            <a className="contact-link" href={contacts.instagramUrl} target="_blank" rel="noopener noreferrer">
              {lang === "en" ? "We are on Instagram" : "Мы в Instagram"}
            </a>
          </li>
        )}
      </ul>
      {contacts.streamingLinks.length > 0 && (
        <>
          <h3 style={{ marginTop: 28, fontSize: "1rem" }}>{lang === "en" ? "Listen & watch on" : "Мы на площадках"}</h3>
          <div className="social-row">
            {contacts.streamingLinks.map((link, index) => (
              <a key={index} className="btn btn--ghost btn--sm" href={link.url} target="_blank" rel="noopener noreferrer">
                {link.label}
              </a>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export function ContactsPage() {
  const { t, lang } = useI18n();
  const settings = useSiteSettings();
  return (
    <section className="section">
      <div className="container">
        <PageHeader eyebrow={t.sections.contacts} title={lang === "en" ? "Contacts" : "Контакты и обратная связь"} />
        <div className="grid grid--2" style={{ alignItems: "start" }}>
          <div className="card">
            <h2 className="card__title" style={{ marginTop: 0 }}>{lang === "en" ? "Contacts" : "Контакты"}</h2>
            <ContactDetails contacts={settings.data?.contacts} />
          </div>
          <div className="card">
            <h2 className="card__title" style={{ marginTop: 0 }}>{t.forms.messageTitle}</h2>
            <p className="card__text" style={{ marginBottom: 20 }}>{t.forms.messageLead}</p>
            <MessageForm contacts={settings.data?.contacts} />
          </div>
        </div>
      </div>
    </section>
  );
}

export function OrderPage() {
  const { t, lang } = useI18n();
  const settings = useSiteSettings();
  return (
    <section className="section">
      <div className="container">
        <PageHeader eyebrow={t.sections.order} title={t.forms.orderTitle} />
        <div className="grid grid--2" style={{ alignItems: "start" }}>
          <div className="card">
            <p className="card__text" style={{ marginBottom: 20 }}>{t.forms.orderLead}</p>
            <OrderForm contacts={settings.data?.contacts} />
          </div>
          <div className="card">
            <h2 className="card__title" style={{ marginTop: 0 }}>{lang === "en" ? "What happens next" : "Что дальше"}</h2>
            <ol style={{ paddingLeft: 20, color: "var(--text-muted)", display: "grid", gap: 10 }}>
              <li>{lang === "en" ? "You leave your name and phone." : "Вы оставляете имя и телефон."}</li>
              <li>{lang === "en" ? "We call you back to discuss details." : "Мы перезваниваем и уточняем детали."}</li>
              <li>{lang === "en" ? "We confirm the date and conditions." : "Согласовываем дату и условия."}</li>
            </ol>
            <p style={{ marginTop: 24 }}>
              <Link to="/contacts" className="btn btn--ghost btn--sm">{lang === "en" ? "Other contact options" : "Другие способы связи"}</Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function NotFoundPage() {
  const { lang } = useI18n();
  return (
    <section className="section">
      <div className="container">
        <h1 className="section__title">404</h1>
        <p className="card__meta" style={{ marginTop: 12 }}>{lang === "en" ? "Page not found." : "Страница не найдена."}</p>
        <p style={{ marginTop: 20 }}>
          <Link to="/" className="btn btn--primary btn--sm">{lang === "en" ? "Home" : "На главную"}</Link>
        </p>
      </div>
    </section>
  );
}
