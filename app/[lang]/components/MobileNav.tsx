"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import type { ReactNode } from "react";
import { BookIcon, HomeIcon, ListIcon, NewsIcon, PhoneIcon } from "./icons";

/** Telefonda ekranın altında üzən naviqasiya — APK-dakı dock ilə eyni. */
export function MobileNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  const items: { href: string; label: string; icon: ReactNode }[] = [
    { href: "/", label: t("home"), icon: <HomeIcon size={21} /> },
    { href: "/guides", label: t("telimat"), icon: <BookIcon size={21} /> },
    { href: "/news", label: t("xeberler"), icon: <NewsIcon size={21} /> },
    { href: "/about", label: t("haqqimizda"), icon: <ListIcon size={21} /> },
    { href: "/contact", label: t("elaqe"), icon: <PhoneIcon size={21} /> },
  ];

  return (
    <nav className="c-bottom-nav" aria-label={t("mobileMenu")}>
      {items.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={active ? "is-active" : undefined}
            aria-current={active ? "page" : undefined}
          >
            {item.icon}
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
