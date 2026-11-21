# Kod təkrarı və strukturun genişləndirilməsi

Bu sənəd `mtk-ui` (Next.js panel) kod bazasının ölçülmüş vəziyyətini və **hər səhifəyə yeni kod yazmaq əvəzinə mövcud strukturu genişləndirmək** qaydasını təsvir edir.

Məqsəd: yeni funksionallıq əlavə edəndə əvvəlcə mövcud ortaq qatı (shared layer) axtarmaq, tapılmasa **orada** genişləndirmək — səhifə daxilində yeni surət yazmamaq.

> Sənəd yalnız analizdir; bu mərhələdə kod dəyişdirilməyib.

---

## 1. Hazırkı vəziyyət (ölçülmüş)

| Ölçü | Dəyər |
| --- | --- |
| `app/` altında TS/TSX sətirləri | ~40 100 |
| `app/panel/` altında sətirlər | ~29 000 (139 `.tsx` faylı) |
| Ən böyük fayllar | `panel/binalar/finance.tsx` (1103), `panel/hr/isciler/[id]/EmployeeDetailView.tsx` (1007), `panel/muqavileler/[id]/MuqavileDetailView.tsx` (979), `lib/api/payments.ts` (951), `panel/musteriler/MusterilerView.tsx` (959) |
| `errorMessage` təkrar tərifi | **44 fayl** |
| Pul formatı (`Intl.NumberFormat` + `₼`) təkrarı | **11 yer** (10 `panel/` faylı + `panel/inventar/shared.ts`) |
| Əl ilə yazılmış "Əvvəlki / Növbəti" bloku | **29 fayl** |
| `auth.status !== "authenticated"` yoxlaması | **186 dəfə**, 62 faylda (`useAuth()` 63 faylda) |
| `const PAGE_SIZE = …` | 20 fayl |
| Debounce axtarış (`setTimeout(() => setSearchTerm…)`) | 14 fayl |
| `type Envelope<T> = { data: T; message: string }` eyni tərifi | **13 dəfə** (`lib/api/*`) |
| `QueryComparisonType.Equals` filtr bloku | 29 istifadə |
| `lib/api/client.ts`-dən kənar xam `await fetch(` | 6 yer |

Yəni problem "çox kod yazmaq" deyil — **eyni 5-6 kod parçasının 10-40 dəfə surətinin çıxarılmasıdır**. Hər yeni səhifə bu surətlərin sayını artırır.

---

## 2. Konkret təkrar nümunələri (fayl sübutları ilə)

### 2.1. Xəta mesajı — 44 surət, mətnlər artıq fərqləşib
`errorMessage` demək olar hər view-un başında yenidən yazılıb:

```
panel/musteriler/MusterilerView.tsx:48      panel/borclar/BorclarView.tsx:33
panel/tedarukculer/TedarukculerView.tsx:46  panel/audit/AuditLogView.tsx:22
panel/tranzaksiyalar/TranzaksiyalarView.tsx:85  … (cəmi 44)
```

Ortaq versiya var — `panel/inventar/shared.ts` — amma yalnız inventar modulu onu işlədir. Nəticədə mətnlər dəyişib:

- `inventar/shared.ts`: `"Bu əməliyyat üçün icazəniz yoxdur."`
- `muracietler/AppealsView.tsx`: `"Bu bölməyə icazəniz yoxdur."`

`panel/hr/shared.ts` isə `errorMessage`-i **inventar modulundan** import edir (`../inventar/shared`) — modullar arası səhv asılılıq. HR öz xətasını `hrErrorMessage` ilə üstünə yamaq vurur.

### 2.2. Pul / tarix formatı — 11+ surət
```ts
// eyni iki sətir: BuildingDetailView, BinaSiyahisiView, BorclarView, UmumiHesabatView,
// MusterilerView, CustomerDetailView, TedarukculerView, VendorDetailView, TranzaksiyalarView, inventar/shared.ts
const money = new Intl.NumberFormat("az-AZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatMoney = (n: number) => `${money.format(n)} ₼`;
```

Tarix üçün vəziyyət daha qarışıqdır — 5 fərqli davranış:

