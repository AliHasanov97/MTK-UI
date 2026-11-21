import type { Locale } from "@/i18n/routing";

/**
 * İctimai saytın məzmunu. UI açarları `messages/*.json`-dadır; burada isə
 * struktur data (modul siyahısı, FAQ, kartlar) saxlanılır — JSON-da massiv
 * saxlamaq əvəzinə tipi olan obyekt daha rahatdır.
 *
 * `az` mənbədir; `ru` ona `satisfies` ilə bağlanır — çatışmayan sahə build-də sınır.
 * İkonlar mətnə görə deyil, sabit `key`-ə görə seçilir (tərcümə ikonu sındırmasın).
 */

export type ModuleKey =
  | "buildings"
  | "contracts"
  | "transactions"
  | "reports"
  | "inventory"
  | "hr"
  | "appeals"
  | "access";

export type FeatureKey =
  | "debt"
  | "reports"
  | "appeal"
  | "profile"
  | "roles"
  | "auth"
  | "audit"
  | "finance";

export type PageCopy = {
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  title1: string;
  title2: string;
  title3?: string;
  lead: string;
  crumb: string;
};

export type SiteContent = {
  hero: {
    badge: string;
    title1: string;
    title2: string;
    lead: string;
    login: string;
    explore: string;
    stats: { value: string; label: string }[];
  };
  modules: {
    title: string;
    subtitle: string;
    guideLink: string;
    moreSystem: string;
    moreGuides: string;
    items: {
      key: ModuleKey;
      icon: string;
      title: string;
      text: string;
      points: string[];
      guideSlug?: string;
    }[];
  };
  flow: {
    title: string;
    subtitle: string;
    items: { icon: string; title: string; text: string }[];
  };
  roles: { title: string; subtitle: string; items: { name: string; text: string }[] };
  stats: { aria: string; items: { value: string; label: string }[] };
  compare: {
    title: string;
    subtitle: string;
    before: string;
    after: string;
    beforeItems: string[];
    afterItems: string[];
  };
  residents: {
    badge: string;
    title1: string;
    title2: string;
    lead: string;
    login: string;
    items: { key: FeatureKey; icon: string; title: string; text: string }[];
  };
  security: {
    title: string;
    subtitle: string;
    items: { key: FeatureKey; icon: string; title: string; text: string }[];
  };
  about: { badge: string; title1: string; title2: string; text: string[]; values: string[] };
  news: {
    title: string;
    subtitle: string;
    action: string;
    badge: string;
    empty: string;
    readMore: string;
    readTime: string;
  };
  faq: { title: string; subtitle: string; items: { q: string; a: string }[] };
  contact: {
    title: string;
    subtitle: string;
    email: string;
    phone: string;
    address: string;
    hours: string;
    write: string;
    call: string;
    placeholder: string;
  };
  closing: { title: string; text: string; login: string; contact: string };
  video: {
    featureEyebrow: string;
    featureTitle: string;
    featureText: string;
    featureCta: string;
    promoEyebrow: string;
    promoTitle: string;
    promoText: string;
    promoFacts: string[];
    promoAria: string;
  };
  android: {
    badge: string;
    title1: string;
    title2: string;
    text: string;
    download: string;
    points: string[];
    imageAlt: string;
  };
  footer: {
    note: string;
    appTitle: string;
    appSub: string;
    product: string;
    company: string;
    contact: string;
    system: string;
    video: string;
    guides: string;
    news: string;
    faq: string;
    about: string;
    contactLink: string;
    privacy: string;
    rights: string;
    madeBy: string;
    madeByAria: string;
    androidLabel: string;
  };
  pages: {
    sistem: PageCopy;
    telimat: PageCopy & {
      rolesLabel: string;
      sectionsAria: string;
      guidesLabel: string;
      videoBadge: string;
      videoTitleSuffix: string;
      tipsTitle: string;
      relatedTitle: string;
      panelLogin: string;
    };
    xeberler: PageCopy & {
      empty: string;
      backAll: string;
      author: string;
      imagesAria: string;
      imageAlt: string;
      filesAria: string;
      filesTitle: string;
      filesLead: string;
      download: string;
      footerMeta: string;
      otherNews: string;
      articleFallback: string;
      notFoundTitle: string;
    };
    haqqimizda: PageCopy;
    faq: PageCopy;
    elaqe: PageCopy & {
      reasonsTitle: string;
      reasonAccount: string;
      reasonUsageLead: string;
      reasonUsageGuides: string;
      reasonUsageAnd: string;
      reasonUsageFaq: string;
      reasonUsageTail: string;
      reasonDebt: string;
    };
    mexfilik: PageCopy & {
      sections: { heading: string; text?: string; list?: string[] }[];
      disclaimer: string;
    };
    taqdimat: PageCopy & {
      badge: string;
      summaryTitle: string;
      summaryText: string;
      note: string;
      pointsAria: string;
      points: string[];
      guidesTitle: string;
      guidesLead: string;
      allGuides: string;
      guideLink: string;
      ctaTitle: string;
      ctaText: string;
      ctaLogin: string;
      ctaGuides: string;
      crumbSystem: string;
    };
  };
};

