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

/** Sitemap üçün dildən asılı olmayan slug siyahısı. */
export const guideSlugs = az.map((guide) => guide.slug);

export function getGuides(locale: string): Guide[] {
  return locale === "ru" ? ru : az;
}

export function getGuide(slug: string, locale: string) {
  return getGuides(locale).find((guide) => guide.slug === slug);
}
