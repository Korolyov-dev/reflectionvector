import { NavLink, Outlet } from "react-router-dom";
import { useI18n } from "../lib/i18n";

const navItems = [
  { to: "/about", key: "about" },
  { to: "/music", key: "music" },
  { to: "/video", key: "video" },
  { to: "/gallery", key: "gallery" },
  { to: "/news", key: "news" },
  { to: "/concerts", key: "concerts" },
  { to: "/band", key: "band" },
  { to: "/contacts", key: "contacts" },
] as const;

export function Layout() {
  const { lang, setLang, t } = useI18n();

  return (
    <>
      <a href="#content" className="skip-link">
        {lang === "ru" ? "К содержанию" : "Skip to content"}
      </a>
      <header className="site-header">
        <div className="container site-header__inner">
          <NavLink to="/" className="brand" aria-label={t.brand}>
            <img
              className="brand__logo"
              src="/brand/logo-red.png"
              alt=""
              fetchPriority="high"
              decoding="async"
            />
            <span className="brand__text">
              <span className="brand__name">{t.brand}</span>
              <span className="brand__sub">{lang === "ru" ? "Official site" : "Вектор отражений"}</span>
            </span>
          </NavLink>

          <nav className="nav" aria-label={lang === "ru" ? "Основная навигация" : "Main navigation"}>
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? "active" : undefined)}>
                {t.nav[item.key]}
              </NavLink>
            ))}
            <NavLink to="/order" className={({ isActive }) => `nav__cta${isActive ? " active" : ""}`}>
              {t.nav.order}
            </NavLink>
          </nav>

          <div className="lang-switch" role="group" aria-label={lang === "ru" ? "Язык сайта" : "Site language"}>
            <button type="button" className={lang === "ru" ? "active" : ""} aria-pressed={lang === "ru"} onClick={() => setLang("ru")}>
              RU
            </button>
            <button type="button" className={lang === "en" ? "active" : ""} aria-pressed={lang === "en"} onClick={() => setLang("en")}>
              EN
            </button>
          </div>
        </div>
      </header>

      <main id="content">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <span>© {new Date().getFullYear()} {t.brand}. {t.footer.rights}</span>
          <span>
            <a href="/order">{t.footer.makeLink}</a>
            {" · "}
            <a href="/admin">{t.footer.admin}</a>
          </span>
        </div>
      </footer>
    </>
  );
}
