import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend, errorMessage, type MessageItem, type OrderRequest, MESSAGE_STATUS_LABELS, ORDER_STATUS_LABELS } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { formatDateTime } from "../lib/format";
import { BandAdmin, ConcertsAdmin, MediaAdmin, NewsAdmin, ReleasesAdmin, SettingsAdmin } from "./AdminContent";

type Tab = "orders" | "messages" | "concerts" | "releases" | "news" | "media" | "band" | "settings";

const TABS: { id: Tab; ru: string; en: string }[] = [
  { id: "orders", ru: "Заказы", en: "Requests" },
  { id: "messages", ru: "Обращения", en: "Messages" },
  { id: "concerts", ru: "Афиша", en: "Concerts" },
  { id: "releases", ru: "Релизы", en: "Releases" },
  { id: "news", ru: "Новости", en: "News" },
  { id: "media", ru: "Медиа", en: "Media" },
  { id: "band", ru: "Состав", en: "Band" },
  { id: "settings", ru: "Настройки", en: "Settings" },
];

/** Админка: вход, заказы и обращения, контент сайта (афиша, релизы, новости, медиа, состав, настройки). */
export function AdminPage() {
  const { lang } = useI18n();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("orders");

  const me = useQuery({
    queryKey: ["admin", "me"],
    queryFn: () => apiGet<{ isAdmin: boolean; userName: string }>("/admin/me"),
    retry: false,
  });

  const logout = useMutation({
    mutationFn: () => apiSend("/admin/logout", "POST"),
    onSuccess: () => {
      queryClient.setQueryData(["admin", "me"], null);
      queryClient.removeQueries({ queryKey: ["admin", "orders"] });
      queryClient.removeQueries({ queryKey: ["admin", "messages"] });
      queryClient.removeQueries({ queryKey: ["admin", "content"] });
    },
  });

  if (me.isLoading) {
    return (
      <section className="section admin-shell">
        <div className="container">{lang === "en" ? "Loading…" : "Загрузка…"}</div>
      </section>
    );
  }

  if (me.isError || !me.data?.isAdmin) {
    return <AdminLogin onLoggedIn={() => queryClient.invalidateQueries({ queryKey: ["admin"] })} />;
  }

  return (
    <section className="section admin-shell" style={{ paddingTop: 0 }}>
      <div className="container">
        <div className="admin-topbar">
          <h1 className="section__title" style={{ fontSize: "1.8rem", margin: 0 }}>
            {lang === "en" ? "Admin" : "Админка"}
          </h1>
          <div className="admin-tabs" role="tablist" aria-label={lang === "en" ? "Sections" : "Разделы"}>
            {TABS.map((item) => (
              <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={`tab${tab === item.id ? " active" : ""}`} onClick={() => setTab(item.id)}>
                {lang === "en" ? item.en : item.ru}
              </button>
            ))}
          </div>
          <span style={{ marginLeft: "auto", display: "inline-flex", gap: 8, flexWrap: "wrap" }}>
            <Link to="/" className="btn btn--ghost btn--sm">← {lang === "en" ? "To site" : "На сайт"}</Link>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => logout.mutate()} disabled={logout.isPending}>
              {lang === "en" ? "Log out" : "Выйти"}
            </button>
          </span>
        </div>

        {tab === "orders" && <OrdersPanel />}
        {tab === "messages" && <MessagesPanel />}
        {tab === "concerts" && <ConcertsAdmin />}
        {tab === "releases" && <ReleasesAdmin />}
        {tab === "news" && <NewsAdmin />}
        {tab === "media" && <MediaAdmin />}
        {tab === "band" && <BandAdmin />}
        {tab === "settings" && <SettingsAdmin />}

        {tab === "settings" && <PasswordAdmin />}
      </div>
    </section>
  );
}

