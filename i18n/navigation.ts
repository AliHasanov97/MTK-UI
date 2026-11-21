import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * `next/link` və `next/navigation` əvəzinə buradan import olunur.
 *
 * `Link` dil prefiksini özü əlavə edir: href="/panel/binalar" → /az/panel/binalar.
 * `usePathname()` prefikssiz yolu qaytarır (/az/panel → /panel), yəni mövcud
 * `startsWith("/panel")` yoxlamaları dəyişmədən işləyir.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
