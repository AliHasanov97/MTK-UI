/**
 * İctimai saytdakı video məlumatları üçün vahid mənbə.
 *
 * Videolar YouTube-da yerləşir, sayt isə onları öz pleyer qatı ilə göstərir.
 * Tam təqdimat və hər yazılı təlimat üçün uyğun YouTube video ID-si burada
 * saxlanılır. Başlıq/təsvir mətnləri dilə görə ayrıdır — ID, poster və müddət
 * isə dildən asılı deyil.
 */
import type { Locale } from "@/i18n/routing";

export const VIDEO_UPLOAD_DATE = "2026-10-26T05:17:18-07:00";
export const VIDEO_DURATION = "24:00";
export const VIDEO_DURATION_SECONDS = 1439.588;

/** Tam təqdimat videosu. */
export const VIDEO_YOUTUBE_ID = "fPo59r8XuUc";
export const VIDEO_YOUTUBE_URL = `https://www.youtube.com/watch?v=${VIDEO_YOUTUBE_ID}`;
export const VIDEO_EMBED_URL = `https://www.youtube.com/embed/${VIDEO_YOUTUBE_ID}`;
export const VIDEO_POSTER = "/video/mtk-taqdimat.jpg";

/** Ana səhifədə reklam xarakterli qısa təqdimat videosu. Ölçü: 2:24. */
export const PROMO_VIDEO_YOUTUBE_ID = "xKXjGQqH-XA";
export const PROMO_VIDEO_DURATION = "2:24";
export const PROMO_VIDEO_DURATION_SECONDS = 144;
export const PROMO_VIDEO_POSTER = "/video/mtk-qisa-teqdimat.jpg";

export type VideoMeta = { title: string; description: string; promoTitle: string };

const VIDEO_META: Record<Locale, VideoMeta> = {
  az: {
    title: "MTK — Mənzil Təsərrüfatı Kompleksi İdarəetmə Sistemi | Təqdimat",
    description:
      "MTK — binalar, mənzillər, inventar, maliyyə, HR, sakin müraciətləri və rollar üçün vahid idarəetmə sistemi. 24 dəqiqəlik tam təqdimat.",
    promoTitle: "MTK — Mənzil Təsərrüfatı Kompleksi İdarəetmə Sistemi | Qısa təqdimat",
  },
  ru: {
    title: "MTK — Система управления жилищным комплексом | Презентация",
    description:
      "MTK — единая система управления для зданий, квартир, склада, финансов, HR, обращений жителей и ролей. Полная 24-минутная презентация.",
    promoTitle: "MTK — Система управления жилищным комплексом | Краткая презентация",
  },
  kk: {
    title: "MTK — Тұрғын үй кешенін басқару жүйесі | Таныстырылым",
    description:
      "MTK — ғимараттар, пәтерлер, қойма, қаржы, HR, тұрғындардың өтініштері мен рөлдерге арналған бірыңғай басқару жүйесі. 24 минуттық толық таныстырылым.",
    promoTitle: "MTK — Тұрғын үй кешенін басқару жүйесі | Қысқаша таныстырылым",
  },
};

export function getVideoMeta(locale: string): VideoMeta {
  return VIDEO_META[locale === "ru" ? "ru" : locale === "kk" ? "kk" : "az"];
}

export type GuideVideo = {
  title: string;
  summary: string;
  /** YouTube video ID-si. */
  youtubeId: string;
  /** Tam təqdimatdan götürülən hissə üçün başlanğıc saniyəsi. */
  start?: number;
  poster: string;
  /** Saniyə ilə. */
  duration: number;
};

type GuideVideoMedia = Omit<GuideVideo, "title" | "summary">;

/**
 * Hər yazılı təlimat üçün birbaşa həmin səhifədə göstərilən video.
 * Eyni video bir neçə əlaqəli təlimatda istifadə oluna bilər.
 */