const az: SiteContent = {
  hero: {
    badge: "MƏNZİL-TİKİNTİ KOOPERATİVİ",
    title1: "Bütün işlər",
    title2: "bir sistemdə.",
    lead: "Binalar, mənzillər, hesablar, maliyyə, inventar və işçi heyəti — hamısı bir yerdə. Şəffaf, dəqiq və sadə.",
    login: "Sistemə daxil ol",
    explore: "İmkanlara bax ↓",
    stats: [
      { value: "8", label: "Modul" },
      { value: "5", label: "Rol" },
      { value: "1", label: "Baza" },
      { value: "100%", label: "Tarixçə" },
    ],
  },
  modules: {
    title: "Sistemin imkanları",
    subtitle: "Səkkiz modul, bir ortaq məlumat bazası",
    guideLink: "Bu modulun təlimatı →",
    moreSystem: "Sistem haqqında ətraflı →",
    moreGuides: "İstifadə təlimatları →",
    items: [
      {
        key: "buildings",
        icon: "⌂",
        title: "Binalar və mənzillər",
        text: "Məhəllənin bütün fondu bir yerdə.",
        points: ["Binalar, mənzillər, qarajlar", "Sahiblər və sahiblik tarixçəsi", "İzometrik bina sxemi"],
        guideSlug: "buildings",
      },
      {
        key: "contracts",
        icon: "₼",
        title: "Müqavilə və borclar",
        text: "Tarifə əsasən avtomatik hesablama.",
        points: ["Müqavilələr, müştərilər, tədarükçülər", "Hesablar, avans və qismən ödənişlər", "Sahib üzrə borc izləmə"],
        guideSlug: "contracts",
      },
      {
        key: "transactions",
        icon: "⇄",
        title: "Tranzaksiyalar",
        text: "Hər gəlir və xərcin izlənə bilən qeydi.",
        points: ["Ümumi mühasibat kitabı", "Xərc və gəlir daxiletmə formaları", "Qəbz və sənəd əlavələri"],
        guideSlug: "transactions",
      },
      {
        key: "reports",
        icon: "▩",
        title: "Hesabatlar",
        text: "Maliyyə mənzərəsi bir baxışda.",
        points: ["Ödəniş qrafiki", "Ümumi maliyyə hesabatı", "Sahib üçün şəxsi hesabat"],
        guideSlug: "reports",
      },
      {
        key: "inventory",
        icon: "▦",
        title: "İnventar və anbar",
        text: "Material və avadanlıq uçotu.",
        points: ["Anbar və materiallar", "Daxilolmalar (qaimələr)", "Çıxarışlar və qalıq"],
        guideSlug: "inventory",
      },
      {
        key: "hr",
        icon: "◈",
        title: "HR və əmək haqqı",
        text: "İşçi heyətinin tam idarəsi.",
        points: ["İşçilər, ərizələr, əmrlər", "Tabel və istehsalat təqvimi", "Əmək haqqı və məzuniyyət ödənişləri"],
        guideSlug: "hr",
      },
      {
        key: "appeals",
        icon: "✳",
        title: "Müraciətlər",
        text: "Sakinlərlə açıq əlaqə.",
        points: ["Müraciətin qeydiyyatı", "Statusun izlənməsi", "Məsul şəxsə yönləndirmə"],
        guideSlug: "appeals",
      },
      {
        key: "access",
        icon: "◐",
        title: "İcazələr və audit",
        text: "Hər kəs yalnız öz səlahiyyətində.",
        points: ["İstifadəçilər, rollar, qruplar", "Rol əsaslı giriş", "Audit qeydləri — kim nə etdi"],
        guideSlug: "users",
      },
    ],
  },
  flow: {
    title: "Necə işləyir",
    subtitle: "Qeydiyyatdan hesabata dörd addım",
    items: [
      {
        icon: "⌂",
        title: "Qeydiyyat",
        text: "Bina, mənzil, sahib və müqavilə məlumatları bir dəfə daxil edilir.",
      },
      {
        icon: "₼",
        title: "Hesablama",
        text: "Tariflər əsasında aylıq hesablar və borclar avtomatik yaranır.",
      },
      {
        icon: "⇄",
        title: "Ödəniş və xərc",
        text: "Daxilolmalar, xərclər və maaşlar tranzaksiya kitabına düşür.",
      },
      {
        icon: "▩",
        title: "Hesabat",
        text: "Eyni məlumat əsasında qrafik və ümumi hesabatlar hazırlanır.",
      },
    ],
  },
  roles: {
    title: "Kimlər üçündür",
    subtitle: "Bir komanda, hər kəs öz rolunda",
    items: [
      {
        name: "İdarəçi",
        text: "Bütün modullar, istifadəçi və rol idarəsi, audit və sistem ayarları.",
      },
      { name: "Komandant", text: "Binalar, inventar, müqavilələr, müraciətlər və HR." },
      {
        name: "Mühasib",
        text: "Müqavilələr, borclar, maliyyə əməliyyatları, tranzaksiyalar və hesabatlar.",
      },
      {
        name: "Mənzil sahibi",
        text: "Öz borcu, tarifləri, tranzaksiyaları, hesabatı, müraciətləri və profili.",
      },
    ],
  },
  stats: {
    aria: "Sistem rəqəmlərlə",
    items: [
      { value: "8", label: "inteqrə modul" },
      { value: "5", label: "istifadəçi rolu" },
      { value: "1", label: "vahid məlumat bazası" },
      { value: "100%", label: "əməliyyat tarixçəsi" },
    ],
  },
  compare: {
    title: "Əvvəl və indi",
    subtitle: "Dağınıq qeydlərdən vahid sistemə keçidin fərqi",
    before: "Əvvəl",
    after: "Sistemlə",
    beforeItems: [
      "Excel cədvəlləri və kağız qeydlər",
      "Borc və ödənişlər müxtəlif faylda",
      "Kim nəyi dəyişdi — bilinmir",
      "Sakin məlumat üçün idarəyə zəng edir",
      "Hesabat əl ilə, gec hazırlanır",
    ],
    afterItems: [
      "Vahid sistem, ortaq məlumat bazası",
      "Hesablar, borclar və ödənişlər bir yerdə",
      "Hər əməliyyatın audit qeydi var",
      "Sakin borcunu və tarixçəsini özü görür",
      "Hesabatlar real vaxtda hazırdır",
    ],
  },
  residents: {
    badge: "SAKİNLƏR ÜÇÜN",
    title1: "Mənzil sahibisinizsə,",
    title2: "hər şey əlinizdədir.",
    lead: "Şəxsi panelinizə daxil olun, borcunuzu yoxlayın və idarəyə müraciət göndərin.",
    login: "Şəxsi panelə daxil ol",
    items: [
      {
        key: "debt",
        icon: "₼",
        title: "Borcunuzu görün",
        text: "Cari borc, hesablar və ödəniş tarixçəsi şəxsi panelinizdədir.",
      },
      {
        key: "reports",
        icon: "▩",
        title: "Hesabat və tariflər",
        text: "Tarifləri və şəxsi hesabatınızı istədiyiniz vaxt yoxlayın.",
      },
      {
        key: "appeal",
        icon: "✳",
        title: "Müraciət göndərin",
        text: "Problemi qeyd edin, statusunu izləyin, idarəyə zəng etməyə ehtiyac yoxdur.",
      },
      {
        key: "profile",
        icon: "☺",
        title: "Profil",
        text: "Əlaqə məlumatlarınızı və mənzil/qaraj siyahınızı bir yerdə saxlayın.",
      },
    ],
  },
  security: {
    title: "Etibarlı və izlənə bilən",
    subtitle: "Maliyyə və şəxsi məlumatlar yalnız səlahiyyəti olanlara açıqdır",
    items: [
      {
        key: "roles",
        icon: "◐",
        title: "Rol əsaslı giriş",
        text: "Hər istifadəçi yalnız öz səlahiyyətinə aid bölmələri görür.",
      },
      {
        key: "auth",
        icon: "✓",
        title: "Mərkəzləşmiş autentifikasiya",
        text: "Giriş Keycloak vasitəsilə, ayrıca şifrə saxlanmadan həyata keçirilir.",
      },
      {
        key: "audit",
        icon: "≡",
        title: "Audit qeydləri",
        text: "Kim, nə vaxt, nəyi dəyişdi — administrator hər şeyi izləyə bilir.",
      },
      {
        key: "finance",
        icon: "⇄",
        title: "İzlənə bilən maliyyə",
        text: "Hər gəlir və xərc tranzaksiya kitabında sənədlə birlikdə saxlanılır.",
      },
    ],
  },
  about: {
    badge: "HAQQIMIZDA",
    title1: "Məhəllə idarəçiliyində",
    title2: "aydınlıq üçün.",
    text: [
      "Bu sistem Mənzil-Tikinti Kooperativinin gündəlik işini sadələşdirmək üçün hazırlanıb: binalar, mənzillər, kommunal hesablar, maliyyə, inventar və işçi heyəti ayrı-ayrı cədvəllərdə yox, bir yerdə idarə olunur.",
      "Məqsədimiz idarəetməni şəffaf etməkdir: idarəçi tam mənzərəni, mühasib dəqiq rəqəmləri, sakin isə öz borcunu və müraciətinin gedişatını görür.",
    ],
    values: ["Şəffaflıq", "Dəqiqlik", "Sadəlik", "Hesabatlılıq"],
  },
  news: {
    title: "Son xəbərlər",
    subtitle: "Kooperativdən elanlar və yeniliklər",
    action: "Hamısı",
    badge: "XƏBƏRLƏR",
    empty: "Hələ xəbər yayımlanmayıb. Yeni elanlar burada görünəcək.",
    readMore: "Ətraflı oxu",
    readTime: "Təxmini oxuma: 2 dəq",
  },
  faq: {
    title: "Tez-tez verilən suallar",
    subtitle: "Ən çox soruşulanlar",
    items: [
      {
        q: "Sistemə necə giriş əldə edə bilərəm?",
        a: "Giriş hesabları kooperativin idarəsi tərəfindən yaradılır. Hesabınız yoxdursa, idarəyə müraciət edin; yaradıldıqdan sonra “Daxil ol” düyməsi ilə daxil olun.",
      },
      {
        q: "Mənzil sahibi olaraq nəyi görürəm?",
        a: "Öz borcunuzu, tarifləri, tranzaksiyalarınızı, hesabatınızı, müraciətlərinizi və profilinizi. Digər sakinlərin məlumatları sizə görünmür.",
      },
      {
        q: "Borc necə hesablanır?",
        a: "Müqavilə və tariflər əsasında aylıq hesablar avtomatik yaranır. Qismən və avans ödənişlər də nəzərə alınır, qalıq borc hər hesab üzrə göstərilir.",
      },
      {
        q: "Məlumatlarım təhlükəsizdir?",
        a: "Giriş rola görə məhdudlaşdırılıb, autentifikasiya mərkəzləşmiş şəkildə aparılır və bütün dəyişikliklər audit qeydlərində saxlanılır.",
      },
      {
        q: "Müraciətimin nə vəziyyətdə olduğunu necə bilərəm?",
        a: "“Müraciətlər” bölməsində hər müraciətin statusu göstərilir. Yeni müraciəti də oradan göndərə bilərsiniz.",
      },
      {
        q: "Hesabatları yükləmək olar?",
        a: "Bəli, ödəniş qrafiki və ümumi hesabat panelin “Hesabatlar” bölməsindədir. Əmək haqqı qəbzləri isə PDF formatında çıxarıla bilir.",
      },
      {
        q: "Mobil telefondan istifadə etmək olar?",
        a: "Bəli, sistem telefon və planşet ekranlarına uyğunlaşdırılıb; cədvəllər kiçik ekranda kart görünüşünə keçir.",
      },
    ],
  },
  contact: {
    title: "Bizimlə əlaqə",
    subtitle: "Sualınız və ya giriş tələbiniz varsa, yazın və ya zəng edin",
    email: "E-poçt",
    phone: "Telefon",
    address: "Ünvan",
    hours: "İş saatları",
    write: "Məktub göndər",
    call: "Zəng et",
    placeholder: "Əlavə olunacaq",
  },
  closing: {
    title: "İdarəetmədə şəffaflıq",
    text: "İdarəçi tam mənzərəni, mühasib dəqiq rəqəmləri, sakin isə öz borcunu və müraciətinin gedişatını görür.",
    login: "Daxil ol",
    contact: "Bizimlə əlaqə",
  },
  video: {
    featureEyebrow: "Video təqdimat",
    featureTitle: "Sistemi 24 dəqiqədə görün.",
    featureText:
      "Binalar, maliyyə, inventar, HR və sakin müraciətləri — bütün modullar bir təqdimatda. Hər modulun videosu uyğun yazılı təlimatın içindədir.",
    featureCta: "Videoya bax",
    promoEyebrow: "Qısa təqdimat",
    promoTitle: "Sistemi 2 dəqiqədə kəşf edin.",
    promoText: "Binalar, maliyyə, inventar, HR və sakin müraciətləri bir videoda.",
    promoFacts: ["8 modul", "5 rol", "1 baza"],
    promoAria: "Qısa təqdimat videosuna bax",
  },
  android: {
    badge: "ANDROID TƏTBİQ",
    title1: "İdarəetmə",
    title2: "cibinizdə.",
    text: "Borc, ödəniş və müraciətlər telefonda — brauzer açmadan. Tətbiq yeni versiyanı özü tapır və bir toxunuşla yenilənir.",
    download: "APK yüklə",
    points: ["Borc və ödənişlər", "Müraciət göndərmə", "Bildirişlər", "Özünü yeniləyir"],
    imageAlt: "MTK mobil tətbiqi — əsas ekran",
  },
  footer: {
    note: "Binalar, mənzillər, hesablar, maliyyə, inventar və işçi heyəti — bir ortaq məlumat bazasında.",
    appTitle: "Android tətbiq",
    appSub: "APK yüklə",
    product: "Məhsul",
    company: "Şirkət",
    contact: "Əlaqə",
    system: "Sistem haqqında",
    video: "Video təqdimat",
    guides: "Təlimat",
    news: "Xəbərlər",
    faq: "FAQ",
    about: "Haqqımızda",
    contactLink: "Əlaqə",
    privacy: "Məxfilik",
    rights: "Bütün hüquqlar qorunur.",
    madeBy: "Hazırlayan",
    madeByAria: "Hazırlayan: Əli Həsənov — LinkedIn profili",
    androidLabel: "Android tətbiq",
  },
  pages: {
    sistem: {
      metaTitle: "Sistem haqqında",
      metaDescription:
        "8 modul bir sistemdə: binalar və mənzillər, müqavilələr, borclar, tranzaksiyalar, hesabatlar, inventar, HR və sakin müraciətləri.",
      eyebrow: "SİSTEM HAQQINDA",
      title1: "Sistem necə qurulub ",
      title2: "və nə verir.",
      lead: "Modullar, iş axını, rollar və təhlükəsizlik — bir səhifədə.",
      crumb: "Sistem haqqında",
    },
    telimat: {
      metaTitle: "İstifadə təlimatı",
      metaDescription:
        "12 modul üzrə addım-addım təlimat: bina və mənzil qeydiyyatı, borc hesablanması, ödənişlər, hesabatlar, HR və istifadəçi rolları.",
      eyebrow: "TƏLİMAT",
      title1: "Sistemdən istifadə ",
      title2: "təlimatı.",
      lead: "Hər bölmə üçün addım-addım izahat. Bölməni seçin və ya rolunuza uyğun təlimatlara baxın.",
      crumb: "Təlimat",
      rolesLabel: "Kim istifadə edir:",
      sectionsAria: "Bölmələr",
      guidesLabel: "Təlimatlar",
      videoBadge: "VİDEO TƏLİMAT",
      videoTitleSuffix: "video təlimat",
      tipsTitle: "Məsləhətlər",
      relatedTitle: "Əlaqəli təlimatlar",
      panelLogin: "Panelə daxil ol",
    },
    xeberler: {
      metaTitle: "Xəbərlər və elanlar",
      metaDescription:
        "Kooperativin son xəbərləri, elanları və rəsmi sənədləri — borc hesablamaları, iş qrafiki və digər yeniliklər.",
      eyebrow: "XƏBƏRLƏR",
      title1: "Xəbərlər və ",
      title2: "elanlar.",
      lead: "Kooperativin son xəbərləri və elanları.",
      crumb: "Xəbərlər",
      empty: "Hələ yayımlanmış xəbər yoxdur.",
      backAll: "Bütün xəbərlər",
      author: "Müəllif",
      imagesAria: "Xəbər şəkilləri",
      imageAlt: "{title} — şəkil {n}",
      filesAria: "Əlavə fayllar",
      filesTitle: "Əlavə fayllar",
      filesLead: "Xəbərlə bağlı sənədlər və materiallar",
      download: "Endir ↓",
      footerMeta: "Xəbərlər və elanlar",
      otherNews: "Digər xəbərlərə bax",
      articleFallback: "Kooperativin rəsmi xəbəri.",
      notFoundTitle: "Xəbər tapılmadı",
    },
    haqqimizda: {
      metaTitle: "Haqqımızda",
      metaDescription:
        "MTK-nın missiyası, dəyərləri və idarəetmə yanaşması: şəffaflıq, dəqiqlik, sadəlik və hesabatlılıq — bir ortaq məlumat bazasında.",
      eyebrow: "HAQQIMIZDA",
      title1: "Biz kimik və ",
      title2: "nə edirik.",
      lead: "Kooperativin gündəlik işini şəffaf və izlənə bilən etmək üçün qurulmuş idarəetmə sistemi.",
      crumb: "Haqqımızda",
    },
    faq: {
      metaTitle: "Tez-tez verilən suallar",
      metaDescription:
        "Giriş, borc hesablanması, müraciətlər, hesabatlar və mobil istifadə haqqında tez-tez verilən suallar və qısa cavablar.",
      eyebrow: "FAQ",
      title1: "Tez-tez verilən ",
      title2: "suallar.",
      lead: "Giriş, borc hesablaması, müraciətlər və hesabatlar haqqında qısa cavablar.",
      crumb: "FAQ",
    },
    elaqe: {
      metaTitle: "Əlaqə",
      metaDescription:
        "Kooperativ idarəsi ilə əlaqə: e-poçt, ünvan və iş saatları. Sual, giriş tələbi və təkliflər üçün bizə yazın.",
      eyebrow: "ƏLAQƏ",
      title1: "Bizimlə ",
      title2: "əlaqə saxlayın.",
      lead: "Sualınız, giriş tələbiniz və ya təklifiniz varsa, yazın və ya zəng edin.",
      crumb: "Əlaqə",
      reasonsTitle: "Tez-tez müraciət səbəbləri",
      reasonAccount: "Sistemə giriş hesabı almaq — kooperativin idarəsinə yazın.",
      reasonUsageLead: "Sistemdən istifadə ilə bağlı sual — əvvəlcə ",
      reasonUsageGuides: "təlimata",
      reasonUsageAnd: " və ",
      reasonUsageFaq: "FAQ",
      reasonUsageTail: "-a baxın.",
      reasonDebt:
        "Borc və ödəniş məsələləri — panelin “Borclar” və “Tranzaksiyalar” bölməsində məlumat var.",
    },
    mexfilik: {
      metaTitle: "Məxfilik və istifadə şərtləri",
      metaDescription:
        "Şəxsi məlumatların toplanması, saxlanması və istifadəsi, istifadəçi hüquqları və sistemdən istifadə şərtləri.",
      eyebrow: "MƏXFİLİK",
      title1: "Məxfilik və ",
      title2: "istifadə şərtləri.",
      lead: "",
      crumb: "Məxfilik",
      sections: [
        {
          heading: "Toplanan məlumat",
          text: "Sistemdə kooperativin fəaliyyəti üçün lazım olan məlumatlar saxlanılır: sahiblər, mənzillər, müqavilələr, ödənişlər, işçi məlumatları və müraciətlər.",
        },
        {
          heading: "Giriş və səlahiyyətlər",
          text: "Giriş mərkəzləşmiş autentifikasiya ilə həyata keçirilir. Hər istifadəçi yalnız rolunun icazə verdiyi bölmələri görür.",
        },
        {
          heading: "Audit",
          text: "Sistemdəki dəyişikliklər audit qeydlərində saxlanılır: kim, nə vaxt, nəyi dəyişdi.",
        },
        {
          heading: "İstifadə qaydaları",
          list: [
            "Giriş məlumatlarınızı üçüncü şəxslərə verməyin.",
            "Sistemdəki məlumatları yalnız vəzifə öhdəliyiniz çərçivəsində istifadə edin.",
            "Səhv və ya şübhəli fəaliyyət görsəniz, kooperativin idarəsinə bildirin.",
          ],
        },
      ],
      disclaimer: "Bu mətn ümumi xarakterlidir və hüquqi baxımdan yoxlanıldıqdan sonra təsdiq edilməlidir.",
    },
    taqdimat: {
      metaTitle: "Video təqdimat",
      metaDescription:
        "MTK idarəetmə sisteminin 24 dəqiqəlik tam təqdimatı: binalar, maliyyə, inventar, HR, müraciətlər, rollar və audit.",
      eyebrow: "VİDEO TƏQDİMAT",
      title1: "Sistemi ",
      title2: "24 dəqiqədə",
      title3: " kəşf edin.",
      lead: "Binalar, maliyyə, inventar, HR və sakin müraciətləri — MTK-nın bütün imkanları bir təqdimatda. Hər modulun ayrıca videosu uyğun yazılı təlimatın içindədir.",
      crumb: "Video təqdimat",
      crumbSystem: "Sistem",
      badge: "24 dəqiqəlik tur",
      summaryTitle: "Bir videoda bütün MTK",
      summaryText:
        "Video sistemin ümumi mənzərəsini göstərir: binalar və mənzillər, inventar, maliyyə əməliyyatları, əmək haqqı və HR, tranzaksiyalar, hesabatlar, sakin müraciətləri, rollar və audit.",
      note: "Video 26.10.2026 tarixində yayımlanıb. İnterfeys yeniləndikcə yazılı təlimatlar daha aktual mənbə olaraq qalır.",
      pointsAria: "Video mövzuları",
      points: [
        "Binalar və mənzillər",
        "İnventar və anbar",
        "Maliyyə və müqavilələr",
        "HR və əmək haqqı",
        "Müraciətlər",
        "Rollar və audit",
      ],
      guidesTitle: "Yazılı təlimatlar",
      guidesLead: "Hər modulun videosu həmin təlimatın səhifəsindədir.",
      allGuides: "Bütün təlimatlar →",
      guideLink: "Təlimata bax →",
      ctaTitle: "Sistemi yaxından görmək istəyirsiniz?",
      ctaText: "Panelə daxil olun və ya yazılı təlimatlarla başlayın.",
      ctaLogin: "Panelə daxil ol",
      ctaGuides: "Yazılı təlimatlar",
    },
  },
};

