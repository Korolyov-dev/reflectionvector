import { useState, type FormEvent } from "react";
import { apiSend, errorMessage, type ContactsDto } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { telHref } from "../lib/format";

/** Прямые контакты на случай, если форма недоступна. */
function DirectContacts({ contacts }: { contacts?: ContactsDto | null }) {
  const { t } = useI18n();
  if (!contacts || (!contacts.phone && !contacts.email)) return null;
  return (
    <div className="card__text" style={{ marginTop: 16 }}>
      <div style={{ marginBottom: 8 }}>{t.forms.fallbackNote}</div>
      <div className="social-row">
        {contacts.phone && <a className="btn btn--ghost btn--sm" href={telHref(contacts.phone)}>{contacts.phone}</a>}
        {contacts.email && <a className="btn btn--ghost btn--sm" href={`mailto:${contacts.email}`}>{contacts.email}</a>}
      </div>
    </div>
  );
}

/** Форма заказа выступления: имя + телефон (обязательно), комментарий — по желанию. */
export function OrderForm({ contacts }: { contacts?: ContactsDto | null }) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [comment, setComment] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    if (!name.trim() || !phone.trim()) {
      setError(t.forms.required);
      return;
    }
    setSending(true);
    setError(null);
    try {
      await apiSend("/forms/orders", "POST", { name: name.trim(), phone: phone.trim(), comment: comment.trim() || null, website });
      setDone(true);
      setName("");
      setPhone("");
      setComment("");
      setWebsite("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="alert alert--success" role="status">
        {t.forms.orderSuccess}
      </div>
    );
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="order-name">{t.forms.orderName}</label>
        <input id="order-name" className="input" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="order-phone">{t.forms.orderPhone}</label>
        <input id="order-phone" className="input" type="tel" required autoComplete="tel" placeholder="+7 900 000-00-00" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="order-comment">{t.forms.orderComment}</label>
        <textarea id="order-comment" className="textarea" value={comment} onChange={(e) => setComment(e.target.value)} />
      </div>

      {/* Скрытая ловушка для ботов: настоящие пользователи это поле не заполняют. */}
      <div className="honeypot" aria-hidden="true">
        <label htmlFor="order-website">Website</label>
        <input id="order-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      {error && (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      )}

      <div>
        <button type="submit" className="btn btn--primary" disabled={sending}>
          {sending ? t.forms.sending : t.forms.orderSubmit}
        </button>
      </div>
      <DirectContacts contacts={contacts} />
    </form>
  );
}

/** Форма обращения: имя, контакт для ответа, текст сообщения. */
export function MessageForm({ contacts }: { contacts?: ContactsDto | null }) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    if (!name.trim() || !contact.trim() || !body.trim()) {
      setError(t.forms.required);
      return;
    }
    setSending(true);
    setError(null);
    try {
      await apiSend("/forms/messages", "POST", { name: name.trim(), contact: contact.trim(), body: body.trim(), website });
      setDone(true);
      setName("");
      setContact("");
      setBody("");
      setWebsite("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="alert alert--success" role="status">
        {t.forms.messageSuccess}
      </div>
    );
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="message-name">{t.forms.messageName}</label>
        <input id="message-name" className="input" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="message-contact">{t.forms.messageContact}</label>
        <input id="message-contact" className="input" required value={contact} onChange={(e) => setContact(e.target.value)} />
        <span className="field__hint">{t.forms.contactHint}</span>
      </div>
      <div className="field">
        <label htmlFor="message-body">{t.forms.messageBody}</label>
        <textarea id="message-body" className="textarea" required value={body} onChange={(e) => setBody(e.target.value)} />
      </div>

      <div className="honeypot" aria-hidden="true">
        <label htmlFor="message-website">Website</label>
        <input id="message-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      {error && (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      )}

      <div>
        <button type="submit" className="btn btn--primary" disabled={sending}>
          {sending ? t.forms.sending : t.forms.messageSubmit}
        </button>
      </div>
      <DirectContacts contacts={contacts} />
    </form>
  );
}
