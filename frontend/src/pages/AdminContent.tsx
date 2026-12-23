import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend, errorMessage, type BandMember, type Concert, type LinkDto, type MediaItem, type NewsPost, type Release, type Track } from "../lib/api";
import { uploadFile } from "../lib/upload";

// ======================= Общие хелперы =======================

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
      {hint && <span className="field__hint">{hint}</span>}
    </div>
  );
}

/** Поле + кнопка «загрузить файл»: вводит URL вручную или загружает файл и подставляет его URL. */
export function FileField({
  label,
  value,
  onChange,
  accept,
  hint,
  onUploaded,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  accept?: string;
  hint?: string;
  onUploaded?: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadFile(file);
      onChange(url);
      onUploaded?.(url);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <Field label={label} hint={hint}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input className="input" style={{ flex: "1 1 260px" }} value={value} onChange={(e) => onChange(e.target.value)} placeholder="/uploads/… или https://…" />
          <label className="btn btn--ghost btn--sm" style={{ margin: 0 }}>
            {uploading ? "Загрузка…" : "Загрузить файл"}
            <input type="file" hidden accept={accept} disabled={uploading} onChange={(e) => void handleFile(e.target.files?.[0])} />
          </label>
        </div>
      </Field>
      {error && <div className="alert alert--error">{error}</div>}
    </>
  );
}

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value: string): string {
  if (!value) return new Date().toISOString();
  return new Date(value).toISOString();
}

function ActionButtons({ busy, onDelete, disabled }: { busy: boolean; onDelete: () => void; disabled?: boolean }) {
  return (
    <>
      <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>
        {busy ? "Сохранение…" : "Сохранить"}
      </button>
      <button type="button" className="btn btn--ghost btn--sm" disabled={busy || disabled} onClick={() => { if (window.confirm("Удалить запись?")) onDelete(); }}>
        Удалить
      </button>
    </>
  );
}

// ======================= Афиша =======================

interface ConcertDraft {
  id?: number;
  startsAt: string;
  venue: string;
  venueEn: string;
  city: string;
  cityEn: string;
  ticketUrl: string;
  description: string;
  descriptionEn: string;
  status: Concert["status"];
}

function emptyConcert(): ConcertDraft {
  return { startsAt: toLocalInput(new Date(Date.now() + 7 * 86400_000).toISOString()), venue: "", venueEn: "", city: "", cityEn: "", ticketUrl: "", description: "", descriptionEn: "", status: 0 };
}
function toConcertDraft(c: Concert): ConcertDraft {
  return { id: c.id, startsAt: toLocalInput(c.startsAt), venue: c.venue, venueEn: c.venueEn ?? "", city: c.city, cityEn: c.cityEn ?? "", ticketUrl: c.ticketUrl ?? "", description: c.description ?? "", descriptionEn: c.descriptionEn ?? "", status: c.status };
}

