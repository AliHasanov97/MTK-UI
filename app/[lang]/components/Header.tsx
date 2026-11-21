import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { HeaderAuth } from "./HeaderAuth";
import { LangSwitcher } from "./LangSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { getCompanyName } from "../lib/api/company";

export async function Header() {
  const [name, t, tCommon, tMeta] = await Promise.all([
    getCompanyName(),
    getTranslations("nav"),
    getTranslations("common"),
    getTranslations("meta"),
  ]);

  const links = [
    { href: "/system", label: t("sistem") },
    { href: "/guides", label: t("telimat") },
    { href: "/news", label: t("xeberler") },
    { href: "/about", label: t("haqqimizda") },
    { href: "/faq", label: t("faq") },
    { href: "/contact", label: t("elaqe") },
  ];

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="c-brand" href="/" aria-label={tCommon("homeAria", { name })}>
          <Image src="/logo.png" alt="" width={186} height={106} priority className="c-brand-logo" />
          <span className="c-brand-text">
            <strong>{name}</strong>
            <small>{tMeta("brandSubtitle")}</small>
          </span>
        </Link>

        <nav className="desktop-nav" aria-label={t("mainMenu")}>
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="header-right">
          <LangSwitcher />
          <ThemeToggle />
          <HeaderAuth />
        </div>
      </div>
    </header>
  );
}