const ru: SiteContent = {
  hero: {
    badge: "ЖИЛИЩНО-СТРОИТЕЛЬНЫЙ КООПЕРАТИВ",
    title1: "Все дела",
    title2: "в одной системе.",
    lead: "Здания, квартиры, счета, финансы, склад и персонал — всё в одном месте. Прозрачно, точно и просто.",
    login: "Войти в систему",
    explore: "Смотреть возможности ↓",
    stats: [
      { value: "8", label: "Модулей" },
      { value: "5", label: "Ролей" },
      { value: "1", label: "База" },
      { value: "100%", label: "История" },
    ],
  },
  modules: {
    title: "Возможности системы",
    subtitle: "Восемь модулей, одна общая база данных",
    guideLink: "Инструкция по модулю →",
    moreSystem: "Подробнее о системе →",
    moreGuides: "Инструкции по использованию →",
    items: [
      {
        key: "buildings",
        icon: "⌂",
        title: "Здания и квартиры",
        text: "Весь жилой фонд в одном месте.",
        points: ["Здания, квартиры, гаражи", "Владельцы и история владения", "Изометрическая схема здания"],
        guideSlug: "buildings",
      },
      {
        key: "contracts",
        icon: "₼",
        title: "Договоры и задолженности",
        text: "Автоматический расчёт по тарифу.",
        points: ["Договоры, клиенты, поставщики", "Счета, авансы и частичные оплаты", "Учёт задолженности по владельцу"],
        guideSlug: "contracts",
      },
      {
        key: "transactions",
        icon: "⇄",
        title: "Операции",
        text: "Прослеживаемая запись каждого дохода и расхода.",
        points: ["Общая бухгалтерская книга", "Формы ввода доходов и расходов", "Квитанции и приложения документов"],
        guideSlug: "transactions",
      },
      {
        key: "reports",
        icon: "▩",
        title: "Отчёты",
        text: "Финансовая картина одним взглядом.",
        points: ["График платежей", "Общий финансовый отчёт", "Личный отчёт для владельца"],
        guideSlug: "reports",
      },
      {
        key: "inventory",
        icon: "▦",
        title: "Инвентарь и склад",
        text: "Учёт материалов и оборудования.",
        points: ["Склад и материалы", "Поступления (накладные)", "Выдачи и остаток"],
        guideSlug: "inventory",
      },
      {
        key: "hr",
        icon: "◈",
        title: "HR и зарплата",
        text: "Полное управление персоналом.",
        points: ["Сотрудники, заявления, приказы", "Табель и производственный календарь", "Зарплата и отпускные выплаты"],
        guideSlug: "hr",
      },
      {
        key: "appeals",
        icon: "✳",
        title: "Обращения",
        text: "Открытая связь с жителями.",
        points: ["Регистрация обращения", "Отслеживание статуса", "Направление ответственному"],
        guideSlug: "appeals",
      },
      {
        key: "access",
        icon: "◐",
        title: "Права и аудит",
        text: "Каждый — только в пределах своих полномочий.",
        points: ["Пользователи, роли, группы", "Ролевой доступ", "Журнал аудита — кто что сделал"],
        guideSlug: "users",
      },
    ],
  },
  flow: {
    title: "Как это работает",
    subtitle: "Четыре шага от регистрации до отчёта",
    items: [
      {
        icon: "⌂",
        title: "Регистрация",
        text: "Данные о здании, квартире, владельце и договоре вводятся один раз.",
      },
      {
        icon: "₼",
        title: "Расчёт",
        text: "На основе тарифов автоматически формируются ежемесячные счета и задолженности.",
      },
      {
        icon: "⇄",
        title: "Оплата и расходы",
        text: "Поступления, расходы и зарплаты попадают в книгу операций.",
      },
      {
        icon: "▩",
        title: "Отчёт",
        text: "На основе тех же данных строятся графики и общие отчёты.",
      },
    ],
  },
  roles: {
    title: "Для кого",
    subtitle: "Одна команда, каждый в своей роли",
    items: [
      {
        name: "Администратор",
        text: "Все модули, управление пользователями и ролями, аудит и системные настройки.",
      },
      { name: "Комендант", text: "Здания, инвентарь, договоры, обращения и HR." },
      {
        name: "Бухгалтер",
        text: "Договоры, задолженности, финансовые операции, транзакции и отчёты.",
      },
      {
        name: "Владелец квартиры",
        text: "Своя задолженность, тарифы, операции, отчёт, обращения и профиль.",
      },
    ],
  },
  stats: {
    aria: "Система в цифрах",
    items: [
      { value: "8", label: "интегрированных модулей" },
      { value: "5", label: "ролей пользователей" },
      { value: "1", label: "единая база данных" },
      { value: "100%", label: "история операций" },
    ],
  },
  compare: {
    title: "Раньше и сейчас",
    subtitle: "Разница между разрозненными записями и единой системой",
    before: "Раньше",
    after: "С системой",
    beforeItems: [
      "Таблицы Excel и бумажные записи",
      "Задолженности и платежи в разных файлах",
      "Кто что изменил — неизвестно",
      "Житель звонит в управление за информацией",
      "Отчёт готовится вручную и с задержкой",
    ],
    afterItems: [
      "Единая система, общая база данных",
      "Счета, задолженности и платежи в одном месте",
      "У каждой операции есть запись в аудите",
      "Житель сам видит свою задолженность и историю",
      "Отчёты готовы в реальном времени",
    ],
  },
  residents: {
    badge: "ДЛЯ ЖИТЕЛЕЙ",
    title1: "Если вы владелец квартиры,",
    title2: "всё в ваших руках.",
    lead: "Войдите в личный кабинет, проверьте задолженность и отправьте обращение в управление.",
    login: "Войти в личный кабинет",
    items: [
      {
        key: "debt",
        icon: "₼",
        title: "Смотрите задолженность",
        text: "Текущая задолженность, счета и история платежей — в личном кабинете.",
      },
      {
        key: "reports",
        icon: "▩",
        title: "Отчёт и тарифы",
        text: "Проверяйте тарифы и личный отчёт в любое удобное время.",
      },
      {
        key: "appeal",
        icon: "✳",
        title: "Отправьте обращение",
        text: "Зафиксируйте проблему и следите за статусом — звонить в управление не нужно.",
      },
      {
        key: "profile",
        icon: "☺",
        title: "Профиль",
        text: "Контактные данные и список квартир и гаражей — в одном месте.",
      },
    ],
  },
  security: {
    title: "Надёжно и прослеживаемо",
    subtitle: "Финансовые и личные данные доступны только тем, у кого есть полномочия",
    items: [
      {
        key: "roles",
        icon: "◐",
        title: "Ролевой доступ",
        text: "Каждый пользователь видит только разделы в рамках своих полномочий.",
      },
      {
        key: "auth",
        icon: "✓",
        title: "Централизованная аутентификация",
        text: "Вход выполняется через Keycloak, отдельный пароль не хранится.",
      },
      {
        key: "audit",
        icon: "≡",
        title: "Журнал аудита",
        text: "Кто, когда и что изменил — администратор видит всё.",
      },
      {
        key: "finance",
        icon: "⇄",
        title: "Прослеживаемые финансы",
        text: "Каждый доход и расход хранится в книге операций вместе с документами.",
      },
    ],
  },
  about: {
    badge: "О НАС",
    title1: "Для ясности",
    title2: "в управлении районом.",
    text: [
      "Эта система создана, чтобы упростить повседневную работу жилищно-строительного кооператива: здания, квартиры, коммунальные счета, финансы, склад и персонал управляются в одном месте, а не в разрозненных таблицах.",
      "Наша цель — сделать управление прозрачным: руководитель видит полную картину, бухгалтер — точные цифры, а житель — свою задолженность и ход обращения.",
    ],
    values: ["Прозрачность", "Точность", "Простота", "Подотчётность"],
  },
  news: {
    title: "Последние новости",
    subtitle: "Объявления и обновления кооператива",
    action: "Все",
    badge: "НОВОСТИ",
    empty: "Новости пока не опубликованы. Новые объявления появятся здесь.",
    readMore: "Читать далее",
    readTime: "Примерное время чтения: 2 мин",
  },
  faq: {
    title: "Часто задаваемые вопросы",
    subtitle: "Самые частые вопросы",
    items: [
      {
        q: "Как получить доступ к системе?",
        a: "Учётные записи создаются управлением кооператива. Если у вас нет аккаунта, обратитесь в управление; после создания войдите кнопкой «Войти».",
      },
      {
        q: "Что видит владелец квартиры?",
        a: "Свою задолженность, тарифы, операции, отчёт, обращения и профиль. Данные других жителей вам недоступны.",
      },
      {
        q: "Как рассчитывается задолженность?",
        a: "На основании договора и тарифов ежемесячные счета формируются автоматически. Учитываются частичные и авансовые платежи, остаток показывается по каждому счёту.",
      },
      {
        q: "Мои данные в безопасности?",
        a: "Доступ ограничен по ролям, аутентификация централизована, а все изменения сохраняются в журнале аудита.",
      },
      {
        q: "Как узнать статус моего обращения?",
        a: "В разделе «Обращения» показан статус каждого обращения. Там же можно отправить новое.",
      },
      {
        q: "Можно ли скачать отчёты?",
        a: "Да, график платежей и общий отчёт находятся в разделе «Отчёты» панели. Расчётные листы можно выгрузить в формате PDF.",
      },
      {
        q: "Можно ли пользоваться с телефона?",
        a: "Да, система адаптирована под телефоны и планшеты; на маленьком экране таблицы переходят в карточный вид.",
      },
    ],
  },
  contact: {
    title: "Свяжитесь с нами",
    subtitle: "Если у вас есть вопрос или запрос на доступ — напишите или позвоните",
    email: "Эл. почта",
    phone: "Телефон",
    address: "Адрес",
    hours: "Часы работы",
    write: "Отправить письмо",
    call: "Позвонить",
    placeholder: "Будет добавлено",
  },
  closing: {
    title: "Прозрачность в управлении",
    text: "Руководитель видит полную картину, бухгалтер — точные цифры, а житель — свою задолженность и ход обращения.",
    login: "Войти",
    contact: "Свяжитесь с нами",
  },
  video: {
    featureEyebrow: "Видеопрезентация",
    featureTitle: "Посмотрите систему за 24 минуты.",
    featureText:
      "Здания, финансы, склад, HR и обращения жителей — все модули в одной презентации. Видео каждого модуля — внутри соответствующей инструкции.",
    featureCta: "Смотреть видео",
    promoEyebrow: "Краткая презентация",
    promoTitle: "Откройте систему за 2 минуты.",
    promoText: "Здания, финансы, склад, HR и обращения жителей в одном видео.",
    promoFacts: ["8 модулей", "5 ролей", "1 база"],
    promoAria: "Смотреть краткую презентацию",
  },
  android: {
    badge: "ANDROID-ПРИЛОЖЕНИЕ",
    title1: "Управление",
    title2: "в кармане.",
    text: "Задолженность, платежи и обращения в телефоне — без браузера. Приложение само находит новую версию и обновляется одним касанием.",
    download: "Скачать APK",
    points: ["Задолженность и платежи", "Отправка обращений", "Уведомления", "Самообновление"],
    imageAlt: "Мобильное приложение MTK — главный экран",
  },
  footer: {
    note: "Здания, квартиры, счета, финансы, склад и персонал — в одной общей базе данных.",
    appTitle: "Android-приложение",
    appSub: "Скачать APK",
    product: "Продукт",
    company: "Компания",
    contact: "Контакты",
    system: "О системе",
    video: "Видеопрезентация",
    guides: "Инструкция",
    news: "Новости",
    faq: "FAQ",
    about: "О нас",
    contactLink: "Контакты",
    privacy: "Конфиденциальность",
    rights: "Все права защищены.",
    madeBy: "Разработчик",
    madeByAria: "Разработчик: Али Гасанов — профиль LinkedIn",
    androidLabel: "Android-приложение",
  },
  pages: {
    sistem: {
      metaTitle: "О системе",
      metaDescription:
        "8 модулей в одной системе: здания и квартиры, договоры, задолженности, операции, отчёты, склад, HR и обращения жителей.",
      eyebrow: "О СИСТЕМЕ",
      title1: "Как устроена система ",
      title2: "и что она даёт.",
      lead: "Модули, бизнес-процессы, роли и безопасность — на одной странице.",
      crumb: "О системе",
    },
    telimat: {
      metaTitle: "Инструкция по использованию",
      metaDescription:
        "Пошаговая инструкция по 12 модулям: регистрация зданий и квартир, расчёт задолженности, платежи, отчёты, HR и роли пользователей.",
      eyebrow: "ИНСТРУКЦИЯ",
      title1: "Инструкция по ",
      title2: "работе с системой.",
      lead: "Пошаговое объяснение для каждого раздела. Выберите раздел или посмотрите инструкции для своей роли.",
      crumb: "Инструкция",
      rolesLabel: "Кто использует:",
      sectionsAria: "Разделы",
      guidesLabel: "Инструкции",
      videoBadge: "ВИДЕОИНСТРУКЦИЯ",
      videoTitleSuffix: "видеоинструкция",
      tipsTitle: "Советы",
      relatedTitle: "Связанные инструкции",
      panelLogin: "Войти в панель",
    },
    xeberler: {
      metaTitle: "Новости и объявления",
      metaDescription:
        "Последние новости, объявления и официальные документы кооператива — расчёты задолженности, график работы и другие обновления.",
      eyebrow: "НОВОСТИ",
      title1: "Новости и ",
      title2: "объявления.",
      lead: "Последние новости и объявления кооператива.",
      crumb: "Новости",
      empty: "Пока нет опубликованных новостей.",
      backAll: "Все новости",
      author: "Автор",
      imagesAria: "Изображения новости",
      imageAlt: "{title} — изображение {n}",
      filesAria: "Дополнительные файлы",
      filesTitle: "Дополнительные файлы",
      filesLead: "Документы и материалы по новости",
      download: "Скачать ↓",
      footerMeta: "Новости и объявления",
      otherNews: "Смотреть другие новости",
      articleFallback: "Официальная новость кооператива.",
      notFoundTitle: "Новость не найдена",
    },
    haqqimizda: {
      metaTitle: "О нас",
      metaDescription:
        "Миссия, ценности и подход к управлению: прозрачность, точность, простота и подотчётность — в одной общей базе данных.",
      eyebrow: "О НАС",
      title1: "Кто мы и ",
      title2: "что делаем.",
      lead: "Система управления, созданная для прозрачной и прослеживаемой работы кооператива.",
      crumb: "О нас",
    },
    faq: {
      metaTitle: "Часто задаваемые вопросы",
      metaDescription:
        "Частые вопросы и краткие ответы о доступе, расчёте задолженности, обращениях, отчётах и мобильном использовании.",
      eyebrow: "FAQ",
      title1: "Часто задаваемые ",
      title2: "вопросы.",
      lead: "Краткие ответы о доступе, расчёте задолженности, обращениях и отчётах.",
      crumb: "FAQ",
    },
    elaqe: {
      metaTitle: "Контакты",
      metaDescription:
        "Связь с управлением кооператива: электронная почта, адрес и часы работы. Напишите или позвоните по вопросам и запросам на доступ.",
      eyebrow: "СВЯЗЬ",
      title1: "Свяжитесь ",
      title2: "с нами.",
      lead: "Если у вас есть вопрос, запрос на доступ или предложение — напишите или позвоните.",
      crumb: "Контакты",
      reasonsTitle: "Частые причины обращения",
      reasonAccount: "Получение учётной записи — напишите в управление кооператива.",
      reasonUsageLead: "Вопрос по работе с системой — сначала посмотрите ",
      reasonUsageGuides: "инструкцию",
      reasonUsageAnd: " и ",
      reasonUsageFaq: "FAQ",
      reasonUsageTail: ".",
      reasonDebt:
        "Вопросы по задолженности и платежам — информация есть в разделах «Задолженности» и «Операции» панели.",
    },
    mexfilik: {
      metaTitle: "Конфиденциальность и условия использования",
      metaDescription:
        "Сбор, хранение и использование персональных данных, права пользователей и условия использования системы.",
      eyebrow: "КОНФИДЕНЦИАЛЬНОСТЬ",
      title1: "Конфиденциальность и ",
      title2: "условия использования.",
      lead: "",
      crumb: "Конфиденциальность",
      sections: [
        {
          heading: "Какие данные собираются",
          text: "В системе хранятся данные, необходимые для работы кооператива: владельцы, квартиры, договоры, платежи, данные сотрудников и обращения.",
        },
        {
          heading: "Доступ и полномочия",
          text: "Вход выполняется через централизованную аутентификацию. Каждый пользователь видит только разделы, разрешённые его ролью.",
        },
        {
          heading: "Аудит",
          text: "Изменения в системе сохраняются в журнале аудита: кто, когда и что изменил.",
        },
        {
          heading: "Правила использования",
          list: [
            "Не передавайте свои учётные данные третьим лицам.",
            "Используйте данные системы только в рамках своих должностных обязанностей.",
            "При обнаружении ошибки или подозрительной активности сообщите управлению кооператива.",
          ],
        },
      ],
      disclaimer:
        "Этот текст носит общий характер и должен быть утверждён после юридической проверки.",
    },
    taqdimat: {
      metaTitle: "Видеопрезентация",
      metaDescription:
        "24-минутная презентация системы управления MTK: здания, финансы, склад, HR, обращения, роли и аудит.",
      eyebrow: "ВИДЕОПРЕЗЕНТАЦИЯ",
      title1: "Откройте систему ",
      title2: "за 24 минуты",
      lead: "Здания, финансы, склад, HR и обращения жителей — все возможности MTK в одной презентации. У каждого модуля есть отдельное видео внутри соответствующей инструкции.",
      crumb: "Видеопрезентация",
      crumbSystem: "Система",
      badge: "24-минутный тур",
      summaryTitle: "Весь MTK в одном видео",
      summaryText:
        "Видео показывает общую картину системы: здания и квартиры, склад, финансовые операции, зарплата и HR, транзакции, отчёты, обращения жителей, роли и аудит.",
      note: "Видео опубликовано 26.10.2026. По мере обновления интерфейса письменные инструкции остаются более актуальным источником.",
      pointsAria: "Темы видео",
      points: [
        "Здания и квартиры",
        "Инвентарь и склад",
        "Финансы и договоры",
        "HR и зарплата",
        "Обращения",
        "Роли и аудит",
      ],
      guidesTitle: "Письменные инструкции",
      guidesLead: "Видео каждого модуля находится на странице соответствующей инструкции.",
      allGuides: "Все инструкции →",
      guideLink: "Смотреть инструкцию →",
      ctaTitle: "Хотите увидеть систему вблизи?",
      ctaText: "Войдите в панель или начните с письменных инструкций.",
      ctaLogin: "Войти в панель",
      ctaGuides: "Письменные инструкции",
    },
  },
};

const siteContent: Record<Locale, SiteContent> = { az, ru };

export function getContent(locale: string): SiteContent {
  return siteContent[locale === "ru" ? "ru" : "az"];
}
