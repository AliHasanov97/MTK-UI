import { ROLES, type Role } from "./lib/auth/roleConstants";

export type GuideSection = { title: string; steps: string[] };

export type Guide = {
  slug: string;
  icon: string;
  title: string;
  summary: string;
  /** Panel-dəki yol (təlimatdan "Panelə keç" üçün). */
  panelHref: string;
  roles: Role[];
  sections: GuideSection[];
  tips: string[];
  related: string[];
};

const STAFF = [ROLES.ADMIN, ROLES.BUILDING_MANAGER];

const az: Guide[] = [
  {
    slug: "buildings",
    icon: "⌂",
    title: "Binalar, mənzillər və sahiblər",
    summary: "Məhəllənin fondunu qeydiyyata alın: binalar, mənzillər, qarajlar və onların sahibləri.",
    panelHref: "/panel/buildings/list",
    roles: STAFF,
    sections: [
      {
        title: "Yeni bina əlavə etmək",
        steps: [
          "Panelin yan menyusundan “Binalar” bölməsini açın, “Binalar” tabında olun.",
          "“+ Yeni bina” düyməsini basın.",
          "Bina məlumatlarını doldurub yaradın.",
          "Yaranmış binanı siyahıdan seçib mənzillərini “Mənzillər” tabından idarə edin. Binanın “Sxem” görünüşü də mövcuddur.",
        ],
      },
      {
        title: "Sahib əlavə etmək",
        steps: [
          "“Sahiblər” tabına keçin.",
          "“+ Yeni sahib” düyməsini basın və məlumatları doldurun.",
          "Sahibin səhifəsindən onun mənzillərini, qarajlarını və borcunu izləyin.",
        ],
      },
      {
        title: "Qaraj əlavə etmək",
        steps: ["“Qarajlar” tabına keçin.", "“+ Yeni qaraj” düyməsini basın.", "Qarajı sahibə bağlayın."],
      },
    ],
    tips: [
      "Əvvəlcə bina, sonra mənzil, sonra sahib əlavə edin — hesablar bu ardıcıllıqla qurulur.",
      "Sahiblik tarixçəsi saxlanılır: mənzil əl dəyişəndə köhnə qeyd silinmir.",
    ],
    related: ["contracts", "debts"],
  },
  {
    slug: "inventory",
    icon: "▦",
    title: "İnventar və anbar",
    summary: "Material və avadanlıqların uçotu: anbar, materiallar, daxilolmalar və çıxarışlar.",
    panelHref: "/panel/inventory/warehouse",
    roles: STAFF,
    sections: [
      {
        title: "Material əlavə etmək",
        steps: [
          "“İnventar” bölməsində “Materiallar” tabını açın.",
          "“+ Yeni material” düyməsini basın.",
          "Ad və ölçü vahidini daxil edib yaradın.",
        ],
      },
      {
        title: "Anbardan çıxarış",
        steps: [
          "“Çıxarışlar” tabını açın.",
          "“+ Yeni çıxarış” düyməsini basın.",
          "Material və miqdarı seçib təsdiq edin.",
        ],
      },
      {
        title: "Daxilolma",
        steps: [
          "“Daxilolmalar” tabında alınmış materialların qəbulunu izləyin.",
          "Daxilolmalar maliyyə bölməsindəki “Salınmalar” ilə əlaqəlidir.",
        ],
      },
    ],
    tips: ["Anbar qalığı daxilolma və çıxarışlardan avtomatik hesablanır."],
    related: ["finance"],
  },
  {
    slug: "contracts",
    icon: "₼",
    title: "Müqavilələr, müştərilər və tədarükçülər",
    summary: "Xidmət müqavilələrini və tərəfdaşları idarə edin.",
    panelHref: "/panel/contracts",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT],
    sections: [
      {
        title: "Müqavilə yaratmaq",
        steps: [
          "“Əməliyyatlar” bölməsində “Müqavilələr” tabını açın.",
          "“+ Yeni müqavilə” düyməsini basın.",
          "Müştərini seçin, xidmətləri və dövrü daxil edin.",
          "Müqavilənin səhifəsində imzalanmış sənədləri əlavə edin.",
        ],
      },
      {
        title: "Müştəri və tədarükçü",
        steps: [
          "“Müştərilər” tabında “+ Yeni müştəri” ilə müştəri əlavə edin.",
          "“Tədarükçülər” tabında “+ Yeni tədarükçü” ilə tədarükçü əlavə edin.",
          "Hər birinin səhifəsində müqavilə və hesab tarixçəsi görünür.",
        ],
      },
    ],
    tips: ["Mənzil sahibləri öz müqavilələrini və tədarükçüləri “Müqavilələr” bölməsində görə bilərlər."],
    related: ["debts", "finance"],
  },
  {
    slug: "debts",
    icon: "◎",
    title: "Hesablar və borclar",
    summary: "Aylıq hesabların yaranması, borcun izlənməsi və ödənişlərin bölüşdürülməsi.",
    panelHref: "/panel/debts",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT],
    sections: [
      {
        title: "Aylıq hesabları yaratmaq",
        steps: [
          "“Borclar” tabını açın.",
          "Hesablaşma dövrünü seçin.",
          "“Hesabla” düyməsini basın — hesablar tariflər əsasında yaranır.",
          "Nəticəni siyahıda yoxlayın.",
        ],
      },
      {
        title: "Borca baxmaq",
        steps: [
          "Hər hesab ayrıca kartda göstərilir: məbləğ, ödənilən hissə, qalıq.",
          "Sahibə görə filtrləyin və ya axtarın.",
        ],
      },
    ],
    tips: ["Qismən və avans ödənişlər nəzərə alınır; qalıq borc hər hesab üzrə ayrıca göstərilir."],
    related: ["finance", "transactions"],
  },
  {
    slug: "finance",
    icon: "₼",
    title: "Maliyyə əməliyyatları",
    summary: "Ödənişlər, xərclər, əlavə gəlirlər, salınmalar, əmək haqqı və tariflər.",
    panelHref: "/panel/finance",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT],
    sections: [
      {
        title: "Ödəniş qeydə almaq",
        steps: [
          "“Maliyyə əməliyyatları” səhifəsində “Ödənişlər” bölməsini açın.",
          "Sahibi və hesabı seçin, məbləği daxil edin.",
          "Yadda saxlayın — ödəniş tranzaksiya kitabına düşür.",
        ],
      },
      {
        title: "Xərc və əlavə gəlir",
        steps: [
          "“Xərclər” bölməsində xərci qeyd edin, lazım olsa qəbz əlavə edin.",
          "“Əlavə gəlirlər” bölməsində digər gəlirləri qeyd edin.",
        ],
      },
      {
        title: "Alınan mal və xidmətlər (salınmalar)",
        steps: [
          "“Salınmalar” bölməsində “+ Yeni salınma” düyməsini basın.",
          "Tədarükçünü və qaimə sətirlərini daxil edin.",
        ],
      },
      {
        title: "Tariflər",
        steps: [
          "“+ Yeni tarif” ilə xidmət tarifini yaradın.",
          "Tarif dəyişəndə növbəti hesablama yeni tarifə əsasən aparılır.",
        ],
      },
      {
        title: "Əmək haqqı və məzuniyyət",
        steps: [
          "“Əmək haqqı” bölməsində işçilər üzrə maaş ödənişlərini idarə edin.",
          "“Məzuniyyət ödənişləri” bölməsində məzuniyyət pulunu izləyin.",
        ],
      },
    ],
    tips: ["Hər əməliyyat izlənə bilən qeyd kimi saxlanılır; səhv varsa, silmək əvəzinə düzəliş əməliyyatı edin."],
    related: ["transactions", "reports", "hr"],
  },
  {
    slug: "transactions",
    icon: "⇄",
    title: "Tranzaksiyalar",
    summary: "Bütün gəlir və xərclərin ümumi mühasibat kitabı.",
    panelHref: "/panel/transactions",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER],
    sections: [
      {
        title: "Tranzaksiyalara baxmaq",
        steps: [
          "Yan menyudan “Tranzaksiyalar” bölməsini açın.",
          "Tarix, növ və ya məbləğə görə sütun filtrlərindən istifadə edin.",
          "Sətrə basıb əlavə edilmiş sənəd və qəbzlərə baxın.",
        ],
      },
    ],
    tips: ["Mənzil sahibi yalnız özünə aid tranzaksiyaları görür."],
    related: ["finance", "reports"],
  },
  {
    slug: "reports",
    icon: "▩",
    title: "Hesabatlar",
    summary: "Ödəniş qrafiki və ümumi maliyyə hesabatı.",
    panelHref: "/panel/reports",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER],
    sections: [
      {
        title: "Ödəniş qrafiki",
        steps: [
          "“Hesabatlar” bölməsində “Ödəniş qrafiki” tabını açın.",
          "İli seçin; hər mənzil üçün aylar üzrə ödəniş vəziyyəti rənglə göstərilir.",
          "Xanaya basıb ətraflı məlumata baxın.",
        ],
      },
      {
        title: "Ümumi hesabat",
        steps: [
          "“Ümumi hesabat” tabını açın.",
          "Dövr seçin, gəlir-xərc və balansa baxın.",
          "Lazım olsa Excel-ə ixrac edin.",
        ],
      },
    ],
    tips: ["Mənzil sahibi öz hesabatını görür."],
    related: ["transactions", "debts"],
  },
  {
    slug: "appeals",
    icon: "✳",
    title: "Müraciətlər",
    summary: "Sakin müraciətlərinin qeydiyyatı və izlənməsi.",
    panelHref: "/panel/appeals",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.OWNER],
    sections: [
      {
        title: "Sakin üçün: müraciət göndərmək",
        steps: [
          "Yan menyudan “Müraciətlər” bölməsini açın.",
          "Yeni müraciət yaradın, mövzu və təsvirini yazın.",
          "Statusunu həmin səhifədən izləyin.",
        ],
      },
      {
        title: "İdarə üçün: müraciətə baxmaq",
        steps: [
          "Müraciətlər siyahısını açın.",
          "Müraciəti seçib statusunu yeniləyin.",
          "Məsul şəxsi təyin edin.",
        ],
      },
    ],
    tips: ["Problemi dəqiq təsvir edin: bina, mənzil və nə baş verdiyi."],
    related: ["buildings"],
  },
  {
    slug: "hr",
    icon: "◈",
    title: "HR: işçilər, ərizələr, əmrlər, tabel",
    summary: "İşçi heyətinin idarəsi, kadr sənədləri və iş vaxtı uçotu.",
    panelHref: "/panel/hr/employees",
    roles: STAFF,
    sections: [
      {
        title: "İşçi əlavə etmək",
        steps: [
          "“HR” bölməsində “İşçilər” tabını açın.",
          "“+ Yeni işçi” düyməsini basın.",
          "Şəxsi, əmək və maaş məlumatlarını doldurun.",
          "İşçinin səhifəsində sənədlər və ödənişlər tabları var.",
        ],
      },
      {
        title: "Ərizə və əmr",
        steps: [
          "“Ərizələr” tabında “+ Yeni ərizə” ilə ərizə yaradın.",
          "“Əmrlər” tabında “+ Yeni əmr” ilə əmr hazırlayın.",
          "Hazır sənədi açıb baxın və imzalanmış variantı əlavə edin.",
        ],
      },
      {
        title: "Tabel və təqvim",
        steps: [
          "“Tabel” tabında işçilərin davamiyyətini qeyd edin.",
          "“Təqvim” tabında istehsalat təqvimini yoxlayın.",
          "“Lüğətlər” tabı kadr sənədlərində istifadə olunan siyahıları saxlayır.",
        ],
      },
    ],
    tips: ["Əmək haqqı və məzuniyyət ödənişləri “Maliyyə əməliyyatları” bölməsindədir."],
    related: ["finance"],
  },
  {
    slug: "users",
    icon: "◐",
    title: "İstifadəçilər, rollar və qruplar",
    summary: "Kimin sistemdə nəyi görə biləcəyini idarə edin.",
    panelHref: "/panel/users",
    roles: [ROLES.ADMIN],
    sections: [
      {
        title: "İstifadəçi yaratmaq",
        steps: [
          "“İdentifikasiya” bölməsində “İstifadəçilər” tabını açın.",
          "“+ Yeni istifadəçi” düyməsini basın.",
          "Məlumatları doldurub uyğun rol təyin edin.",
        ],
      },
      {
        title: "Rol və qrup",
        steps: [
          "“Rollar” tabında “+ Yeni rol”, “Qruplar” tabında “+ Yeni qrup” yaradın.",
          "İstifadəçiləri rola və ya qrupa əlavə edin.",
        ],
      },
    ],
    tips: ["Hər kəsə yalnız işi üçün lazım olan rolu verin."],
    related: ["administration"],
  },
  {
    slug: "administration",
    icon: "⚙",
    title: "Sistem idarəetməsi və audit",
    summary: "Şirkət profili və dəyişikliklərin audit qeydləri.",
    panelHref: "/panel/administration",
    roles: [ROLES.ADMIN],
    sections: [
      {
        title: "Şirkət profili",
        steps: [
          "“İdarəetmə” bölməsində “Sistem idarəetməsi” tabını açın.",
          "Şirkət adı, direktor və ünvanı daxil edib yadda saxlayın.",
          "Şirkət adı saytın bütün yerlərində görünür.",
        ],
      },
      {
        title: "Audit qeydləri",
        steps: [
          "“Audit qeydləri” tabını açın.",
          "Kim, nə vaxt, nəyi dəyişdi — filtrlərlə axtarın.",
        ],
      },
    ],
    tips: ["Audit qeydləri dəyişdirilə bilməz."],
    related: ["users"],
  },
  {
    slug: "profile",
    icon: "☺",
    title: "Mənim profilim (sakinlər üçün)",
    summary: "Mənzil sahibi üçün şəxsi bölmə: borc, tariflər, hesabat və müraciətlər.",
    panelHref: "/panel/profile",
    roles: [ROLES.OWNER],
    sections: [
      {
        title: "İlk giriş",
        steps: [
          "Saytda “Daxil ol” düyməsini basın və hesabınızla daxil olun.",
          "“Ümumi baxış” səhifəsində cari vəziyyətinizə baxın.",
          "“Mənim profilim” bölməsində məlumatlarınızı və mənzil/qaraj siyahınızı yoxlayın.",
        ],
      },
      {
        title: "Borc və ödənişlər",
        steps: [
          "Borcunuzu ümumi baxışda görürsünüz.",
          "“Tranzaksiyalar” bölməsində ödəniş tarixçənizə baxın.",
          "“Tariflər” bölməsində xidmət qiymətlərini yoxlayın.",
          "“Hesabatlar” bölməsində şəxsi hesabatınıza baxın.",
        ],
      },
      {
        title: "Müraciət",
        steps: ["“Müraciətlər” bölməsində yeni müraciət göndərin və statusunu izləyin."],
      },
    ],
    tips: ["Giriş hesabınız yoxdursa, kooperativin idarəsinə müraciət edin."],
    related: ["appeals", "debts"],
  },
];