/** Смена пароля администратора (требует текущий пароль). */
function PasswordAdmin() {
  const { lang } = useI18n();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(false);
    if (next.length < 8) {
      setError(lang === "en" ? "New password must be at least 8 characters." : "Новый пароль должен быть не короче 8 символов.");
      return;
    }
    if (next !== confirm) {
      setError(lang === "en" ? "Passwords do not match." : "Пароли не совпадают.");
      return;
    }
    try {
      await apiSend("/admin/change-password", "POST", { currentPassword: current, newPassword: next });
      setDone(true);
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="admin-panel">
      <form className="card admin-form" onSubmit={submit} noValidate>
        <h2>{lang === "en" ? "Change admin password" : "Смена пароля администратора"}</h2>
        <p className="card__meta" style={{ margin: 0 }}>
          {lang === "en"
            ? "Used to sign in to the admin panel. Use a long unique password."
            : "Используется для входа в админку. Придумайте длинный уникальный пароль."}
        </p>
        <div className="admin-form__grid">
          <div className="field">
            <label htmlFor="pw-current">{lang === "en" ? "Current password" : "Текущий пароль"}</label>
            <input id="pw-current" className="input" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="pw-next">{lang === "en" ? "New password" : "Новый пароль"}</label>
            <input id="pw-next" className="input" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="pw-confirm">{lang === "en" ? "Repeat new password" : "Повторите новый пароль"}</label>
            <input id="pw-confirm" className="input" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          </div>
        </div>
        {error && <div className="alert alert--error" role="alert">{error}</div>}
        {done && <div className="alert alert--success" role="status">{lang === "en" ? "Password changed." : "Пароль изменён."}</div>}
        <div className="admin-actions">
          <button type="submit" className="btn btn--primary btn--sm">{lang === "en" ? "Change password" : "Изменить пароль"}</button>
        </div>
      </form>
    </div>
  );
}

function AdminLogin({ onLoggedIn }: { onLoggedIn: () => void }) {
  const { lang } = useI18n();
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setBusy(true);
      setError(null);
      try {
        await apiSend("/admin/login", "POST", { userName: userName.trim(), password });
        onLoggedIn();
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setBusy(false);
      }
    },
    [userName, password, onLoggedIn],
  );

  return (
    <section className="section admin-shell">
      <div className="container" style={{ maxWidth: 460 }}>
        <h1 className="section__title" style={{ fontSize: "1.8rem" }}>{lang === "en" ? "Admin sign in" : "Вход в админку"}</h1>
        <form className="form" onSubmit={submit} style={{ marginTop: 24 }} noValidate>
          <div className="field">
            <label htmlFor="admin-user">{lang === "en" ? "Login" : "Логин"}</label>
            <input id="admin-user" className="input" autoComplete="username" value={userName} onChange={(e) => setUserName(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="admin-pass">{lang === "en" ? "Password" : "Пароль"}</label>
            <input id="admin-pass" className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {error && (
            <div className="alert alert--error" role="alert">
              {error}
            </div>
          )}
          <div>
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? (lang === "en" ? "Signing in…" : "Вход…") : lang === "en" ? "Sign in" : "Войти"}
            </button>
          </div>
        </form>
        <p style={{ marginTop: 20 }}>
          <Link to="/" className="btn btn--ghost btn--sm">← {lang === "en" ? "To site" : "На сайт"}</Link>
        </p>
      </div>
    </section>
  );
}