| Yer | Davranış |
| --- | --- |
| `lib/format.ts` | `formatDateTime` (Bakı vaxtı), `dateOnly` (`Intl`, Asia/Baku) |
| `panel/hr/shared.ts` | `formatDate` — `yyyy-MM-dd` sətri kəsilir, `Intl` yox |
| `panel/maliyye-emeliyyatlari/vacation-pays/VacationPaysView.tsx` | öz `formatDate`-i, yenidən `Intl` |
| `panel/tranzaksiyalar/TranzaksiyalarView.tsx` | öz `formatDate`-i |
| `panel/muracietler/[id]/AppealDetailView.tsx` | inline `new Date(...).toLocaleDateString("az-AZ")` |

### 2.3. Səhifələmə — ortaq komponent var, 29 yer onu işlətmir
`panel/hr/Pagination.tsx` artıq mövcuddur və düzgün API-yə malikdir (`page`, `pageCount`, `totalCount`, `onChange`). Onu yalnız **4** HR faylı import edir:

```
hr/emrler/EmrlerView.tsx, hr/erizeler/ErizelerView.tsx,
hr/isciler/IscilerView.tsx, hr/lugetler/LugetlerView.tsx
```

Qalan 29 fayl eyni markup-u əl ilə yazır (`MateriallarView`, `MusterilerView`, `TedarukculerView`, `AppealsView`, `TranzaksiyalarView`, `SalinmalarView`, `AuditLogView`, `UsersView`, `MuqavilelerView`, …). Fərq yalnız mətndədir:

- `MateriallarView`: `Səhifə {n}/{count}`
- `AppealsView`: `Cəmi {total} müraciət — səhifə {n}/{count}`
- `hr/Pagination`: `Səhifə {n}/{count} · {total} qeyd`

### 2.4. Sorğu + yükləmə + xəta dövrü — hər view-da təkrar
`AppealsView`, `MateriallarView`, `CixarislarView`, `SalinmalarView` və s.-də eyni skelet:

```tsx
const [items, setItems] = useState<T[] | null>(null);
const [error, setError] = useState<string | null>(null);

useEffect(() => {
  if (auth.status !== "authenticated") return;
  let cancelled = false;
  searchX(auth.accessToken, {...})
    .then((res) => { if (!cancelled) { setItems(res...); setError(null); } })
    .catch((err) => { if (!cancelled) setError(errorMessage(err)); });
  return () => { cancelled = true; };
}, [auth, ...filters]);
```

Üstəlik `{!items ? <p className="panel-page-lead">Yüklənir…</p> : …}` bloku **40+ faylda** təkrarlanır, bəzilərində `cancelled` qoruyucusu yoxdur (yəni səhifədən tez çıxanda köhnə cavab state-i üzərinə yazır).

### 2.5. Auth yoxlaması — 186 dəfə
`AuthContext` artıq `useAuth()` verir, amma hər komponent özü `auth.status !== "authenticated"` yoxlayıb `null` qaytarır, sonra `auth.accessToken`-i aşağı ötürür. Bu, həm təkrardır, həm də "type narrowing"-i hər faylda yenidən yazmağı tələb edir.

### 2.6. API qatı — eyni zərfin 13 tərifi
```ts
type Envelope<T> = { data: T; message: string };   // 13 faylda eyni sətir
```
`lib/api/hr.ts` **düzgün nümunədir**: `get` / `send` / `search` köməkçiləri bir dəfə yazılıb, qalan fayllar isə hər endpoint üçün `apiFetch(...).then(e => e.data)` zəncirini təkrarlayır. `Paged<T>` yalnız `hr.ts`-dədir, digər modullar öz inline nəticə tiplərini yazır.

`articles.ts` və `company.ts` `apiFetch`-i tamamilə yan keçib öz `await fetch(` çağırışlarını yazır; `api/payments/companies/public` sətri **3 yerdə** əl ilə təkrarlanır.

### 2.7. Modul sərhədləri pozulub
- `panel/binalar/finance.tsx` (1103 sətir) — səhifə qovluğunda "kitabxana": `borclar`, `tedarukculer`, `tranzaksiyalar`, `maliyye-emeliyyatlari/tariflar`, `muqavileler/[id]` hamısı oradan import edir (`PayButton`, `useCreatedBy`, `useCreatedByMap`, `PaymentDetailModal`…).
- `panel/binalar/auditHooks.ts` — eyni `useCreatedBy` / `useCreatedByMap` funksiyalarının **ikinci, paralel** implementasiyası (fərqli modul AuditLogs oxuyur).
- `panel/muraciyetler.backup/` — heç yerdən import olunmayan tam surət (yalnız 3 fayl cüzi fərqlənir).
- `panel/muracietler/` və `panel/muraciyetler/` — adı bir hərflə fərqlənən iki qovluq.