const ru: Guide[] = [
  {
    slug: "buildings",
    icon: "⌂",
    title: "Здания, квартиры и владельцы",
    summary: "Зарегистрируйте жилой фонд: здания, квартиры, гаражи и их владельцев.",
    panelHref: "/panel/buildings/list",
    roles: STAFF,
    sections: [
      {
        title: "Добавление нового здания",
        steps: [
          "В боковом меню откройте раздел «Здания» и вкладку «Здания».",
          "Нажмите «+ Новое здание».",
          "Заполните данные здания и создайте его.",
          "Выберите созданное здание в списке и управляйте его квартирами во вкладке «Квартиры». Также доступен вид «Схема».",
        ],
      },
      {
        title: "Добавление владельца",
        steps: [
          "Перейдите на вкладку «Владельцы».",
          "Нажмите «+ Новый владелец» и заполните данные.",
          "На странице владельца отслеживайте его квартиры, гаражи и задолженность.",
        ],
      },
      {
        title: "Добавление гаража",
        steps: ["Перейдите на вкладку «Гаражи».", "Нажмите «+ Новый гараж».", "Привяжите гараж к владельцу."],
      },
    ],
    tips: [
      "Сначала добавьте здание, затем квартиру, затем владельца — счета строятся в этом порядке.",
      "История владения сохраняется: при смене владельца квартиры старая запись не удаляется.",
    ],
    related: ["contracts", "debts"],
  },
  {
    slug: "inventory",
    icon: "▦",
    title: "Инвентарь и склад",
    summary: "Учёт материалов и оборудования: склад, материалы, поступления и выдачи.",
    panelHref: "/panel/inventory/warehouse",
    roles: STAFF,
    sections: [
      {
        title: "Добавление материала",
        steps: [
          "В разделе «Инвентарь» откройте вкладку «Материалы».",
          "Нажмите «+ Новый материал».",
          "Введите название и единицу измерения, затем создайте.",
        ],
      },
      {
        title: "Выдача со склада",
        steps: [
          "Откройте вкладку «Выдачи».",
          "Нажмите «+ Новая выдача».",
          "Выберите материал и количество, подтвердите.",
        ],
      },
      {
        title: "Поступление",
        steps: [
          "На вкладке «Поступления» отслеживайте приём полученных материалов.",
          "Поступления связаны с «Накладными» в финансовом разделе.",
        ],
      },
    ],
    tips: ["Остаток на складе рассчитывается автоматически по поступлениям и выдачам."],
    related: ["finance"],
  },
  {
    slug: "contracts",
    icon: "₼",
    title: "Договоры, клиенты и поставщики",
    summary: "Управляйте договорами на обслуживание и партнёрами.",
    panelHref: "/panel/contracts",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT],
    sections: [
      {
        title: "Создание договора",
        steps: [
          "В разделе «Операции» откройте вкладку «Договоры».",
          "Нажмите «+ Новый договор».",
          "Выберите клиента, укажите услуги и период.",
          "На странице договора приложите подписанные документы.",
        ],
      },
      {
        title: "Клиент и поставщик",
        steps: [
          "Во вкладке «Клиенты» добавьте клиента кнопкой «+ Новый клиент».",
          "Во вкладке «Поставщики» добавьте поставщика кнопкой «+ Новый поставщик».",
          "На странице каждого из них видна история договоров и счетов.",
        ],
      },
    ],
    tips: ["Владельцы квартир могут видеть свои договоры и поставщиков в разделе «Договоры»."],
    related: ["debts", "finance"],
  },
  {
    slug: "debts",
    icon: "◎",
    title: "Счета и задолженности",
    summary: "Формирование ежемесячных счетов, отслеживание задолженности и распределение платежей.",
    panelHref: "/panel/debts",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT],
    sections: [
      {
        title: "Формирование ежемесячных счетов",
        steps: [
          "Откройте вкладку «Задолженности».",
          "Выберите расчётный период.",
          "Нажмите «Рассчитать» — счета формируются на основе тарифов.",
          "Проверьте результат в списке.",
        ],
      },
      {
        title: "Просмотр задолженности",
        steps: [
          "Каждый счёт показан отдельной карточкой: сумма, оплаченная часть, остаток.",
          "Фильтруйте или ищите по владельцу.",
        ],
      },
    ],
    tips: [
      "Учитываются частичные и авансовые платежи; остаток задолженности показывается отдельно по каждому счёту.",
    ],
    related: ["finance", "transactions"],
  },
  {
    slug: "finance",
    icon: "₼",
    title: "Финансовые операции",
    summary: "Платежи, расходы, дополнительные доходы, накладные, зарплата и тарифы.",
    panelHref: "/panel/finance",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT],
    sections: [
      {
        title: "Регистрация платежа",
        steps: [
          "На странице «Финансовые операции» откройте раздел «Платежи».",
          "Выберите владельца и счёт, введите сумму.",
          "Сохраните — платёж попадёт в книгу операций.",
        ],
      },
      {
        title: "Расходы и дополнительные доходы",
        steps: [
          "В разделе «Расходы» зафиксируйте расход и при необходимости приложите квитанцию.",
          "В разделе «Дополнительные доходы» зафиксируйте прочие поступления.",
        ],
      },
      {
        title: "Полученные товары и услуги (накладные)",
        steps: [
          "В разделе «Накладные» нажмите «+ Новая накладная».",
          "Укажите поставщика и строки накладной.",
        ],
      },
      {
        title: "Тарифы",
        steps: [
          "Создайте тариф услуги кнопкой «+ Новый тариф».",
          "При изменении тарифа следующий расчёт выполняется по новому тарифу.",
        ],
      },
      {
        title: "Зарплата и отпускные",
        steps: [
          "В разделе «Зарплата» управляйте выплатами по сотрудникам.",
          "В разделе «Отпускные выплаты» отслеживайте отпускные.",
        ],
      },
    ],
    tips: [
      "Каждая операция сохраняется как прослеживаемая запись; при ошибке делайте корректирующую операцию, а не удаление.",
    ],
    related: ["transactions", "reports", "hr"],
  },
  {
    slug: "transactions",
    icon: "⇄",
    title: "Транзакции",
    summary: "Общая бухгалтерская книга всех доходов и расходов.",
    panelHref: "/panel/transactions",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER],
    sections: [
      {
        title: "Просмотр транзакций",
        steps: [
          "В боковом меню откройте раздел «Транзакции».",
          "Используйте фильтры по дате, типу или сумме.",
          "Нажмите на строку, чтобы посмотреть приложенные документы и квитанции.",
        ],
      },
    ],
    tips: ["Владелец квартиры видит только свои транзакции."],
    related: ["finance", "reports"],
  },
  {
    slug: "reports",
    icon: "▩",
    title: "Отчёты",
    summary: "График платежей и общий финансовый отчёт.",
    panelHref: "/panel/reports",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER],
    sections: [
      {
        title: "График платежей",
        steps: [
          "В разделе «Отчёты» откройте вкладку «График платежей».",
          "Выберите год; статус оплаты по каждому месяцу показан цветом.",
          "Нажмите на ячейку, чтобы увидеть подробности.",
        ],
      },
      {
        title: "Общий отчёт",
        steps: [
          "Откройте вкладку «Общий отчёт».",
          "Выберите период, посмотрите доходы, расходы и баланс.",
          "При необходимости выгрузите в Excel.",
        ],
      },
    ],
    tips: ["Владелец квартиры видит свой отчёт."],
    related: ["transactions", "debts"],
  },
  {
    slug: "appeals",
    icon: "✳",
    title: "Обращения",
    summary: "Регистрация и отслеживание обращений жителей.",
    panelHref: "/panel/appeals",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.OWNER],
    sections: [
      {
        title: "Для жителя: отправка обращения",
        steps: [
          "В боковом меню откройте раздел «Обращения».",
          "Создайте новое обращение, укажите тему и описание.",
          "Отслеживайте статус на той же странице.",
        ],
      },
      {
        title: "Для управления: просмотр обращения",
        steps: [
          "Откройте список обращений.",
          "Выберите обращение и обновите статус.",
          "Назначьте ответственного.",
        ],
      },
    ],
    tips: ["Опишите проблему точно: здание, квартиру и что произошло."],
    related: ["buildings"],
  },
  {
    slug: "hr",
    icon: "◈",
    title: "HR: сотрудники, заявления, приказы, табель",
    summary: "Управление персоналом, кадровые документы и учёт рабочего времени.",
    panelHref: "/panel/hr/employees",
    roles: STAFF,
    sections: [
      {
        title: "Добавление сотрудника",
        steps: [
          "В разделе «HR» откройте вкладку «Сотрудники».",
          "Нажмите «+ Новый сотрудник».",
          "Заполните личные, трудовые и зарплатные данные.",
          "На странице сотрудника есть вкладки документов и выплат.",
        ],
      },
      {
        title: "Заявление и приказ",
        steps: [
          "Во вкладке «Заявления» создайте заявление кнопкой «+ Новое заявление».",
          "Во вкладке «Приказы» подготовьте приказ кнопкой «+ Новый приказ».",
          "Откройте готовый документ и приложите подписанный вариант.",
        ],
      },
      {
        title: "Табель и календарь",
        steps: [
          "Во вкладке «Табель» отмечайте посещаемость сотрудников.",
          "Во вкладке «Календарь» проверяйте производственный календарь.",
          "Вкладка «Справочники» хранит списки, используемые в кадровых документах.",
        ],
      },
    ],
    tips: ["Зарплата и отпускные выплаты находятся в разделе «Финансовые операции»."],
    related: ["finance"],
  },
  {
    slug: "users",
    icon: "◐",
    title: "Пользователи, роли и группы",
    summary: "Управляйте тем, кто что может видеть в системе.",
    panelHref: "/panel/users",
    roles: [ROLES.ADMIN],
    sections: [
      {
        title: "Создание пользователя",
        steps: [
          "В разделе «Идентификация» откройте вкладку «Пользователи».",
          "Нажмите «+ Новый пользователь».",
          "Заполните данные и назначьте соответствующую роль.",
        ],
      },
      {
        title: "Роль и группа",
        steps: [
          "Создайте «+ Новую роль» во вкладке «Роли» и «+ Новую группу» во вкладке «Группы».",
          "Добавьте пользователей в роль или группу.",
        ],
      },
    ],
    tips: ["Давайте каждому только ту роль, которая нужна для его работы."],
    related: ["administration"],
  },
  {
    slug: "administration",
    icon: "⚙",
    title: "Управление системой и аудит",
    summary: "Профиль компании и журнал изменений.",
    panelHref: "/panel/administration",
    roles: [ROLES.ADMIN],
    sections: [
      {
        title: "Профиль компании",
        steps: [
          "В разделе «Управление» откройте вкладку «Управление системой».",
          "Введите название компании, директора и адрес, сохраните.",
          "Название компании отображается во всех местах сайта.",
        ],
      },
      {
        title: "Журнал аудита",
        steps: [
          "Откройте вкладку «Журнал аудита».",
          "Ищите с помощью фильтров: кто, когда и что изменил.",
        ],
      },
    ],
    tips: ["Записи аудита нельзя изменить."],
    related: ["users"],
  },
  {
    slug: "profile",
    icon: "☺",
    title: "Мой профиль (для жителей)",
    summary: "Личный раздел владельца квартиры: задолженность, тарифы, отчёт и обращения.",
    panelHref: "/panel/profile",
    roles: [ROLES.OWNER],
    sections: [
      {
        title: "Первый вход",
        steps: [
          "Нажмите на сайте «Войти» и войдите в свой аккаунт.",
          "На странице «Обзор» посмотрите текущее состояние.",
          "В разделе «Мой профиль» проверьте свои данные и список квартир и гаражей.",
        ],
      },
      {
        title: "Задолженность и платежи",
        steps: [
          "Задолженность видна в общем обзоре.",
          "В разделе «Транзакции» посмотрите историю платежей.",
          "В разделе «Тарифы» проверьте цены на услуги.",
          "В разделе «Отчёты» посмотрите личный отчёт.",
        ],
      },
      {
        title: "Обращение",
        steps: ["В разделе «Обращения» отправьте новое обращение и следите за статусом."],
      },
    ],
    tips: ["Если у вас нет учётной записи, обратитесь в управление кооператива."],
    related: ["appeals", "debts"],
  },
];

