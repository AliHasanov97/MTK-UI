import Image from "next/image";
import { Link } from "@/i18n/navigation";

export function Logo({
  name,
  href = "#top",
  variant = "header",
}: {
  name: string;
  href?: string;
  variant?: "header" | "footer";
}) {
  const brandClassName = variant === "footer" ? "brand footer-brand" : "brand";
  const markClassName =
    variant === "footer" ? "brand-mark brand-mark-footer" : "brand-mark brand-mark-header";

  return (
    <Link className={brandClassName} href={href} aria-label={`${name} ana səhifə`}>
      <Image
        src="/logo.png"
        alt={`${name} logo`}
        width={186}
        height={106}
        priority={variant === "header"}
        className={markClassName}
      />
      <span>{name}</span>
    </Link>
  );
}