const GUIDE_VIDEO_MEDIA: Record<string, GuideVideoMedia> = {
  buildings: {
    youtubeId: "R1XeW79mLsE",
    poster: "/video/chapters/05-binalar.jpg",
    duration: 239,
  },
  inventory: {
    youtubeId: "LwfNjbQBE6w",
    poster: "/video/chapters/06-inventar.jpg",
    duration: 106,
  },
  contracts: {
    youtubeId: "yPdVR8Sc7Mk",
    poster: "/video/chapters/07-emeliyyatlar.jpg",
    duration: 147,
  },
  debts: {
    youtubeId: "8xrZfljX6ms",
    poster: "/video/chapters/09-transaksiyalar.jpg",
    duration: 76,
  },
  finance: {
    youtubeId: "yPdVR8Sc7Mk",
    poster: "/video/chapters/07-emeliyyatlar.jpg",
    duration: 147,
  },
  transactions: {
    youtubeId: "8xrZfljX6ms",
    poster: "/video/chapters/09-transaksiyalar.jpg",
    duration: 76,
  },
  reports: {
    youtubeId: "8xrZfljX6ms",
    poster: "/video/chapters/09-transaksiyalar.jpg",
    duration: 76,
  },
  appeals: {
    youtubeId: VIDEO_YOUTUBE_ID,
    start: 969,
    poster: "/video/chapters/10-muraciyetler.jpg",
    duration: 220,
  },
  hr: {
    youtubeId: "rQ7CiU_NbsA",
    poster: "/video/chapters/08-hr.jpg",
    duration: 179,
  },
  users: {
    youtubeId: VIDEO_YOUTUBE_ID,
    start: 1189,
    poster: "/video/chapters/11-identifikasiya.jpg",
    duration: 91,
  },
  administration: {
    youtubeId: VIDEO_YOUTUBE_ID,
    start: 1280,
    poster: "/video/chapters/12-audit.jpg",
    duration: 114,
  },
  profile: {
    youtubeId: VIDEO_YOUTUBE_ID,
    start: 1394,
    poster: "/video/chapters/13-mobil.jpg",
    duration: 45.588,
  },
};