const kk: Guide[] = [
  {
    slug: "buildings",
    icon: "⌂",
    title: "Ғимараттар, пәтерлер және иелері",
    summary: "Ауылдың қорын тіркеңіз: ғимараттар, пәтерлер, гараждар және олардың иелері.",
    panelHref: "/panel/buildings/list",
    roles: STAFF,
    sections: [
      {
        title: "Жаңа ғимарат қосу",
        steps: [
          "Панельдің бүйір мәзірінен «Ғимараттар» бөлімін ашып, «Ғимараттар» қойындысында болыңыз.",
          "«+ Жаңа ғимарат» түймесін басыңыз.",
          "Ғимарат деректерін толтырып, құрыңыз.",
          "Құрылған ғимаратты тізімнен таңдап, пәтерлерін «Пәтерлер» қойындысынан басқарыңыз. Ғимараттың «Схема» көрінісі де бар.",
        ],
      },
      {
        title: "Иесін қосу",
        steps: [
          "«Иелері» қойындысына өтіңіз.",
          "«+ Жаңа иесі» түймесін басып, деректерді толтырыңыз.",
          "Иесінің бетінен оның пәтерлерін, гараждарын және қарызын қадағалаңыз.",
        ],
      },
      {
        title: "Гараж қосу",
        steps: ["«Гараждар» қойындысына өтіңіз.", "«+ Жаңа гараж» түймесін басыңыз.", "Гаражты иесіне байлаңыз."],
      },
    ],
    tips: [
      "Алдымен ғимарат, содан кейін пәтер, одан кейін иесін қосыңыз — шоттар осы реттілікпен құрылады.",
      "Меншік тарихы сақталады: пәтер қол ауыстырғанда ескі жазба жойылмайды.",
    ],
    related: ["contracts", "debts"],
  },
  {
    slug: "inventory",
    icon: "▦",
    title: "Инвентарь және қойма",
    summary: "Материал мен жабдықты есепке алу: қойма, материалдар, кірістер және шығыстар.",
    panelHref: "/panel/inventory/warehouse",
    roles: STAFF,
    sections: [
      {
        title: "Материал қосу",
        steps: [
          "«Инвентарь» бөлімінде «Материалдар» қойындысын ашыңыз.",
          "«+ Жаңа материал» түймесін басыңыз.",
          "Атауы мен өлшем бірлігін енгізіп, құрыңыз.",
        ],
      },
      {
        title: "Қоймадан шығыс",
        steps: [
          "«Шығыстар» қойындысын ашыңыз.",
          "«+ Жаңа шығыс» түймесін басыңыз.",
          "Материал мен санын таңдап, растаңыз.",
        ],
      },
      {
        title: "Кіріс",
        steps: [
          "«Кірістер» қойындысында сатып алынған материалдардың қабылдануын қадағалаңыз.",
          "Кірістер қаржы бөліміндегі «Сатып алулармен» байланысты.",
        ],
      },
    ],
    tips: ["Қойма қалдығы кірістер мен шығыстардан автоматты түрде есептеледі."],
    related: ["finance"],
  },
  {
    slug: "contracts",
    icon: "₼",
    title: "Шарттар, клиенттер және жеткізушілер",
    summary: "Қызмет шарттарын және серіктестерді басқарыңыз.",
    panelHref: "/panel/contracts",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT],
    sections: [
      {
        title: "Шарт құру",
        steps: [
          "«Операциялар» бөлімінде «Шарттар» қойындысын ашыңыз.",
          "«+ Жаңа шарт» түймесін басыңыз.",
          "Клиентті таңдап, қызметтер мен кезеңді енгізіңіз.",
          "Шарттың бетінде қол қойылған құжаттарды қосыңыз.",
        ],
      },
      {
        title: "Клиент және жеткізуші",
        steps: [
          "«Клиенттер» қойындысында «+ Жаңа клиент» арқылы клиент қосыңыз.",
          "«Жеткізушілер» қойындысында «+ Жаңа жеткізуші» арқылы жеткізуші қосыңыз.",
          "Әрқайсысының бетінде шарт және шот тарихы көрінеді.",
        ],
      },
    ],
    tips: ["Пәтер иелері өз шарттарын және жеткізушілерді «Шарттар» бөлімінде көре алады."],
    related: ["debts", "finance"],
  },
  {
    slug: "debts",
    icon: "◎",
    title: "Шоттар және қарыздар",
    summary: "Айлық шоттардың қалыптасуы, қарызды қадағалау және төлемдерді бөлу.",
    panelHref: "/panel/debts",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT],
    sections: [
      {
        title: "Айлық шоттарды жасау",
        steps: [
          "«Қарыздар» қойындысын ашыңыз.",
          "Есеп айырысу кезеңін таңдаңыз.",
          "«Есептеу» түймесін басыңыз — шоттар тарифтер негізінде жасалады.",
          "Нәтижені тізімде тексеріңіз.",
        ],
      },
      {
        title: "Қарызды қарау",
        steps: [
          "Әр шот жеке картада көрсетіледі: сома, төленген бөлігі, қалдық.",
          "Иесі бойынша сүзіңіз немесе іздеңіз.",
        ],
      },
    ],
    tips: ["Ішінара және аванстық төлемдер ескеріледі; қалдық қарыз әр шот бойынша жеке көрсетіледі."],
    related: ["finance", "transactions"],
  },
  {
    slug: "finance",
    icon: "₼",
    title: "Қаржы операциялары",
    summary: "Төлемдер, шығыстар, қосымша кірістер, сатып алулар, жалақы және тарифтер.",
    panelHref: "/panel/finance",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT],
    sections: [
      {
        title: "Төлемді тіркеу",
        steps: [
          "«Қаржы операциялары» бетінде «Төлемдер» бөлімін ашыңыз.",
          "Иесі мен шотты таңдап, соманы енгізіңіз.",
          "Сақтаңыз — төлем транзакция кітабына түседі.",
        ],
      },
      {
        title: "Шығыс және қосымша кіріс",
        steps: [
          "«Шығыстар» бөлімінде шығысты тіркеңіз, қажет болса түбіртек қосыңыз.",
          "«Қосымша кірістер» бөлімінде басқа кірістерді тіркеңіз.",
        ],
      },
      {
        title: "Сатып алынған тауарлар мен қызметтер (сатып алулар)",
        steps: [
          "«Сатып алулар» бөлімінде «+ Жаңа сатып алу» түймесін басыңыз.",
          "Жеткізушіні және шот-фактура жолдарын енгізіңіз.",
        ],
      },
      {
        title: "Тарифтер",
        steps: [
          "«+ Жаңа тариф» арқылы қызмет тарифін жасаңыз.",
          "Тариф өзгергенде келесі есептеу жаңа тарифке негізделеді.",
        ],
      },
      {
        title: "Жалақы және демалыс",
        steps: [
          "«Жалақы» бөлімінде қызметкерлер бойынша жалақы төлемдерін басқарыңыз.",
          "«Демалыс төлемдері» бөлімінде демалыс ақысын қадағалаңыз.",
        ],
      },
    ],
    tips: ["Әр операция қадағаланатын жазба ретінде сақталады; қате болса, жоюдың орнына түзету операциясын жасаңыз."],
    related: ["transactions", "reports", "hr"],
  },
  {
    slug: "transactions",
    icon: "⇄",
    title: "Транзакциялар",
    summary: "Барлық кірістер мен шығыстардың жалпы бухгалтерлік кітабы.",
    panelHref: "/panel/transactions",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER],
    sections: [
      {
        title: "Транзакцияларды қарау",
        steps: [
          "Бүйір мәзірден «Транзакциялар» бөлімін ашыңыз.",
          "Күні, түрі немесе сомасы бойынша баған сүзгілерін қолданыңыз.",
          "Жолға басып, қосылған құжаттар мен түбіртектерді қараңыз.",
        ],
      },
    ],
    tips: ["Пәтер иесі тек өзіне қатысты транзакцияларды көреді."],
    related: ["finance", "reports"],
  },
  {
    slug: "reports",
    icon: "▩",
    title: "Есептер",
    summary: "Төлем кестесі және жалпы қаржылық есеп.",
    panelHref: "/panel/reports",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER],
    sections: [
      {
        title: "Төлем кестесі",
        steps: [
          "«Есептер» бөлімінде «Төлем кестесі» қойындысын ашыңыз.",
          "Жылды таңдаңыз; әр пәтер үшін айлар бойынша төлем жағдайы түспен көрсетіледі.",
          "Ұяшыққа басып, толық ақпаратты қараңыз.",
        ],
      },
      {
        title: "Жалпы есеп",
        steps: [
          "«Жалпы есеп» қойындысын ашыңыз.",
          "Кезеңді таңдап, кіріс-шығыс және балансты қараңыз.",
          "Қажет болса Excel-ге шығарыңыз.",
        ],
      },
    ],
    tips: ["Пәтер иесі өз есебін көреді."],
    related: ["transactions", "debts"],
  },
  {
    slug: "appeals",
    icon: "✳",
    title: "Өтініштер",
    summary: "Тұрғындар өтініштерін тіркеу және қадағалау.",
    panelHref: "/panel/appeals",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.OWNER],
    sections: [
      {
        title: "Тұрғын үшін: өтініш жіберу",
        steps: [
          "Бүйір мәзірден «Өтініштер» бөлімін ашыңыз.",
          "Жаңа өтініш құрып, тақырыбы мен сипаттамасын жазыңыз.",
          "Мәртебесін сол беттен қадағалаңыз.",
        ],
      },
      {
        title: "Әкімшілік үшін: өтінішті қарау",
        steps: [
          "Өтініштер тізімін ашыңыз.",
          "Өтінішті таңдап, мәртебесін жаңартыңыз.",
          "Жауапты тұлғаны тағайындаңыз.",
        ],
      },
    ],
    tips: ["Мәселені нақты сипаттаңыз: ғимарат, пәтер және не болғаны."],
    related: ["buildings"],
  },
  {
    slug: "hr",
    icon: "◈",
    title: "HR: қызметкерлер, өтінімдер, бұйрықтар, табель",
    summary: "Қызметкерлерді басқару, кадрлық құжаттар және жұмыс уақытын есепке алу.",
    panelHref: "/panel/hr/employees",
    roles: STAFF,
    sections: [
      {
        title: "Қызметкер қосу",
        steps: [
          "«HR» бөлімінде «Қызметкерлер» қойындысын ашыңыз.",
          "«+ Жаңа қызметкер» түймесін басыңыз.",
          "Жеке, еңбек және жалақы деректерін толтырыңыз.",
          "Қызметкердің бетінде құжаттар мен төлемдер қойындылары бар.",
        ],
      },
      {
        title: "Өтінім және бұйрық",
        steps: [
          "«Өтінімдер» қойындысында «+ Жаңа өтінім» арқылы өтінім құрыңыз.",
          "«Бұйрықтар» қойындысында «+ Жаңа бұйрық» арқылы бұйрық дайындаңыз.",
          "Дайын құжатты ашып қараңыз және қол қойылған нұсқасын қосыңыз.",
        ],
      },
      {
        title: "Табель және күнтізбе",
        steps: [
          "«Табель» қойындысында қызметкерлердің жұмысқа қатысуын тіркеңіз.",
          "«Күнтізбе» қойындысында өндірістік күнтізбені тексеріңіз.",
          "«Анықтамалықтар» қойындысы кадрлық құжаттарда қолданылатын тізімдерді сақтайды.",
        ],
      },
    ],
    tips: ["Жалақы және демалыс төлемдері «Қаржы операциялары» бөлімінде."],
    related: ["finance"],
  },
  {
    slug: "users",
    icon: "◐",
    title: "Пайдаланушылар, рөлдер және топтар",
    summary: "Кімнің жүйеде нені көре алатынын басқарыңыз.",
    panelHref: "/panel/users",
    roles: [ROLES.ADMIN],
    sections: [
      {
        title: "Пайдаланушы құру",
        steps: [
          "«Сәйкестендіру» бөлімінде «Пайдаланушылар» қойындысын ашыңыз.",
          "«+ Жаңа пайдаланушы» түймесін басыңыз.",
          "Деректерді толтырып, тиісті рөлді тағайындаңыз.",
        ],
      },
      {
        title: "Рөл және топ",
        steps: [
          "«Рөлдер» қойындысында «+ Жаңа рөл», «Топтар» қойындысында «+ Жаңа топ» құрыңыз.",
          "Пайдаланушыларды рөлге немесе топқа қосыңыз.",
        ],
      },
    ],
    tips: ["Әркімге тек жұмысына қажет рөлді беріңіз."],
    related: ["administration"],
  },
  {
    slug: "administration",
    icon: "⚙",
    title: "Жүйені басқару және аудит",
    summary: "Компания профилі және өзгерістердің аудит жазбалары.",
    panelHref: "/panel/administration",
    roles: [ROLES.ADMIN],
    sections: [
      {
        title: "Компания профилі",
        steps: [
          "«Басқару» бөлімінде «Жүйені басқару» қойындысын ашыңыз.",
          "Компания атауын, директорды және мекенжайды енгізіп, сақтаңыз.",
          "Компания атауы сайттың барлық жерінде көрінеді.",
        ],
      },
      {
        title: "Аудит жазбалары",
        steps: [
          "«Аудит жазбалары» қойындысын ашыңыз.",
          "Кім, қашан, нені өзгертті — сүзгілермен іздеңіз.",
        ],
      },
    ],
    tips: ["Аудит жазбаларын өзгерту мүмкін емес."],
    related: ["users"],
  },
  {
    slug: "profile",
    icon: "☺",
    title: "Менің профилім (тұрғындар үшін)",
    summary: "Пәтер иесі үшін жеке бөлім: қарыз, тарифтер, есеп және өтініштер.",
    panelHref: "/panel/profile",
    roles: [ROLES.OWNER],
    sections: [
      {
        title: "Алғашқы кіру",
        steps: [
          "Сайтта «Кіру» түймесін басып, аккаунтыңызбен кіріңіз.",
          "«Шолу» бетінде ағымдағы жағдайыңызды қараңыз.",
          "«Менің профилім» бөлімінде деректеріңізді және пәтер/гараж тізіміңізді тексеріңіз.",
        ],
      },
      {
        title: "Қарыз және төлемдер",
        steps: [
          "Қарызыңызды жалпы шолуда көресіз.",
          "«Транзакциялар» бөлімінде төлем тарихыңызды қараңыз.",
          "«Тарифтер» бөлімінде қызмет бағаларын тексеріңіз.",
          "«Есептер» бөлімінде жеке есебіңізді қараңыз.",
        ],
      },
      {
        title: "Өтініш",
        steps: ["«Өтініштер» бөлімінде жаңа өтініш жіберіп, мәртебесін қадағалаңыз."],
      },
    ],
    tips: ["Кіру аккаунтыңыз жоқ болса, кооператив әкімшілігіне жүгініңіз."],
    related: ["appeals", "debts"],
  },
];