### 2.8. Formalar və modal — eyni markup, fərqli səhifələr
`form-row` / `form-field` / `form-actions` bloku 30+ faylda əl ilə qurulur; `modal-card`, `form-error`, `vendor-status` sinifləri də hər yerdə sətir-sətir təkrarlanır. `Modal`, `ConfirmDialog`, `SearchableSelect`, `ColumnFilter`, `MobileFilterBar` artıq var — sadəcə ardıcıl istifadə olunmur.

---

## 3. Genişləndirilməli olan mövcud struktur

Yeni səhifə yazmazdan əvvəl bu siyahıya baxılır. Uyğun gələn varsa — **orada genişləndirilir**, yeni fayl açılmır.

| Sahə | Mövcud yer | Vəziyyəti |
| --- | --- | --- |
| HTTP / auth başlığı | `app/lib/api/client.ts` (`apiFetch`, `apiFetchFile`, `apiUploadFile`, `saveBlobAsFile`) | Yaxşı; genişləndirilməli (bax: `envelope.ts`) |
| Backend URL | `app/lib/api/config.ts` | Yaxşı |
| Tarix formatı | `app/lib/format.ts` | Var, amma panel onu işlətmir |
| Enum ↔ ordinal, axtarış body | `app/lib/api/payments.ts` (`searchBody`, `dateOnlyToUtcIso`) | Var, amma modul daxilində "gizli" |
| Modal / dialoq | `panel/Modal.tsx`, `components/ConfirmDialog.tsx` | Yaxşı |
| Sütun filtri / mobil filtr | `panel/ColumnFilter.tsx`, `panel/MobileFilterBar.tsx` | Yaxşı |
| Axtarışlı seçim | `panel/SearchableSelect.tsx` | Yaxşı |
| Səhifələmə | `panel/hr/Pagination.tsx` | Var; 29 fayl işlətmir |
| Entity linkləri | `panel/EntityLinks.tsx` (`entityHref`, `propertyHref`, `partyHref`) | Yaxşı |
| Auth | `lib/auth/AuthContext.tsx` (`useAuth`) | Yaxşı; guard təkrarı var |
| Maliyyə UI | `panel/binalar/finance.tsx` | İşləyir, amma yeri səhv (səhifə qovluğunda) |
| Audit "kim yaratdı" | `panel/binalar/auditHooks.ts` + `finance.tsx` | İki paralel surət |
| Xəta mətni | `panel/inventar/shared.ts` | Var, moduldan kənara çıxmayıb |

**Nəticə:** layihədə struktur *var* — sadəcə "orta qat" (`app/panel/shared/`) kimi rəsmiləşməyib və səhifələr onu sonradan kopyalayıb.

---

## 4. Hədəf struktur (təklif)

```
app/lib/api/
  envelope.ts        ← Envelope<T>, Paged<T>, get/send/search köməkçiləri (hr.ts-dəki naxış)
  client.ts          ← dəyişməz qalır
app/panel/shared/
  format.ts          ← formatMoney, formatQuantity, formatDate, dateOnly re-export
  errors.ts          ← errorMessage, errorMessageFromResponse
  hooks/
    useDebouncedValue.ts     ← 14 təkrar debounce əvəzinə
    usePagedSearch.ts        ← sorğu + ləğv + yükləmə + xəta dövrü
    useAuthenticated.ts      ← 186 guard əvəzinə `const token = useAccessToken()`
    useCreatedBy.ts          ← auditHooks + finance surətlərinin tək versiyası
  ui/
    Pagination.tsx     ← hr/Pagination buradan re-export (köhnə importlar pozulmasın)
    DataTable.tsx      ← cədvəl + boş/yükləmə vəziyyəti + sətir klik
    PageHeader.tsx     ← başlıq + təsvir + sağ düymə
    StatusBadge.tsx    ← vendor-status/ap-chip sinif məntiqi
    FormModal.tsx      ← Modal + form-row/form-field/form-actions + xəta + saxlama
  finance/             ← finance.tsx-dən köçən PayButton, PaymentsTable, usePropertyFinance…
```

