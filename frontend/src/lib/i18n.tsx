import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Lang = "ru" | "en";

export interface UiStrings {
  brand: string;
  nav: { home: string; about: string; music: string; video: string; gallery: string; news: string; concerts: string; band: string; contacts: string; order: string };
  hero: { tagline: string; listen: string; book: string };
  sections: { about: string; music: string; video: string; gallery: string; news: string; concerts: string; band: string; contacts: string; order: string };
  common: { loading: string; error: string; retry: string; empty: string; listen: string; watch: string; tickets: string; readMore: string; date: string; back: string };
  forms: {
    orderTitle: string; orderLead: string; orderName: string; orderPhone: string; orderComment: string; orderSubmit: string; orderSuccess: string;
    messageTitle: string; messageLead: string; messageName: string; messageContact: string; messageBody: string; messageSubmit: string; messageSuccess: string;
    sending: string; required: string; contactHint: string; fallbackNote: string;
  };
  footer: { rights: string; admin: string; makeLink: string };
}

const ru: UiStrings = {
  brand: "Вектор отражений",
  nav: {
    home: "Главная", about: "О группе", music: "Музыка", video: "Видео", gallery: "Галерея",
    news: "Новости", concerts: "Концерты", band: "Состав", contacts: "Контакты", order: "Заказать выступление",
  },
  hero: { tagline: "Reflection Vector", listen: "Слушать", book: "Заказать выступление" },
  sections: {
    about: "О группе", music: "Музыка", video: "Видео", gallery: "Галерея", news: "Новости",
    concerts: "Концерты", band: "Состав группы", contacts: "Контакты", order: "Заказать выступление",
  },
  common: {
    loading: "Загрузка…", error: "Не удалось загрузить данные.", retry: "Повторить", empty: "Пока пусто.",
    listen: "Слушать", watch: "Смотреть", tickets: "Билеты", readMore: "Подробнее", date: "Дата", back: "Назад",
  },
  forms: {
    orderTitle: "Заказать выступление",
    orderLead: "Хотите пригласить группу на событие? Оставьте имя и телефон — мы перезвоним.",
    orderName: "Ваше имя", orderPhone: "Телефон", orderComment: "Кратко о запросе (необязательно)", orderSubmit: "Отправить заявку",
    orderSuccess: "Спасибо! Заявка принята — мы свяжемся с вами по указанному телефону.",
    messageTitle: "Написать нам",
    messageLead: "Есть вопрос или предложение? Напишите — ответим на указанный контакт.",
    messageName: "Ваше имя", messageContact: "E-mail или телефон для ответа", messageBody: "Сообщение", messageSubmit: "Отправить сообщение",
    messageSuccess: "Спасибо! Сообщение отправлено — ответим на указанный контакт.",
    sending: "Отправка…", required: "Это поле обязательно.", contactHint: "Например, name@example.com или +7 900 000-00-00",
    fallbackNote: "Если форма не работает — позвоните или напишите нам напрямую:",
  },
  footer: { rights: "Все права защищены.", admin: "Админка", makeLink: "Заказать выступление" },
};

const en: UiStrings = {
  brand: "Reflection Vector",
  nav: {
    home: "Home", about: "About", music: "Music", video: "Video", gallery: "Gallery",
    news: "News", concerts: "Concerts", band: "Band", contacts: "Contacts", order: "Book us",
  },
  hero: { tagline: "Вектор отражений", listen: "Listen", book: "Book us" },
  sections: {
    about: "About", music: "Music", video: "Video", gallery: "Gallery", news: "News",
    concerts: "Concerts", band: "Band", contacts: "Contacts", order: "Book us",
  },
  common: {
    loading: "Loading…", error: "Could not load data.", retry: "Retry", empty: "Nothing here yet.",
    listen: "Listen", watch: "Watch", tickets: "Tickets", readMore: "Read more", date: "Date", back: "Back",
  },
  forms: {
    orderTitle: "Book us",
    orderLead: "Would you like to invite the band? Leave your name and phone — we will call you back.",
    orderName: "Your name", orderPhone: "Phone", orderComment: "Briefly about your enquiry (optional)", orderSubmit: "Send request",
    orderSuccess: "Thank you! We received your request and will contact you at the phone number provided.",
    messageTitle: "Contact us",
    messageLead: "Have a question or proposal? Write to us — we will reply to the contact you provide.",
    messageName: "Your name", messageContact: "E-mail or phone for reply", messageBody: "Message", messageSubmit: "Send message",
    messageSuccess: "Thank you! Your message has been sent — we will reply to the contact you provided.",
    sending: "Sending…", required: "This field is required.", contactHint: "For example, name@example.com or +7 900 000-00-00",
    fallbackNote: "If the form does not work — call or write to us directly:",
  },
  footer: { rights: "All rights reserved.", admin: "Admin", makeLink: "Book us" },
};

interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: UiStrings;
  /** Выбирает русский или английский вариант текста с откатом на русский, если английского нет. */
  pick: (ru: string | null | undefined, en: string | null | undefined) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);
const STORAGE_KEY = "rv.lang";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "en" ? "en" : "ru";
  });

  const setLang = (next: Lang) => {
    localStorage.setItem(STORAGE_KEY, next);
    setLangState(next);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<I18nContextValue>(() => {
    const strings = lang === "en" ? en : ru;
    return {
      lang,
      setLang,
      t: strings,
      pick: (ruText, enText) => {
        if (lang === "en") {
          const candidate = (enText ?? "").trim();
          return candidate.length > 0 ? candidate : (ruText ?? "");
        }
        return ruText ?? "";
      },
    };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