function OrdersPanel() {
  const { lang } = useI18n();
  const queryClient = useQueryClient();
  const orders = useQuery({ queryKey: ["admin", "orders"], queryFn: () => apiGet<OrderRequest[]>("/admin/orders") });
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: number }) => apiSend(`/admin/orders/${id}/status`, "PATCH", { status: ORDER_STATUS_LABELS[status] }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "orders"] }),
  });

  if (orders.isLoading) return <p className="card__meta">{lang === "en" ? "Loading…" : "Загрузка…"}</p>;
  if (orders.isError) return <div className="alert alert--error">{errorMessage(orders.error)}</div>;
  if (!orders.data || orders.data.length === 0) {
    return <p className="card__meta">{lang === "en" ? "No requests yet." : "Заявок пока нет."}</p>;
  }

  return (
    <div className="card" style={{ padding: 0, overflowX: "auto" }}>
      <table className="table">
        <thead>
          <tr>
            <th>#</th>
            <th>{lang === "en" ? "Received" : "Получено"}</th>
            <th>{lang === "en" ? "Name" : "Имя"}</th>
            <th>{lang === "en" ? "Phone" : "Телефон"}</th>
            <th>{lang === "en" ? "Comment" : "Комментарий"}</th>
            <th>{lang === "en" ? "Status" : "Статус"}</th>
          </tr>
        </thead>
        <tbody>
          {orders.data.map((order) => (
            <tr key={order.id}>
              <td>{order.id}</td>
              <td style={{ whiteSpace: "nowrap" }}>{formatDateTime(order.createdAt, lang)}</td>
              <td>{order.name}</td>
              <td style={{ whiteSpace: "nowrap" }}>{order.phone}</td>
              <td style={{ maxWidth: 320, whiteSpace: "pre-line" }}>{order.comment || "—"}</td>
              <td>
                <select className="select" value={order.status} disabled={setStatus.isPending} onChange={(e) => setStatus.mutate({ id: order.id, status: Number(e.target.value) })}>
                  {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MessagesPanel() {
  const { lang } = useI18n();
  const queryClient = useQueryClient();
  const messages = useQuery({ queryKey: ["admin", "messages"], queryFn: () => apiGet<MessageItem[]>("/admin/messages") });
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: number }) => apiSend(`/admin/messages/${id}/status`, "PATCH", { status: MESSAGE_STATUS_LABELS[status] }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "messages"] }),
  });

  useEffect(() => {
    if (copiedId === null) return;
    const timer = window.setTimeout(() => setCopiedId(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedId]);

  if (messages.isLoading) return <p className="card__meta">{lang === "en" ? "Loading…" : "Загрузка…"}</p>;
  if (messages.isError) return <div className="alert alert--error">{errorMessage(messages.error)}</div>;
  if (!messages.data || messages.data.length === 0) {
    return <p className="card__meta">{lang === "en" ? "No messages yet." : "Обращений пока нет."}</p>;
  }

  return (
    <div className="card" style={{ padding: 0, overflowX: "auto" }}>
      <table className="table">
        <thead>
          <tr>
            <th>#</th>
            <th>{lang === "en" ? "Received" : "Получено"}</th>
            <th>{lang === "en" ? "Name" : "Имя"}</th>
            <th>{lang === "en" ? "Contact" : "Контакт"}</th>
            <th>{lang === "en" ? "Message" : "Сообщение"}</th>
            <th>{lang === "en" ? "Status" : "Статус"}</th>
          </tr>
        </thead>
        <tbody>
          {messages.data.map((message) => (
            <tr key={message.id}>
              <td>{message.id}</td>
              <td style={{ whiteSpace: "nowrap" }}>{formatDateTime(message.createdAt, lang)}</td>
              <td>{message.name}</td>
              <td style={{ whiteSpace: "nowrap" }}>
                {/^\+?[\d\s\-()]+$/.test(message.contact) ? (
                  <a className="contact-link" href={`tel:${message.contact.replace(/[^\d+]/g, "")}`}>{message.contact}</a>
                ) : (
                  <a className="contact-link" href={`mailto:${message.contact}`}>{message.contact}</a>
                )}
              </td>
              <td style={{ maxWidth: 360, whiteSpace: "pre-line" }}>{message.body}</td>
              <td>
                <select className="select" value={message.status} disabled={setStatus.isPending} onChange={(e) => setStatus.mutate({ id: message.id, status: Number(e.target.value) })}>
                  {Object.entries(MESSAGE_STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  style={{ marginLeft: 8 }}
                  onClick={() => {
                    void navigator.clipboard?.writeText(message.contact).then(() => setCopiedId(message.id));
                  }}
                >
                  {copiedId === message.id ? (lang === "en" ? "Copied" : "Скопировано") : lang === "en" ? "Copy contact" : "Копировать контакт"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