const GUIDE_VIDEO_TEXT: Record<Locale, Record<string, { title: string; summary: string }>> = {
  az: {
    buildings: {
      title: "Binalar, mənzillər və sahiblər",
      summary: "Bina, mənzil, qaraj və sahib məlumatlarının qeydiyyatı və idarə edilməsi.",
    },
    inventory: {
      title: "İnventar və anbar",
      summary: "Materiallar, anbar daxilolmaları, çıxarışlar və xərclərin uçotu.",
    },
    contracts: {
      title: "Müqavilələr və əməliyyatlar",
      summary: "Müqavilələr, ödənişlər, tariflər və əməliyyatların sistemdə idarə edilməsi.",
    },
    debts: {
      title: "Hesablar, borclar və ödənişlər",
      summary: "Aylıq hesablar, borc məlumatları və ödəniş qrafiki ilə işləmə.",
    },
    finance: {
      title: "Maliyyə əməliyyatları",
      summary: "Ödənişlər, xərclər, əlavə gəlirlər, tariflər və müqavilələr.",
    },
    transactions: {
      title: "Transaksiyalar",
      summary: "Gəlir və xərclərin vahid maliyyə kitabında izlənməsi.",
    },
    reports: {
      title: "Hesabatlar və maliyyə mənzərəsi",
      summary: "Ödəniş qrafiki, ümumi hesabat və bina üzrə maliyyə göstəriciləri.",
    },
    appeals: {
      title: "Sakin müraciətləri",
      summary: "Müraciətin qeydiyyatı, statusu, məsul şəxs və cavablandırılması.",
    },
    hr: {
      title: "HR və əmək haqqı",
      summary: "İşçilər, ərizələr, əmrlər, tabel və əmək haqqı prosesləri.",
    },
    users: {
      title: "İstifadəçilər, rollar və qruplar",
      summary: "İstifadəçi yaratmaq, rol və qrup təyin etmək, giriş hüquqları.",
    },
    administration: {
      title: "Sistem idarəetməsi və audit",
      summary: "Şirkət profili, audit qeydləri və təhlükəsizlik ayarları.",
    },
    profile: {
      title: "Mobil tətbiq və sakin profili",
      summary: "Sakinin mobil tətbiqdə borc, ödəniş və müraciətlərə çıxışı.",
    },
  },
  ru: {
    buildings: {
      title: "Здания, квартиры и владельцы",
      summary: "Регистрация и управление данными о зданиях, квартирах, гаражах и владельцах.",
    },
    inventory: {
      title: "Инвентарь и склад",
      summary: "Учёт материалов, поступлений на склад, выдач и расходов.",
    },
    contracts: {
      title: "Договоры и операции",
      summary: "Договоры, платежи, тарифы и управление операциями в системе.",
    },
    debts: {
      title: "Счета, задолженности и платежи",
      summary: "Работа с ежемесячными счетами, данными о задолженности и графиком платежей.",
    },
    finance: {
      title: "Финансовые операции",
      summary: "Платежи, расходы, дополнительные доходы, тарифы и договоры.",
    },
    transactions: {
      title: "Транзакции",
      summary: "Отслеживание доходов и расходов в единой финансовой книге.",
    },
    reports: {
      title: "Отчёты и финансовая картина",
      summary: "График платежей, общий отчёт и финансовые показатели по зданию.",
    },
    appeals: {
      title: "Обращения жителей",
      summary: "Регистрация обращения, статус, ответственный и ответ.",
    },
    hr: {
      title: "HR и зарплата",
      summary: "Сотрудники, заявления, приказы, табель и процессы оплаты труда.",
    },
    users: {
      title: "Пользователи, роли и группы",
      summary: "Создание пользователей, назначение ролей и групп, права доступа.",
    },
    administration: {
      title: "Управление системой и аудит",
      summary: "Профиль компании, журнал аудита и настройки безопасности.",
    },
    profile: {
      title: "Мобильное приложение и профиль жителя",
      summary: "Доступ жителя к задолженности, платежам и обращениям в мобильном приложении.",
    },
  },
  kk: {
    buildings: {
      title: "Ғимараттар, пәтерлер және иелері",
      summary: "Ғимарат, пәтер, гараж және иесі туралы деректерді тіркеу мен басқару.",
    },
    inventory: {
      title: "Инвентарь және қойма",
      summary: "Материалдарды, қоймаға кірістерді, шығыстарды және шығындарды есепке алу.",
    },
    contracts: {
      title: "Шарттар және операциялар",
      summary: "Шарттар, төлемдер, тарифтер және операцияларды жүйеде басқару.",
    },
    debts: {
      title: "Шоттар, қарыздар және төлемдер",
      summary: "Айлық шоттармен, қарыз деректерімен және төлем кестесімен жұмыс.",
    },
    finance: {
      title: "Қаржы операциялары",
      summary: "Төлемдер, шығындар, қосымша кірістер, тарифтер және шарттар.",
    },
    transactions: {
      title: "Транзакциялар",
      summary: "Кірістер мен шығыстарды бірыңғай қаржы кітабында қадағалау.",
    },
    reports: {
      title: "Есептер және қаржылық көрініс",
      summary: "Төлем кестесі, жалпы есеп және ғимарат бойынша қаржылық көрсеткіштер.",
    },
    appeals: {
      title: "Тұрғындардың өтініштері",
      summary: "Өтінішті тіркеу, мәртебесі, жауапты тұлға және оған жауап беру.",
    },
    hr: {
      title: "HR және жалақы",
      summary: "Қызметкерлер, өтінімдер, бұйрықтар, табель және жалақы процестері.",
    },
    users: {
      title: "Пайдаланушылар, рөлдер және топтар",
      summary: "Пайдаланушы құру, рөл мен топ тағайындау, кіру құқықтары.",
    },
    administration: {
      title: "Жүйені басқару және аудит",
      summary: "Компания профилі, аудит жазбалары және қауіпсіздік параметрлері.",
    },
    profile: {
      title: "Мобильді қосымша және тұрғын профилі",
      summary: "Тұрғынның мобильді қосымшадағы қарызға, төлемдерге және өтініштерге қолжетімділігі.",
    },
  },
};

export function getGuideVideo(guideSlug: string, locale: string): GuideVideo | undefined {
  const media = GUIDE_VIDEO_MEDIA[guideSlug];
  const text = GUIDE_VIDEO_TEXT[locale === "ru" ? "ru" : locale === "kk" ? "kk" : "az"][guideSlug];
  if (!media || !text) return undefined;
  return { ...media, ...text };
}

export function formatVideoTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}