const en: Guide[] = [
  {
    slug: "buildings",
    icon: "⌂",
    title: "Buildings, apartments, and owners",
    summary: "Register the housing stock: buildings, apartments, garages, and their owners.",
    panelHref: "/panel/buildings/list",
    roles: STAFF,
    sections: [
      {
        title: "Adding a new building",
        steps: [
          "Open the “Buildings” section in the panel sidebar and stay on the “Buildings” tab.",
          "Click “+ New building”.",
          "Fill in the building details and create it.",
          "Select the new building from the list and manage its apartments from the “Apartments” tab. The building also has a “Scheme” view.",
        ],
      },
      {
        title: "Adding an owner",
        steps: [
          "Go to the “Owners” tab.",
          "Click “+ New owner” and fill in the details.",
          "From the owner's page, track their apartments, garages, and debt.",
        ],
      },
      {
        title: "Adding a garage",
        steps: ["Go to the “Garages” tab.", "Click “+ New garage”.", "Link the garage to an owner."],
      },
    ],
    tips: [
      "Add the building first, then the apartment, then the owner — charges are built in that order.",
      "Ownership history is preserved: when an apartment changes hands, the old record is not deleted.",
    ],
    related: ["contracts", "debts"],
  },
  {
    slug: "inventory",
    icon: "▦",
    title: "Inventory and warehouse",
    summary: "Accounting for materials and equipment: warehouse, materials, receipts, and issues.",
    panelHref: "/panel/inventory/warehouse",
    roles: STAFF,
    sections: [
      {
        title: "Adding a material",
        steps: [
          "Open the “Materials” tab in the “Inventory” section.",
          "Click “+ New material”.",
          "Enter the name and unit of measure, then create it.",
        ],
      },
      {
        title: "Issuing from the warehouse",
        steps: [
          "Open the “Issues” tab.",
          "Click “+ New issue”.",
          "Select the material and quantity, then confirm.",
        ],
      },
      {
        title: "Receipts",
        steps: [
          "In the “Receipts” tab, track the acceptance of purchased materials.",
          "Receipts are linked to “Purchases” in the finance section.",
        ],
      },
    ],
    tips: ["Warehouse stock is calculated automatically from receipts and issues."],
    related: ["finance"],
  },
  {
    slug: "contracts",
    icon: "₼",
    title: "Contracts, customers, and vendors",
    summary: "Manage service contracts and partners.",
    panelHref: "/panel/contracts",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT],
    sections: [
      {
        title: "Creating a contract",
        steps: [
          "Open the “Contracts” tab in the “Operations” section.",
          "Click “+ New contract”.",
          "Select the customer and enter the services and period.",
          "Attach the signed documents on the contract page.",
        ],
      },
      {
        title: "Customers and vendors",
        steps: [
          "In the “Customers” tab, add a customer with “+ New customer”.",
          "In the “Vendors” tab, add a vendor with “+ New vendor”.",
          "Each page shows the contract and invoice history.",
        ],
      },
    ],
    tips: ["Apartment owners can see their own contracts and vendors in the “Contracts” section."],
    related: ["debts", "finance"],
  },
  {
    slug: "debts",
    icon: "◎",
    title: "Invoices and debts",
    summary: "Generating monthly charges, tracking debt, and allocating payments.",
    panelHref: "/panel/debts",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT],
    sections: [
      {
        title: "Generating monthly charges",
        steps: [
          "Open the “Debts” tab.",
          "Select the billing period.",
          "Click “Calculate” — charges are generated from the rates.",
          "Review the result in the list.",
        ],
      },
      {
        title: "Viewing debt",
        steps: [
          "Each charge is shown on its own card: amount, paid portion, and remaining balance.",
          "Filter or search by owner.",
        ],
      },
    ],
    tips: ["Partial and advance payments are taken into account; the outstanding amount is shown separately for each charge."],
    related: ["finance", "transactions"],
  },
  {
    slug: "finance",
    icon: "₼",
    title: "Financial operations",
    summary: "Payments, expenses, extra income, purchases, payroll, and rates.",
    panelHref: "/panel/finance",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT],
    sections: [
      {
        title: "Recording a payment",
        steps: [
          "Open the “Payments” section on the “Financial operations” page.",
          "Select the owner and the charge, then enter the amount.",
          "Save — the payment goes into the transaction ledger.",
        ],
      },
      {
        title: "Expenses and extra income",
        steps: [
          "Record expenses in the “Expenses” section and attach a receipt if needed.",
          "Record other income in the “Extra income” section.",
        ],
      },
      {
        title: "Purchased goods and services (purchases)",
        steps: [
          "In the “Purchases” section, click “+ New purchase”.",
          "Enter the vendor and the invoice lines.",
        ],
      },
      {
        title: "Rates",
        steps: [
          "Create a service rate with “+ New rate”.",
          "When a rate changes, the next calculation uses the new rate.",
        ],
      },
      {
        title: "Payroll and vacation",
        steps: [
          "Manage employee salary payments in the “Payroll” section.",
          "Track vacation pay in the “Vacation payments” section.",
        ],
      },
    ],
    tips: ["Every operation is stored as a traceable record; if something is wrong, create an adjusting entry instead of deleting it."],
    related: ["transactions", "reports", "hr"],
  },
  {
    slug: "transactions",
    icon: "⇄",
    title: "Transactions",
    summary: "The shared accounting ledger for all income and expenses.",
    panelHref: "/panel/transactions",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER],
    sections: [
      {
        title: "Viewing transactions",
        steps: [
          "Open the “Transactions” section from the sidebar.",
          "Use the column filters by date, type, or amount.",
          "Click a row to view the attached documents and receipts.",
        ],
      },
    ],
    tips: ["Apartment owners see only transactions that belong to them."],
    related: ["finance", "reports"],
  },
  {
    slug: "reports",
    icon: "▩",
    title: "Reports",
    summary: "Payment schedule and overall financial report.",
    panelHref: "/panel/reports",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER],
    sections: [
      {
        title: "Payment schedule",
        steps: [
          "Open the “Payment schedule” tab in the “Reports” section.",
          "Select the year; each apartment's monthly payment status is color-coded.",
          "Click a cell to see detailed information.",
        ],
      },
      {
        title: "Overview report",
        steps: [
          "Open the “Overview report” tab.",
          "Select a period and review income, expenses, and the balance.",
          "Export to Excel if needed.",
        ],
      },
    ],
    tips: ["Apartment owners see their own report."],
    related: ["transactions", "debts"],
  },
  {
    slug: "appeals",
    icon: "✳",
    title: "Appeals",
    summary: "Registering and tracking resident appeals.",
    panelHref: "/panel/appeals",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.OWNER],
    sections: [
      {
        title: "For residents: sending an appeal",
        steps: [
          "Open the “Appeals” section from the sidebar.",
          "Create a new appeal, enter the subject and description.",
          "Track its status on the same page.",
        ],
      },
      {
        title: "For the administration: reviewing an appeal",
        steps: [
          "Open the appeals list.",
          "Select an appeal and update its status.",
          "Assign a responsible person.",
        ],
      },
    ],
    tips: ["Describe the problem precisely: building, apartment, and what happened."],
    related: ["buildings"],
  },
  {
    slug: "hr",
    icon: "◈",
    title: "HR: employees, applications, orders, timesheet",
    summary: "Staff management, HR documents, and working-time tracking.",
    panelHref: "/panel/hr/employees",
    roles: STAFF,
    sections: [
      {
        title: "Adding an employee",
        steps: [
          "Open the “Employees” tab in the “HR” section.",
          "Click “+ New employee”.",
          "Fill in personal, employment, and salary details.",
          "The employee page has tabs for documents and payments.",
        ],
      },
      {
        title: "Applications and orders",
        steps: [
          "Create an application with “+ New application” in the “Applications” tab.",
          "Prepare an order with “+ New order” in the “Orders” tab.",
          "Open the generated document and attach the signed version.",
        ],
      },
      {
        title: "Timesheet and calendar",
        steps: [
          "Record employee attendance in the “Timesheet” tab.",
          "Check the production calendar in the “Calendar” tab.",
          "The “Dictionaries” tab stores the lists used in HR documents.",
        ],
      },
    ],
    tips: ["Payroll and vacation payments are in the “Financial operations” section."],
    related: ["finance"],
  },
  {
    slug: "users",
    icon: "◐",
    title: "Users, roles, and groups",
    summary: "Control who can see what in the system.",
    panelHref: "/panel/users",
    roles: [ROLES.ADMIN],
    sections: [
      {
        title: "Creating a user",
        steps: [
          "Open the “Users” tab in the “Identity” section.",
          "Click “+ New user”.",
          "Fill in the details and assign the appropriate role.",
        ],
      },
      {
        title: "Roles and groups",
        steps: [
          "Create roles with “+ New role” in the “Roles” tab and groups with “+ New group” in the “Groups” tab.",
          "Add users to a role or group.",
        ],
      },
    ],
    tips: ["Give everyone only the role their job requires."],
    related: ["administration"],
  },
  {
    slug: "administration",
    icon: "⚙",
    title: "System administration and audit",
    summary: "Company profile and audit records of changes.",
    panelHref: "/panel/administration",
    roles: [ROLES.ADMIN],
    sections: [
      {
        title: "Company profile",
        steps: [
          "Open the “System administration” tab in the “Administration” section.",
          "Enter the company name, director, and address, then save.",
          "The company name appears throughout the site.",
        ],
      },
      {
        title: "Audit records",
        steps: [
          "Open the “Audit records” tab.",
          "Search with filters for who changed what and when.",
        ],
      },
    ],
    tips: ["Audit records cannot be modified."],
    related: ["users"],
  },
  {
    slug: "profile",
    icon: "☺",
    title: "My profile (for residents)",
    summary: "A personal section for apartment owners: debt, rates, report, and appeals.",
    panelHref: "/panel/profile",
    roles: [ROLES.OWNER],
    sections: [
      {
        title: "First sign-in",
        steps: [
          "Click the “Sign in” button on the site and sign in with your account.",
          "Review your current status on the “Overview” page.",
          "Check your details and apartment/garage list in the “My profile” section.",
        ],
      },
      {
        title: "Debt and payments",
        steps: [
          "You can see your debt in the overview.",
          "View your payment history in the “Transactions” section.",
          "Check service prices in the “Rates” section.",
          "View your personal report in the “Reports” section.",
        ],
      },
      {
        title: "Appeals",
        steps: ["Send a new appeal in the “Appeals” section and track its status."],
      },
    ],
    tips: ["If you do not have a sign-in account, contact the cooperative administration."],
    related: ["appeals", "debts"],
  },
];

/** Sitemap üçün dildən asılı olmayan slug siyahısı. */
export const guideSlugs = az.map((guide) => guide.slug);

export function getGuides(locale: string): Guide[] {
  if (locale === "ru") return ru;
  if (locale === "kk") return kk;
  if (locale === "en") return en;
  return az;
}

export function getGuide(slug: string, locale: string) {
  return getGuides(locale).find((guide) => guide.slug === slug);
}