`panel/hr/Pagination.tsx` kimi köhnə yollar **re-export** kimi saxlanılır ki, mövcud 4 import və gələcək diff-lər qırılmasın.

Qayda: `panel/shared/` **heç bir səhifədən import etməz**; yalnız `lib/`-ə arxalanır. Bu, `binalar/finance.tsx` tipli tərs asılılığı birdəfəlik bağlayır.

---

## 5. Genişləndirmə qaydası (yeni səhifə üçün qərar nərdivanı)

1. **Axtar** — `app/panel/shared/`, `app/lib/api/`, `panel/*.tsx` (Modal, ColumnFilter, Pagination, EntityLinks).
2. **Uyğundursa işlət** — səhifədə yalnız məlumat/validasiya qalsın.
3. **Az fərqlidirsə genişləndir** — prop əlavə et (`title`, `emptyText`, `renderCell`), səhifədə surət çıxarma.
4. **Heç uyğun deyilsə** — yeni ortaq modul yarat və **eyni commit-də** ən azı 2 mövcud təkrarlanan yeri ona köçür (tək istifadəçili abstraksiya yaratma).
5. Səhifə qovluğunda **başqa modulların import edəcəyi** funksiya saxlama.

Yeni səhifə checklist-i:

- [ ] `errorMessage` import olunur (yenidən yazılmır)
- [ ] pul/tarix `shared/format`-dan gəlir
- [ ] səhifələmə `Pagination` komponentidir
- [ ] sorğu `usePagedSearch` (və ya oxşar hook) ilə gedir
- [ ] `auth.status` yoxlaması `useAccessToken()`-dədir
- [ ] cədvəl/modal/filtr mövcud komponentlərdir
- [ ] `PAGE_SIZE` səhifədə yox, sorğu hook-unun parametridir

---

## 6. Miqrasiya planı (prioritet sırası ilə)

| Faza | İş | Toxunan yer | Risk |
| --- | --- | --- | --- |
| **0** | `muraciyetler.backup/` silinməsi, `muracietler` / `muraciyetler` qovluqlarının birləşdirilməsi | 4 fayl | Çox aşağı |
| **1** | `shared/format.ts` + `shared/errors.ts`; 44 `errorMessage` və 11 pul formatının dəyişdirilməsi | ~55 fayl, sətir səviyyəsi | Aşağı (davranış eyni qalır) |
| **2** | `shared/ui/Pagination.tsx`; 29 əl ilə yazılmış blokun əvəzlənməsi | 29 fayl | Aşağı |
| **3** | `useDebouncedValue` (14), `useAccessToken` (186 guard), `usePagedSearch` | bütün view-lar | Orta |
| **4** | `PageHeader`, `DataTable`, `StatusBadge`, `FormModal` | ən böyük 10 view | Orta |
| **5** | `lib/api/envelope.ts` (`Envelope`, `Paged`, `get/send/search`), `articles.ts`/`company.ts`-in `apiFetch`-ə keçməsi | 13+ fayl | Orta |
| **6** | `finance.tsx` → `panel/shared/finance/`; `auditHooks.ts` surətinin birləşdirilməsi | 8 fayl (import) | Orta-yüksək (maliyyə məntiqi) |

Faza 1–2 təkbaşına kod həcmini ~1 000 sətir azaldır və yeni səhifələrin ölçüsünü təxminən üçdə birə endirir; biznes məntiqi dəyişmir, ona görə ilk buradan başlamaq lazımdır.

---

## 7. Nə etməmək lazımdır

- **Universal `DataTable`** yazmaq (20+ prop-lu, hər səhifəni "konfiqurasiya"ya çevirən) — bu, təkrarı gizlədən yeni abstraksiya olur. Kiçik, ayrı komponentlər (Pagination, StatusBadge, EmptyState) daha yaxşıdır.
- Fərqli **semantikanı** zorla birləşdirmək: `dateOnly` (təqvim günü) ilə `formatDateTime` (an) ayrı qalmalıdır; `hr/shared.formatDate`-in sətir kəsmə davranışı maliyyə sənədlərində vaxt qurşağı sürüşməsi yarada bilər.
- Faza 6-nı əvvələ çəkmək: `finance.tsx` panelin ən çox istifadə olunan hissəsidir, əvvəl xarakterik test/əl ilə yoxlama olmadan köçürmək risklidir.
- Landing/marketinq səhifələrini (`app/page.tsx`, `landingContent.ts`, `components/*`) "sadələşdirmək" — orada təkrar yoxdur, orada məzmun var.
- CSS-i yenidən yazmaq: siniflər (`panel-btn`, `data-table`, `vendor-status`) artıq ortaq; yalnız JSX təkrarını azaltmaq kifayətdir.

