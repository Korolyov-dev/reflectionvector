import { useState, type ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import type { Concert, MediaItem, Release, Track } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { formatDate, formatDuration } from "../lib/format";

/** Универсальная обёртка: загрузка / ошибка / пусто. Принимает результат useQuery напрямую. */
export function QueryState<T>({
  query,
  children,
}: {
  query: UseQueryResult<T[]>;
  children: (items: T[]) => ReactNode;
}) {
  const { t } = useI18n();
  if (query.isLoading) return <p className="card__meta">{t.common.loading}</p>;
  if (query.isError) {
    return (
      <div className="alert alert--error" role="alert">
        {t.common.error}{" "}
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => query.refetch()}>
          {t.common.retry}
        </button>
      </div>
    );
  }
  const list = query.data ?? [];
  if (list.length === 0) return <p className="card__meta">{t.common.empty}</p>;
  return <>{children(list)}</>;
}

/** Карточка концерта: дата слева, площадка/город справа, кнопка билетов. */
export function ConcertRow({ concert, past = false }: { concert: Concert; past?: boolean }) {
  const { t, pick, lang } = useI18n();
  const date = new Date(concert.startsAt);
  const day = date.toLocaleDateString(lang === "en" ? "en-GB" : "ru-RU", { day: "numeric" });
  const month = date.toLocaleDateString(lang === "en" ? "en-GB" : "ru-RU", { month: "short" });
  const desc = pick(concert.description, concert.descriptionEn);

  return (
    <article className={`concert${past ? " concert--past" : ""}`}>
      <div className="concert__date" aria-hidden="true">
        <div className="concert__day">{day}</div>
        <div className="concert__month">{month}</div>
      </div>
      <div className="concert__info">
        <div className="concert__venue">{pick(concert.venue, concert.venueEn)}</div>
        <div className="concert__city">
          {pick(concert.city, concert.cityEn)} · {formatDate(concert.startsAt, lang)}
        </div>
        {desc && <div className="concert__desc">{desc}</div>}
        {past && <span className="concert__tag">{lang === "en" ? "Past event" : "Прошедший концерт"}</span>}
      </div>
      {concert.ticketUrl && !past && (
        <a className="btn btn--primary btn--sm" href={concert.ticketUrl} target="_blank" rel="noopener noreferrer">
          {t.common.tickets}
        </a>
      )}
    </article>
  );
}

/** Строка трека с нативным HTML5-плеером: один активный аудиоэлемент на странице. */
export function TrackPlayer({ track, isPlaying, onToggle }: { track: Track; isPlaying: boolean; onToggle: (track: Track) => void }) {
  const { pick, lang } = useI18n();
  const duration = formatDuration(track.durationSeconds);
  return (
    <div className="player">
      <button
        type="button"
        className="player__play"
        aria-label={isPlaying ? (lang === "en" ? "Pause" : "Пауза") : (lang === "en" ? "Play" : "Слушать")}
        onClick={() => onToggle(track)}
      >
        {isPlaying ? "❚❚" : "▶"}
      </button>
      <div className="player__title">{pick(track.title, track.titleEn)}</div>
      {duration && <span className="card__meta">{duration}</span>}
    </div>
  );
}

/** Один активный аудиоэлемент на список треков. */
export function TrackList({ tracks }: { tracks: Track[] }) {
  const [playing, setPlaying] = useState<Track | null>(null);
  const [audioKey, setAudioKey] = useState(0);

  function toggle(track: Track) {
    if (playing?.id === track.id) {
      setPlaying(null);
    } else {
      setPlaying(track);
      setAudioKey((k) => k + 1);
    }
  }

  return (
    <div>
      {playing && (
        <audio
          key={audioKey}
          className="player__audio"
          controls
          autoPlay
          src={playing.audioUrl}
          onEnded={() => {
            setPlaying(null);
          }}
        />
      )}
      {tracks.map((track) => (
        <TrackPlayer key={track.id} track={track} isPlaying={playing?.id === track.id} onToggle={toggle} />
      ))}
    </div>
  );
}

/** Карточка релиза: обложка, название, дата, треки и ссылки на площадки. */
export function ReleaseCard({ release }: { release: Release }) {
  const { pick, lang } = useI18n();
  const desc = pick(release.description, release.descriptionEn);
  return (
    <article className="card">
      {release.coverImageUrl ? (
        <img className="cover" src={release.coverImageUrl} alt={pick(release.title, release.titleEn)} loading="lazy" />
      ) : (
        <div className="cover cover--placeholder" aria-hidden="true">RV</div>
      )}
      <div className="card__meta">{formatDate(release.releaseDate, lang)}</div>
      <h3 className="card__title">{pick(release.title, release.titleEn)}</h3>
      {desc && <p className="card__text" style={{ marginBottom: 16 }}>{desc}</p>}
      {release.tracks.length > 0 && <TrackList tracks={release.tracks} />}
      {release.links.length > 0 && (
        <div className="social-row">
          {release.links.map((link, index) => (
            <a key={index} className="btn btn--ghost btn--sm" href={link.url} target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>
          ))}
        </div>
      )}
    </article>
  );
}

/** Медиа-карточка: фото или видео. Для VK/RuTube/YouTube отдаём встроенный плеер по валидному URL. */
export function MediaCard({ item }: { item: MediaItem }) {
  const { pick, lang } = useI18n();
  const title = pick(item.title, item.titleEn);
  const desc = pick(item.description, item.descriptionEn);
  const videoSrc = item.type === 1 ? (item.externalUrl || item.url) : null;
  const embedUrl = videoSrc ? toEmbedUrl(videoSrc) : null;

  return (
    <figure className="media-card" style={{ margin: 0 }}>
      {item.type === 0 ? (
        <img className="media-card__thumb" src={item.url} alt={title || (lang === "en" ? "Photo" : "Фото")} loading="lazy" />
      ) : embedUrl ? (
        <iframe
          className="media-card__embed"
          src={embedUrl}
          title={title || (lang === "en" ? "Video" : "Видео")}
          allowFullScreen
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <video className="media-card__embed" controls preload="metadata" src={videoSrc ?? undefined} />
      )}
      {(title || desc) && (
        <figcaption className="media-card__body">
          {title && <div style={{ fontWeight: 600 }}>{title}</div>}
          {desc && <div className="media-card__caption">{desc}</div>}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * Превращает обычные ссылки на площадки в URL для iframe.
 * Поддерживаются: VK Видео, RuTube, YouTube. Для остальных возвращает null → будет обычный <video>.
 */
export function toEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host.endsWith("youtube.com")) {
      const id = parsed.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
      if (parsed.pathname.startsWith("/embed/")) return url;
      return null;
    }
    if (host.endsWith("rutube.ru")) {
      if (parsed.pathname.startsWith("/play/embed/")) return url;
      const match = parsed.pathname.match(/\/video\/([a-f0-9]+)/i);
      return match ? `https://rutube.ru/play/embed/${match[1]}` : null;
    }
    if (host.endsWith("vk.com") || host.endsWith("vkvideo.ru")) {
      // Если это уже готовая embed-ссылка — используем как есть.
      if (parsed.pathname.startsWith("/video_ext.php")) return url;
      return null;
    }
    return null;
  } catch {
    return null;
  }
}
