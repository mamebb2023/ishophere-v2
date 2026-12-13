import { Capacitor } from "@capacitor/core";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/hooks/useSettings";
import { PLAY_STORE_URL } from "@/lib/app-release";

const currentYear = new Date().getFullYear();
const native = Capacitor.isNativePlatform();

export function Footer({ flush = false }: { flush?: boolean }) {
  const { t } = useTranslation();
  const { settings } = useSettings();

  const linkClass =
    "inline-block transition-[color,translate] duration-150 hover:translate-x-0.5 hover:text-white rtl:hover:-translate-x-0.5";

  return (
    <footer
      className={
        flush ? "mt-0 hidden w-full sm:block" : "mt-8 hidden w-full sm:block"
      }
    >
      <div className="mx-auto w-full max-w-7xl px-safe">
        <div className="relative overflow-hidden rounded-t-3xl bg-[linear-gradient(135deg,var(--brand),var(--brand-2))] px-6 pt-10 pb-20 text-white shadow-lg sm:px-10 md:pb-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-e-16 -top-16 h-56 w-56 rounded-full bg-white/10"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 inset-s-1/3 h-44 w-44 rounded-full bg-black/10"
          />

          <div className="relative grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <img
                  src="/logo.png"
                  alt=""
                  className="h-9 w-9 rounded-lg bg-white/15 object-cover p-0.5 shadow-sm"
                />
                <span className="text-base font-bold tracking-tight">
                  {settings.shop_name}
                </span>
              </Link>
              <p className="max-w-xs text-xs leading-relaxed text-white/80">
                {t("footer.tagline")}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                {t("footer.shop")}
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-white/85">
                <li>
                  <Link to="/items" className={linkClass}>
                    {t("footer.allItems")}
                  </Link>
                </li>
                <li>
                  <Link to="/items?sort=newest" className={linkClass}>
                    {t("footer.newArrivals")}
                  </Link>
                </li>
                <li>
                  <Link to="/items?sort=price-asc" className={linkClass}>
                    {t("footer.bestValue")}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                {t("footer.quickLinks")}
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-white/85">
                <li>
                  <Link to="/account" className={linkClass}>
                    {t("footer.myAccount")}
                  </Link>
                </li>
                <li>
                  <Link to="/cart" className={linkClass}>
                    {t("footer.cart")}
                  </Link>
                </li>
                <li>
                  <Link to="/notifications" className={linkClass}>
                    {t("footer.notifications")}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                {t("footer.siteLinks")}
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-white/85">
                <li>
                  <Link to="/" className={linkClass}>
                    {t("footer.home")}
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className={linkClass}>
                    {t("footer.privacy")}
                  </Link>
                </li>
                {!native ? (
                  <li>
                    <a
                      href={PLAY_STORE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      {t("footer.androidApp")}
                    </a>
                  </li>
                ) : null}
              </ul>
            </div>
          </div>

          <div className="relative mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-5 text-xs text-white/75">
            <p>
              {t("footer.copyright", {
                year: currentYear,
                shop: settings.shop_name,
              })}
            </p>
            <Link to="/privacy" className={linkClass}>
              {t("footer.privacy")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