---

## 8. Yoxlama

Hər fazadan sonra minimum:

```bash
npx tsc --noEmit      # tip sərhədləri (xüsusilə auth narrowing)
npm run lint
npm run build         # route/segment dəyişiklikləri varsa
```

Səhifə davranışı dəyişmədiyi üçün əsas siqnal budur: **diff yalnız silinən təkrar sətirlərdən ibarət olmalıdır**, əlavə olunan yeni funksiyalar yalnız `shared/` altında görünməlidir.

---

## 9. Tətbiq vəziyyəti (Faza 1–2 tam, Faza 3 qismən)

Aşağıdakılar kodda artıq tətbiq olunub:

| Yeni fayl | Nə edir |
| --- | --- |
| `app/panel/shared/errors.ts` | `errorMessage(err, options)` + `createErrorMessages(options)` — 401/403, 404, JSON gövdə və mətn variantları |
| `app/panel/shared/format.ts` | `formatMoney`, `formatQuantity`, `dateOnly`, `formatDateTime` |
| `app/panel/shared/ui/Pagination.tsx` | `page` / `pageCount` / `totalCount` / `label` / `onChange` |
| `app/panel/hr/Pagination.tsx` | mövcud importları qoruyan re-export |
| `app/panel/inventar/shared.ts` | inventar yolu üçün re-export |
| `app/panel/shared/hooks/useAccessToken.ts` | `string` və ya `null` — 401/403 guard-larının tək mənbəyi |
| `app/panel/shared/hooks/useDebouncedValue.ts` | Axtarış qutuları üçün debounce (default 350 ms) |

Ölçülmüş nəticə:

| Ölçü | Əvvəl | İndi |
| --- | --- | --- |
| `function errorMessage` tərifi | 44 | 1 (`components/assistant/AssistantChat.tsx` — fərqli davranış, sərhəddən kənar) |
| Əl ilə `panel-pagination` bloku | 29 | 0 (yalnız ortaq komponent) |
| `Intl.NumberFormat("az-AZ", { minimumFractionDigits: 2 … })` | 11 | 4 (qalanlar semantik olaraq fərqlidir: `BuildingScheme`, sxem üzrə `money`, `Tranzaksiyalar`-ın `Math.abs` variantı) |
| Ortaq qatdan import edən fayl | 0 | 46 |
| Debounce bloku (`setTimeout` + `setSearchTerm`) | 14 | 0 (`useDebouncedValue`) |
| `auth.status !== "authenticated"` yoxlaması | 186 | 117 |
| `useAccessToken` istifadə edən fayl | 0 | 31 |

Yoxlama (Faza 3-dən sonra): `npx tsc --noEmit` → **0 xəta**. `npx eslint app` → 13 problem (4 xəta, 9 warning), hamısı toxunulmamış fayllarda əvvəldən mövcuddur (`git show HEAD:…` ilə təsdiqləndi: `components/SiteVideoPlayer.tsx`, `binalar/finance.tsx`, `binalar/menzil/[id]/ApartmentDetailView.tsx`, `hr/CreateDocumentModals.tsx`).

Faza 3-də qismən qalan iş: 26 fayl çevrilmədi, çünki bir faylda **bir neçə komponent** öz `const auth = useAuth();` çağırışına malikdir (`MusterilerView` 6, `MuqavileDetailView` 5, `TedarukculerView` 5, `MuqavilelerView` 2, `UsersView` 3 və s.) və ya `auth.user`/rollar işlədir. Bunlar komponent-səviyyəsində əl ilə çevrilməlidir; avtomatik keçid yalnız tək çağırışlı və qalıq `auth` istinadı olmayan fayllarda tətbiq edildi. `usePagedSearch` hələ yazılmayıb.

Qeyd: `muraciyetler.backup/` dəyişdirilməyib (heç yerdən import olunmur) — Faza 0 olaraq silinməlidir.