export function ConcertsAdmin() {
  const [draft, setDraft] = useState<ConcertDraft | null>(null);
  const list = useQuery({ queryKey: ["admin", "content", "concerts"], queryFn: () => apiGet<Concert[]>("/admin/content/concerts") });
  const queryClient = useQueryClient();
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "content", "concerts"] });

  const save = useMutation({
    mutationFn: (d: ConcertDraft) => {
      const body = { startsAt: fromLocalInput(d.startsAt), venue: d.venue.trim(), venueEn: d.venueEn.trim() || null, city: d.city.trim(), cityEn: d.cityEn.trim() || null, ticketUrl: d.ticketUrl.trim() || null, description: d.description.trim() || null, descriptionEn: d.descriptionEn.trim() || null, status: d.status };
      return d.id ? apiSend(`/admin/content/concerts/${d.id}`, "PUT", body) : apiSend("/admin/content/concerts", "POST", body);
    },
    onSuccess: () => {
      setDraft(null);
      invalidate();
    },
  });
  const remove = useMutation({ mutationFn: (id: number) => apiSend(`/admin/content/concerts/${id}`, "DELETE"), onSuccess: () => { setDraft(null); invalidate(); } });

  function set<K extends keyof ConcertDraft>(key: K, value: ConcertDraft[K]) {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
  }

  return (
    <div className="admin-panel">
      <div className="admin-panel__head">
        <h2>Концерты</h2>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => setDraft(emptyConcert())}>+ Добавить концерт</button>
      </div>
      {save.isError && <div className="alert alert--error">{errorMessage(save.error)}</div>}
      {remove.isError && <div className="alert alert--error">{errorMessage(remove.error)}</div>}

      {draft && (
        <form className="card admin-form" onSubmit={(e) => { e.preventDefault(); save.mutate(draft); }}>
          <h3>{draft.id ? "Редактировать концерт" : "Новый концерт"}</h3>
          <div className="admin-form__grid">
            <Field label="Дата и время"><input className="input" type="datetime-local" required value={draft.startsAt} onChange={(e) => set("startsAt", e.target.value)} /></Field>
            <Field label="Статус"><select className="select" value={draft.status} onChange={(e) => set("status", Number(e.target.value) as Concert["status"])}><option value={0}>Анонс</option><option value={1}>Состоялось</option><option value={2}>Отменено</option></select></Field>
            <Field label="Площадка (RU)"><input className="input" required value={draft.venue} onChange={(e) => set("venue", e.target.value)} /></Field>
            <Field label="Площадка (EN)"><input className="input" value={draft.venueEn} onChange={(e) => set("venueEn", e.target.value)} /></Field>
            <Field label="Город (RU)"><input className="input" required value={draft.city} onChange={(e) => set("city", e.target.value)} /></Field>
            <Field label="Город (EN)"><input className="input" value={draft.cityEn} onChange={(e) => set("cityEn", e.target.value)} /></Field>
            <Field label="Ссылка на билеты"><input className="input" type="url" value={draft.ticketUrl} onChange={(e) => set("ticketUrl", e.target.value)} /></Field>
            <Field label="Описание (RU)"><input className="input" value={draft.description} onChange={(e) => set("description", e.target.value)} /></Field>
            <Field label="Описание (EN)"><input className="input" value={draft.descriptionEn} onChange={(e) => set("descriptionEn", e.target.value)} /></Field>
          </div>
          <div className="admin-actions"><ActionButtons busy={save.isPending} onDelete={() => draft.id && remove.mutate(draft.id)} /></div>
        </form>
      )}

      {list.isLoading && <p className="card__meta">Загрузка…</p>}
      {list.isError && <div className="alert alert--error">{errorMessage(list.error)}</div>}
      {list.data && list.data.length === 0 && !draft && <p className="card__meta">Концертов пока нет.</p>}
      {list.data && list.data.length > 0 && (
        <div className="card" style={{ padding: 0, overflowX: "auto" }}>
          <table className="table">
            <thead><tr><th>Дата</th><th>Площадка</th><th>Город</th><th>Статус</th><th /></tr></thead>
            <tbody>
              {list.data.map((c) => (
                <tr key={c.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{new Date(c.startsAt).toLocaleString("ru-RU")}</td>
                  <td>{c.venue}</td>
                  <td>{c.city}</td>
                  <td>{c.status === 0 ? "Анонс" : c.status === 1 ? "Состоялось" : "Отменено"}</td>
                  <td><button type="button" className="btn btn--ghost btn--sm" onClick={() => setDraft(toConcertDraft(c))}>Редактировать</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ======================= Релизы и треки =======================

interface ReleaseDraft {
  id?: number;
  title: string;
  titleEn: string;
  releaseDate: string;
  coverImageUrl: string;
  description: string;
  descriptionEn: string;
  linksText: string;
}

function emptyRelease(): ReleaseDraft {
  return { title: "", titleEn: "", releaseDate: toLocalInput(new Date().toISOString()), coverImageUrl: "", description: "", descriptionEn: "", linksText: "" };
}
function toReleaseDraft(r: Release): ReleaseDraft {
  return { id: r.id, title: r.title, titleEn: r.titleEn ?? "", releaseDate: toLocalInput(r.releaseDate), coverImageUrl: r.coverImageUrl ?? "", description: r.description ?? "", descriptionEn: r.descriptionEn ?? "", linksText: r.links.map((l) => `${l.label} | ${l.url}`).join("\n") };
}
function parseLinks(text: string): LinkDto[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const index = line.indexOf("|");
      if (index < 0) return { label: line, url: line };
      return { label: line.slice(0, index).trim(), url: line.slice(index + 1).trim() };
    });
}

interface TrackDraft {
  id?: number;
  releaseId: number;
  title: string;
  titleEn: string;
  audioUrl: string;
  durationSeconds: string;
  sortOrder: string;
}

export function ReleasesAdmin() {
  const [releaseDraft, setReleaseDraft] = useState<ReleaseDraft | null>(null);
  const [trackDraft, setTrackDraft] = useState<TrackDraft | null>(null);
  const list = useQuery({ queryKey: ["admin", "content", "releases"], queryFn: () => apiGet<Release[]>("/admin/content/releases") });
  const queryClient = useQueryClient();
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "content", "releases"] });

  const saveRelease = useMutation({
    mutationFn: (d: ReleaseDraft) => {
      const body = { title: d.title.trim(), titleEn: d.titleEn.trim() || null, releaseDate: fromLocalInput(d.releaseDate), coverImageUrl: d.coverImageUrl.trim() || null, description: d.description.trim() || null, descriptionEn: d.descriptionEn.trim() || null, links: parseLinks(d.linksText) };
      return d.id ? apiSend(`/admin/content/releases/${d.id}`, "PUT", body) : apiSend("/admin/content/releases", "POST", body);
    },
    onSuccess: () => { setReleaseDraft(null); invalidate(); },
  });
  const removeRelease = useMutation({ mutationFn: (id: number) => apiSend(`/admin/content/releases/${id}`, "DELETE"), onSuccess: () => { setReleaseDraft(null); invalidate(); } });

  const saveTrack = useMutation({
    mutationFn: (d: TrackDraft) => {
      const body = { title: d.title.trim(), titleEn: d.titleEn.trim() || null, audioUrl: d.audioUrl.trim(), durationSeconds: Number(d.durationSeconds) || 0, sortOrder: Number(d.sortOrder) || 0 };
      return d.id ? apiSend(`/admin/content/tracks/${d.id}`, "PUT", body) : apiSend(`/admin/content/releases/${d.releaseId}/tracks`, "POST", body);
    },
    onSuccess: () => { setTrackDraft(null); invalidate(); },
  });
  const removeTrack = useMutation({ mutationFn: (id: number) => apiSend(`/admin/content/tracks/${id}`, "DELETE"), onSuccess: () => { setTrackDraft(null); invalidate(); } });

  function setR<K extends keyof ReleaseDraft>(key: K, value: ReleaseDraft[K]) {
    setReleaseDraft((d) => (d ? { ...d, [key]: value } : d));
  }
  function setT<K extends keyof TrackDraft>(key: K, value: TrackDraft[K]) {
    setTrackDraft((d) => (d ? { ...d, [key]: value } : d));
  }

  const error = saveRelease.error || removeRelease.error || saveTrack.error || removeTrack.error;

  return (
    <div className="admin-panel">
      <div className="admin-panel__head">
        <h2>Релизы</h2>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => setReleaseDraft(emptyRelease())}>+ Добавить релиз</button>
      </div>
      {error && <div className="alert alert--error">{errorMessage(error)}</div>}

      {releaseDraft && (
        <form className="card admin-form" onSubmit={(e) => { e.preventDefault(); saveRelease.mutate(releaseDraft); }}>
          <h3>{releaseDraft.id ? "Редактировать релиз" : "Новый релиз"}</h3>
          <div className="admin-form__grid">
            <Field label="Название (RU)"><input className="input" required value={releaseDraft.title} onChange={(e) => setR("title", e.target.value)} /></Field>
            <Field label="Название (EN)"><input className="input" value={releaseDraft.titleEn} onChange={(e) => setR("titleEn", e.target.value)} /></Field>
            <Field label="Дата релиза"><input className="input" type="datetime-local" value={releaseDraft.releaseDate} onChange={(e) => setR("releaseDate", e.target.value)} /></Field>
            <FileField label="Обложка" value={releaseDraft.coverImageUrl} onChange={(v) => setR("coverImageUrl", v)} accept="image/*" />
            <Field label="Описание (RU)"><textarea className="textarea" value={releaseDraft.description} onChange={(e) => setR("description", e.target.value)} /></Field>
            <Field label="Описание (EN)"><textarea className="textarea" value={releaseDraft.descriptionEn} onChange={(e) => setR("descriptionEn", e.target.value)} /></Field>
            <Field label="Ссылки на площадки" hint="По одной на строку в формате: Название | https://ссылка"><textarea className="textarea" value={releaseDraft.linksText} onChange={(e) => setR("linksText", e.target.value)} /></Field>
          </div>
          <div className="admin-actions"><ActionButtons busy={saveRelease.isPending} onDelete={() => releaseDraft.id && removeRelease.mutate(releaseDraft.id)} /></div>
        </form>
      )}

      {trackDraft && (
        <form className="card admin-form" onSubmit={(e) => { e.preventDefault(); saveTrack.mutate(trackDraft); }}>
          <h3>{trackDraft.id ? "Редактировать трек" : "Новый трек"}</h3>
          <div className="admin-form__grid">
            <Field label="Название (RU)"><input className="input" required value={trackDraft.title} onChange={(e) => setT("title", e.target.value)} /></Field>
            <Field label="Название (EN)"><input className="input" value={trackDraft.titleEn} onChange={(e) => setT("titleEn", e.target.value)} /></Field>
            <FileField label="Файл трека (mp3 и др.)" value={trackDraft.audioUrl} onChange={(v) => setT("audioUrl", v)} accept="audio/*" hint="Можно загрузить mp3 или указать прямую ссылку." />
            <Field label="Длительность, сек."><input className="input" type="number" min={0} value={trackDraft.durationSeconds} onChange={(e) => setT("durationSeconds", e.target.value)} /></Field>
            <Field label="Порядок"><input className="input" type="number" value={trackDraft.sortOrder} onChange={(e) => setT("sortOrder", e.target.value)} /></Field>
          </div>
          <div className="admin-actions"><ActionButtons busy={saveTrack.isPending} onDelete={() => trackDraft.id && removeTrack.mutate(trackDraft.id)} /></div>
        </form>
      )}

      {list.isLoading && <p className="card__meta">Загрузка…</p>}
      {list.isError && <div className="alert alert--error">{errorMessage(list.error)}</div>}
      {list.data && list.data.length === 0 && !releaseDraft && <p className="card__meta">Релизов пока нет.</p>}
      {list.data?.map((release) => (
        <div key={release.id} className="card admin-release">
          <div className="admin-release__head">
            <div>
              <div className="card__title" style={{ margin: 0 }}>{release.title}</div>
              <div className="card__meta">{new Date(release.releaseDate).toLocaleDateString("ru-RU")} · {release.tracks.length} трек(ов)</div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setReleaseDraft(toReleaseDraft(release))}>Редактировать</button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setTrackDraft({ releaseId: release.id, title: "", titleEn: "", audioUrl: "", durationSeconds: "", sortOrder: String(release.tracks.length + 1) })}>+ Трек</button>
            </div>
          </div>
          {release.tracks.length > 0 && (
            <table className="table" style={{ marginTop: 12 }}>
              <thead><tr><th>#</th><th>Трек</th><th>Файл</th><th /></tr></thead>
              <tbody>
                {release.tracks.map((track: Track) => (
                  <tr key={track.id}>
                    <td>{track.sortOrder}</td>
                    <td>{track.title}</td>
                    <td style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{track.audioUrl}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => setTrackDraft({ id: track.id, releaseId: release.id, title: track.title, titleEn: track.titleEn ?? "", audioUrl: track.audioUrl, durationSeconds: String(track.durationSeconds), sortOrder: String(track.sortOrder) })}>Править</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}
    </div>
  );
}

// ======================= Новости =======================

interface NewsDraft {
  id?: number;
  title: string;
  titleEn: string;
  body: string;
  bodyEn: string;
  coverImageUrl: string;
  publishedAt: string;
  isPublished: boolean;
}

function emptyNews(): NewsDraft {
  return { title: "", titleEn: "", body: "", bodyEn: "", coverImageUrl: "", publishedAt: toLocalInput(new Date().toISOString()), isPublished: true };
}
function toNewsDraft(n: NewsPost): NewsDraft {
  return { id: n.id, title: n.title, titleEn: n.titleEn ?? "", body: n.body, bodyEn: n.bodyEn ?? "", coverImageUrl: n.coverImageUrl ?? "", publishedAt: toLocalInput(n.publishedAt), isPublished: n.isPublished };
}

export function NewsAdmin() {
  const [draft, setDraft] = useState<NewsDraft | null>(null);
  const list = useQuery({ queryKey: ["admin", "content", "news"], queryFn: () => apiGet<NewsPost[]>("/admin/content/news") });
  const queryClient = useQueryClient();
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "content", "news"] });

  const save = useMutation({
    mutationFn: (d: NewsDraft) => {
      const body = { title: d.title.trim(), titleEn: d.titleEn.trim() || null, body: d.body.trim(), bodyEn: d.bodyEn.trim() || null, coverImageUrl: d.coverImageUrl.trim() || null, publishedAt: fromLocalInput(d.publishedAt), isPublished: d.isPublished };
      return d.id ? apiSend(`/admin/content/news/${d.id}`, "PUT", body) : apiSend("/admin/content/news", "POST", body);
    },
    onSuccess: () => { setDraft(null); invalidate(); },
  });
  const remove = useMutation({ mutationFn: (id: number) => apiSend(`/admin/content/news/${id}`, "DELETE"), onSuccess: () => { setDraft(null); invalidate(); } });

  function set<K extends keyof NewsDraft>(key: K, value: NewsDraft[K]) {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
  }

  const error = save.error || remove.error;

  return (
    <div className="admin-panel">
      <div className="admin-panel__head">
        <h2>Новости</h2>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => setDraft(emptyNews())}>+ Добавить новость</button>
      </div>
      {error && <div className="alert alert--error">{errorMessage(error)}</div>}

      {draft && (
        <form className="card admin-form" onSubmit={(e) => { e.preventDefault(); save.mutate(draft); }}>
          <h3>{draft.id ? "Редактировать новость" : "Новая новость"}</h3>
          <div className="admin-form__grid">
            <Field label="Заголовок (RU)"><input className="input" required value={draft.title} onChange={(e) => set("title", e.target.value)} /></Field>
            <Field label="Заголовок (EN)"><input className="input" value={draft.titleEn} onChange={(e) => set("titleEn", e.target.value)} /></Field>
            <Field label="Дата публикации"><input className="input" type="datetime-local" value={draft.publishedAt} onChange={(e) => set("publishedAt", e.target.value)} /></Field>
            <Field label="Статус"><label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 400 }}><input type="checkbox" checked={draft.isPublished} onChange={(e) => set("isPublished", e.target.checked)} /> Опубликовано</label></Field>
            <FileField label="Обложка" value={draft.coverImageUrl} onChange={(v) => set("coverImageUrl", v)} accept="image/*" />
            <Field label="Текст (RU)"><textarea className="textarea" required value={draft.body} onChange={(e) => set("body", e.target.value)} /></Field>
            <Field label="Текст (EN)"><textarea className="textarea" value={draft.bodyEn} onChange={(e) => set("bodyEn", e.target.value)} /></Field>
          </div>
          <div className="admin-actions"><ActionButtons busy={save.isPending} onDelete={() => draft.id && remove.mutate(draft.id)} /></div>
        </form>
      )}

      {list.isLoading && <p className="card__meta">Загрузка…</p>}
      {list.isError && <div className="alert alert--error">{errorMessage(list.error)}</div>}
      {list.data && list.data.length === 0 && !draft && <p className="card__meta">Новостей пока нет.</p>}
      {list.data && list.data.length > 0 && (
        <div className="card" style={{ padding: 0, overflowX: "auto" }}>
          <table className="table">
            <thead><tr><th>Дата</th><th>Заголовок</th><th>Статус</th><th /></tr></thead>
            <tbody>
              {list.data.map((n) => (
                <tr key={n.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{new Date(n.publishedAt).toLocaleDateString("ru-RU")}</td>
                  <td>{n.title}</td>
                  <td>{n.isPublished ? "Опубликовано" : "Черновик"}</td>
                  <td><button type="button" className="btn btn--ghost btn--sm" onClick={() => setDraft(toNewsDraft(n))}>Редактировать</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ======================= Медиа =======================

interface MediaDraft {
  id?: number;
  type: number;
  url: string;
  externalUrl: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  sortOrder: string;
}

function emptyMedia(): MediaDraft {
  return { type: 0, url: "", externalUrl: "", title: "", titleEn: "", description: "", descriptionEn: "", sortOrder: "0" };
}
function toMediaDraft(m: MediaItem): MediaDraft {
  return { id: m.id, type: m.type, url: m.url, externalUrl: m.externalUrl ?? "", title: m.title ?? "", titleEn: m.titleEn ?? "", description: m.description ?? "", descriptionEn: m.descriptionEn ?? "", sortOrder: String(m.sortOrder) };
}

export function MediaAdmin() {
  const [draft, setDraft] = useState<MediaDraft | null>(null);
  const list = useQuery({ queryKey: ["admin", "content", "media"], queryFn: () => apiGet<MediaItem[]>("/admin/content/media") });
  const queryClient = useQueryClient();
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "content", "media"] });

  const save = useMutation({
    mutationFn: (d: MediaDraft) => {
      const body = { type: Number(d.type), url: d.url.trim(), externalUrl: d.externalUrl.trim() || null, title: d.title.trim() || null, titleEn: d.titleEn.trim() || null, description: d.description.trim() || null, descriptionEn: d.descriptionEn.trim() || null, sortOrder: Number(d.sortOrder) || 0 };
      return d.id ? apiSend(`/admin/content/media/${d.id}`, "PUT", body) : apiSend("/admin/content/media", "POST", body);
    },
    onSuccess: () => { setDraft(null); invalidate(); },
  });
  const remove = useMutation({ mutationFn: (id: number) => apiSend(`/admin/content/media/${id}`, "DELETE"), onSuccess: () => { setDraft(null); invalidate(); } });

  function set<K extends keyof MediaDraft>(key: K, value: MediaDraft[K]) {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
  }

  const error = save.error || remove.error;

  return (
    <div className="admin-panel">
      <div className="admin-panel__head">
        <h2>Медиа</h2>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => setDraft(emptyMedia())}>+ Добавить медиа</button>
      </div>
      {error && <div className="alert alert--error">{errorMessage(error)}</div>}

      {draft && (
        <form className="card admin-form" onSubmit={(e) => { e.preventDefault(); save.mutate(draft); }}>
          <h3>{draft.id ? "Редактировать медиа" : "Новое медиа"}</h3>
          <div className="admin-form__grid">
            <Field label="Тип"><select className="select" value={draft.type} onChange={(e) => set("type", Number(e.target.value))}><option value={0}>Фото</option><option value={1}>Видео</option></select></Field>
            <Field label="Заголовок (RU)"><input className="input" value={draft.title} onChange={(e) => set("title", e.target.value)} /></Field>
            <Field label="Заголовок (EN)"><input className="input" value={draft.titleEn} onChange={(e) => set("titleEn", e.target.value)} /></Field>
            <FileField label={draft.type === 1 ? "Файл видео (mp4/webm)" : "Файл фото"} value={draft.url} onChange={(v) => set("url", v)} accept={draft.type === 1 ? "video/*" : "image/*"} />
            <Field label="Внешняя ссылка (для видео)" hint="VK Видео / RuTube / YouTube — вставьте ссылку, плеер встроится на сайте."><input className="input" value={draft.externalUrl} onChange={(e) => set("externalUrl", e.target.value)} /></Field>
            <Field label="Описание (RU)"><input className="input" value={draft.description} onChange={(e) => set("description", e.target.value)} /></Field>
            <Field label="Описание (EN)"><input className="input" value={draft.descriptionEn} onChange={(e) => set("descriptionEn", e.target.value)} /></Field>
            <Field label="Порядок"><input className="input" type="number" value={draft.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} /></Field>
          </div>
          <div className="admin-actions"><ActionButtons busy={save.isPending} onDelete={() => draft.id && remove.mutate(draft.id)} /></div>
        </form>
      )}

      {list.isLoading && <p className="card__meta">Загрузка…</p>}
      {list.isError && <div className="alert alert--error">{errorMessage(list.error)}</div>}
      {list.data && list.data.length === 0 && !draft && <p className="card__meta">Медиа пока нет.</p>}
      {list.data && list.data.length > 0 && (
        <div className="admin-media-grid">
          {list.data.map((m) => (
            <div key={m.id} className="card admin-media-card">
              {m.type === 0 ? <img src={m.url} alt={m.title ?? ""} style={{ width: "100%", aspectRatio: "16/9", objectFit: "cover", borderRadius: 8 }} /> : <div className="cover cover--placeholder" style={{ aspectRatio: "16/9" }}>Видео</div>}
              <div style={{ fontWeight: 600, marginTop: 10 }}>{m.title || "Без названия"}</div>
              <div className="card__meta" style={{ wordBreak: "break-all" }}>{m.externalUrl || m.url}</div>
              <div style={{ marginTop: 10 }}><button type="button" className="btn btn--ghost btn--sm" onClick={() => setDraft(toMediaDraft(m))}>Редактировать</button></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ======================= Состав =======================

interface BandDraft {
  id?: number;
  name: string;
  nameEn: string;
  role: string;
  roleEn: string;
  bio: string;
  bioEn: string;
  photoUrl: string;
  sortOrder: string;
}

function emptyBand(): BandDraft {
  return { name: "", nameEn: "", role: "", roleEn: "", bio: "", bioEn: "", photoUrl: "", sortOrder: "0" };
}
function toBandDraft(m: BandMember): BandDraft {
  return { id: m.id, name: m.name, nameEn: m.nameEn ?? "", role: m.role, roleEn: m.roleEn ?? "", bio: m.bio ?? "", bioEn: m.bioEn ?? "", photoUrl: m.photoUrl ?? "", sortOrder: String(m.sortOrder) };
}

export function BandAdmin() {
  const [draft, setDraft] = useState<BandDraft | null>(null);
  const list = useQuery({ queryKey: ["admin", "content", "band"], queryFn: () => apiGet<BandMember[]>("/admin/content/band") });
  const queryClient = useQueryClient();
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "content", "band"] });

  const save = useMutation({
    mutationFn: (d: BandDraft) => {
      const body = { name: d.name.trim(), nameEn: d.nameEn.trim() || null, role: d.role.trim(), roleEn: d.roleEn.trim() || null, bio: d.bio.trim() || null, bioEn: d.bioEn.trim() || null, photoUrl: d.photoUrl.trim() || null, sortOrder: Number(d.sortOrder) || 0 };
      return d.id ? apiSend(`/admin/content/band/${d.id}`, "PUT", body) : apiSend("/admin/content/band", "POST", body);
    },
    onSuccess: () => { setDraft(null); invalidate(); },
  });
  const remove = useMutation({ mutationFn: (id: number) => apiSend(`/admin/content/band/${id}`, "DELETE"), onSuccess: () => { setDraft(null); invalidate(); } });

  function set<K extends keyof BandDraft>(key: K, value: BandDraft[K]) {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
  }

  const error = save.error || remove.error;

  return (
    <div className="admin-panel">
      <div className="admin-panel__head">
        <h2>Состав группы</h2>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => setDraft(emptyBand())}>+ Добавить участника</button>
      </div>
      {error && <div className="alert alert--error">{errorMessage(error)}</div>}

      {draft && (
        <form className="card admin-form" onSubmit={(e) => { e.preventDefault(); save.mutate(draft); }}>
          <h3>{draft.id ? "Редактировать участника" : "Новый участник"}</h3>
          <div className="admin-form__grid">
            <Field label="Имя (RU)"><input className="input" required value={draft.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Имя (EN)"><input className="input" value={draft.nameEn} onChange={(e) => set("nameEn", e.target.value)} /></Field>
            <Field label="Роль / инструмент (RU)"><input className="input" required value={draft.role} onChange={(e) => set("role", e.target.value)} /></Field>
            <Field label="Роль / инструмент (EN)"><input className="input" value={draft.roleEn} onChange={(e) => set("roleEn", e.target.value)} /></Field>
            <FileField label="Фото" value={draft.photoUrl} onChange={(v) => set("photoUrl", v)} accept="image/*" />
            <Field label="Биография (RU)"><textarea className="textarea" value={draft.bio} onChange={(e) => set("bio", e.target.value)} /></Field>
            <Field label="Биография (EN)"><textarea className="textarea" value={draft.bioEn} onChange={(e) => set("bioEn", e.target.value)} /></Field>
            <Field label="Порядок"><input className="input" type="number" value={draft.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} /></Field>
          </div>
          <div className="admin-actions"><ActionButtons busy={save.isPending} onDelete={() => draft.id && remove.mutate(draft.id)} /></div>
        </form>
      )}

      {list.isLoading && <p className="card__meta">Загрузка…</p>}
      {list.isError && <div className="alert alert--error">{errorMessage(list.error)}</div>}
      {list.data && list.data.length === 0 && !draft && <p className="card__meta">Участников пока нет.</p>}
      {list.data && list.data.length > 0 && (
        <div className="card" style={{ padding: 0, overflowX: "auto" }}>
          <table className="table">
            <thead><tr><th>Имя</th><th>Роль</th><th>Порядок</th><th /></tr></thead>
            <tbody>
              {list.data.map((m) => (
                <tr key={m.id}>
                  <td>{m.name}</td>
                  <td>{m.role}</td>
                  <td>{m.sortOrder}</td>
                  <td><button type="button" className="btn btn--ghost btn--sm" onClick={() => setDraft(toBandDraft(m))}>Редактировать</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ======================= Настройки сайта =======================

interface SettingsDraft {
  descriptionRu: string;
  descriptionEn: string;
  email: string;
  phone: string;
  maxChannelUrl: string;
  telegramUrl: string;
  vkUrl: string;
  instagramUrl: string;
  linksText: string;
}

export function SettingsAdmin() {
  const [draft, setDraft] = useState<SettingsDraft | null>(null);
  const queryClient = useQueryClient();
  const current = useQuery({
    queryKey: ["admin", "content", "settings"],
    queryFn: () =>
      apiGet<{ description: { ru: string; en?: string | null } | null; contacts: { email: string; phone: string; maxChannelUrl?: string | null; telegramUrl?: string | null; vkUrl?: string | null; instagramUrl?: string | null; streamingLinks: { label: string; url: string }[] } | null }>("/admin/content/settings"),
  });

  const value: SettingsDraft = draft ?? {
    descriptionRu: current.data?.description?.ru ?? "",
    descriptionEn: current.data?.description?.en ?? "",
    email: current.data?.contacts?.email ?? "",
    phone: current.data?.contacts?.phone ?? "",
    maxChannelUrl: current.data?.contacts?.maxChannelUrl ?? "",
    telegramUrl: current.data?.contacts?.telegramUrl ?? "",
    vkUrl: current.data?.contacts?.vkUrl ?? "",
    instagramUrl: current.data?.contacts?.instagramUrl ?? "",
    linksText: (current.data?.contacts?.streamingLinks ?? []).map((l) => `${l.label} | ${l.url}`).join("\n"),
  };

  function set<K extends keyof SettingsDraft>(key: K, next: SettingsDraft[K]) {
    setDraft({ ...value, [key]: next });
  }

  const save = useMutation({
    mutationFn: (d: SettingsDraft) =>
      apiSend("/admin/content/settings", "PUT", {
        description: { ru: d.descriptionRu.trim(), en: d.descriptionEn.trim() || null },
        contacts: {
          email: d.email.trim(),
          phone: d.phone.trim(),
          maxChannelUrl: d.maxChannelUrl.trim() || null,
          telegramUrl: d.telegramUrl.trim() || null,
          vkUrl: d.vkUrl.trim() || null,
          instagramUrl: d.instagramUrl.trim() || null,
          streamingLinks: parseLinks(d.linksText),
        },
      }),
    onSuccess: (_data, d) => {
      setDraft(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "content", "settings"] });
      void queryClient.invalidateQueries({ queryKey: ["site", "settings"] });
      setDraft(d);
    },
  });

  if (current.isLoading) return <p className="card__meta">Загрузка…</p>;
  if (current.isError) return <div className="alert alert--error">{errorMessage(current.error)}</div>;

  return (
    <div className="admin-panel">
      <form
        className="card admin-form"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(value);
        }}
      >
        <h2>Настройки сайта</h2>
        <h3>Описание группы</h3>
        <div className="admin-form__grid">
          <Field label="Описание (RU)"><textarea className="textarea" value={value.descriptionRu} onChange={(e) => set("descriptionRu", e.target.value)} /></Field>
          <Field label="Описание (EN)"><textarea className="textarea" value={value.descriptionEn} onChange={(e) => set("descriptionEn", e.target.value)} /></Field>
        </div>
        <h3>Контакты</h3>
        <div className="admin-form__grid">
          <Field label="Телефон"><input className="input" value={value.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+7 900 000-00-00" /></Field>
          <Field label="Почта"><input className="input" type="email" value={value.email} onChange={(e) => set("email", e.target.value)} placeholder="hello@reflectionvector.ru" /></Field>
          <Field label="Канал MAX"><input className="input" value={value.maxChannelUrl} onChange={(e) => set("maxChannelUrl", e.target.value)} placeholder="https://max.ru/…" /></Field>
          <Field label="Telegram"><input className="input" value={value.telegramUrl} onChange={(e) => set("telegramUrl", e.target.value)} placeholder="https://t.me/…" /></Field>
          <Field label="ВКонтакте"><input className="input" value={value.vkUrl} onChange={(e) => set("vkUrl", e.target.value)} placeholder="https://vk.com/…" /></Field>
          <Field label="Instagram"><input className="input" value={value.instagramUrl} onChange={(e) => set("instagramUrl", e.target.value)} placeholder="https://instagram.com/…" /></Field>
          <Field label="Площадки (ссылки)" hint="По одной на строку: Название | https://ссылка"><textarea className="textarea" value={value.linksText} onChange={(e) => set("linksText", e.target.value)} /></Field>
        </div>
        {save.isError && <div className="alert alert--error">{errorMessage(save.error)}</div>}
        {save.isSuccess && <div className="alert alert--success">Настройки сохранены.</div>}
        <div className="admin-actions"><button type="submit" className="btn btn--primary btn--sm" disabled={save.isPending}>{save.isPending ? "Сохранение…" : "Сохранить"}</button></div>
      </form>
    </div>
  );
}
