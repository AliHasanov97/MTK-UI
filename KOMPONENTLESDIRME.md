# Komponentləşdirmə və props planı (Faza 4)

Bu sənəd `KOD-TEKRARI.md`-nin davamıdır: təkrar funksiyalar silindikdən sonra qalan problem — **böyük fayllar və monolit səhifə komponentləri**. Məqsəd səhifə kodunu azaltmaq, davranışı dəyişmədən.

## 1. Ölçülmüş vəziyyət

`app/` üzrə 39 441 sətir, `panel/` 28 370 sətir. Ən böyük panel faylları:

| Fayl | Sətir | Ən böyük tək komponent |
| --- | --- | --- |
| `binalar/finance.tsx` | 1 088 | `PaymentForm` 116 · `PaymentDetailModal` 137 · `OwnerChargesPanel` 121 |
| `hr/isciler/[id]/EmployeeDetailView.tsx` | 1 007 | `VacationBalanceTab` 170 · `ScheduleTab` 129 |
| `muqavileler/[id]/MuqavileDetailView.tsx` | 971 | **`MuqavileDetailView` 486** |
| `musteriler/MusterilerView.tsx` | 925 | `DebtsSegment` 265 · `CustomersSegment` 236 |
| `tedarukculer/TedarukculerView.tsx` | 858 | **`DebtsSegment` 334** |
| `tranzaksiyalar/TranzaksiyalarView.tsx` | 708 | `TranzaksiyalarView` 323 · `TransactionDocumentModal` 207 |
| `hr/isciler/[id]/EmployeePaymentsTab.tsx` | 598 | `PayslipsSubTab` 133 |
| `hr/teqvim/TeqvimView.tsx` | 554 | `TeqvimView` 174 · `BulkModal` 112 |
| `binalar/bina/[id]/BuildingDetailView.tsx` | 544 | **`ApartmentsSection` 351** |

Təkrar JSX (fayl sayı): `form-field` 42 · `form-actions` 40 · `owner-table-scroll` 25 · `panel-toolbar` 25 · `data-table-actions` 12 · `vendor-segments` 5 · `debt-summary-grid` 2 · `debt-charge-list` 3.

## 2. İki fərqli problem

- **A. Monolit səhifə komponenti** (əsl şişkinlik): `MuqavileDetailView` 486, `ApartmentsSection` 351, `DebtsSegment` 334/265, `TranzaksiyalarView` 323. Həll: tab/section/cədvəl komponentlərinə parçalamaq, props ilə məlumat ötürmək.
- **B. Bir faylda çoxlu hazır komponent** (`EmployeeDetailView`, `finance.tsx`, `EmployeePaymentsTab`). Həll: hər tab/modal öz faylına; sətir sayı azalmır, naviqasiya və təkrar istifadə yaxşılaşır.

Prioritet A + ortaq komponentlərdir; B yalnız naviqasiya üçündür.

## 3. Hədəf struktur

```
app/panel/shared/
  ui/                       yalnız props — API/useAuth importu QADAĞANDIR
    FormActions.tsx          Ləğv et / Saxla + saving + disabled
    StatusBadge.tsx          vendor-status sinif məntiqi
    Segments.tsx             vendor-segments (5 fayl)
    TableActions.tsx         data-table-actions
    PageHeader.tsx           başlıq + təsvir + sağ düymə
  finance/                   finance.tsx-dən köçənlər
    hooks.ts · tables.tsx · modals.tsx · panels.tsx · helpers.ts
  party-debts/               müştəri + tədarükçü üçün ORTAQ
    DebtSummaryGrid.tsx
    DebtGroupTable.tsx
app/panel/musteriler/
  MusterilerView.tsx          ~40 sətir (yalnız segment seçimi)
  CustomersSegment.tsx · DebtsSegment.tsx
  CustomerFormModal.tsx · CreateChargeModal.tsx · ReceivePaymentModal.tsx
app/panel/tedarukculer/
  TedarukculerView.tsx        ~40 sətir
  VendorsSegment.tsx · DebtsSegment.tsx · VendorFormModal.tsx · PayVendorChargeModal.tsx
```

## 4. Props qaydaları

1. **Container** (səhifə/segment) data yığır: `fetch`, `useEffect`, `useAuth`. **Presentational** (`shared/ui`, `party-debts`) yalnız props alır.
2. Props həmişə tipli; `any` yox. Opsional props üçün default dəyər komponentin içində.
3. `accessToken` props kimi ötürülmür — `useAccessToken()` (bax: `KOD-TEKRARI.md`, Faza 3).
4. 3+ yerdə təkrarlanan JSX → `shared/ui` komponenti. 2 yerdə → ortaq feature qovluğu (`party-debts`).
5. Səhifə (route) komponenti **≤ 150–200 sətir**; tək komponent **≤ 200 sətir**; faylda bir əsas komponent.
6. Universal `DataTable` (sütun konfiqurasiyası, `renderCell`) **yazılmır** — kiçik ayrı komponentlər.

## 5. Mərhələlər

| # | İş | Fayda | Risk |
| --- | --- | --- | --- |
| 1 | `shared/ui`: `FormActions`, `StatusBadge`, `Segments`, `TableActions` + mexaniki əvəzləmə | ~250–350 sətir; 40+ fayl | Aşağı |
| 2 | `party-debts`: `DebtSummaryGrid` + `DebtGroupTable`; müştəri və tədarükçü `DebtsSegment`-ləri onlara keçid | ~200–250 sətir təkrar; iki böyük fayl kiçilir | Orta |
| 3 | `MuqavileDetailView` (486 sətirlik komponent) → tab/section komponentləri + 4 modal ayrı fayl | Səhifə 486 → ~150 | Orta |
| 4 | `MusterilerView`/`TedarukculerView` yığımı (2-dən sonra asan) | Səhifələr ~40 sətir | Aşağı |
| 5 | `finance.tsx` → `shared/finance/` (8 modul import edir) | Navigasiya + təkrar | Yüksək |
| 6 | `EmployeeDetailView`, `EmployeePaymentsTab`, `TeqvimView`, `BuildingDetailView` bölgüsü | Navigasiya | Orta |

## 6. Qəbul meyarları

- `npx tsc --noEmit` → 0 xəta; `npx eslint app` → yeni xəta yoxdur.
- Diff-də yalnız köçürmə/əvəzləmə; JSX mətnləri və davranış dəyişmir.
- Heç bir panel faylı > 300 sətir (müvəqqəti istisnalar sənəddə qeyd olunur).
- `shared/ui` və `party-debts` faylları `lib/api`, `useAuth`, `fetch` import etmir.
- Səhifə komponenti ≤ 200 sətir.

## 7. Tətbiq vəziyyəti

> Bu bölmə hər mərhələdən sonra yenilənir.

- [x] Mərhələ 1a — `shared/ui/FormActions.tsx` yaradıldı; 19 faylda **28 standart blok** əvəzləndi (hər blok ~10 sətir → 1 sətir).
- [x] Mərhələ 1b — `shared/ui`-yə 4 komponent əlavə olundu və mexaniki tətbiq edildi:
  - `Segments.tsx` — `vendor-segments` seçicisi (**6 istifadə / 5 fayl**: `MusterilerView`, `TedarukculerView`, `AnbarView`, `OdenislerView`, `MuqavilelerView` ×2). Seçim massivi (`as const`) səhifədə qaldı, düymə markupu yox oldu; `role="group"`/`aria-pressed` komponentdə saxlanıldı, `aria-label` hər çağırışda verilir.
  - `TableActions.tsx` — `data-table-actions` div-i (**13 istifadə / 13 fayl**). Sətir qazancı ~0, məqsəd CSS sinfinin bir yerdə saxlanmasıdır.
  - `StatusBadge.tsx` — `vendor-status` status→sinif məntiqi (**9 istifadə / 9 fayl**: `ChargeAllocationModal`, `ChargeGroupCard`, `AnbarView` (`STOCK_STATUS` indi `badge` saxlayır), `MateriallarView`, `CustomersSegment`, `CustomerDetailView`, `VendorsSegment`, tədarükçü `DebtsSegment`, `VendorDetailView`). `vendor-status` CSS ailəsi `panel-role-tag`-dən ayrıdır, ona görə ikincisi dəyişdirilmədi.
  - `PageHeader.tsx` — `panel-page-head` bloku (**17 istifadə / 17 fayl**): eyebrow, geri link (`back`), sağ blok (`actions`) və təsvir (`children`) props kimi. `debt-page-heading` kimi əlavə siniflər `className` ilə ötürülür. Təsvir mətnləri söz-söz eynidir (yalnız sətir bölgüsü dəyişdi — HTML-də boşluq eyni görünür).
  - **Qəsdən toxunulmayanlar:** (a) `panel-role-tag` nişanı — 85 istifadə, fərqli CSS ailəsi (`good/bad/warn/inactive`), ayrı `StatusBadge` variantı tələb edir; (b) 3 yerdə `vendor-status-${status.toLowerCase()}` (`CustomerDetailView`, `VendorDetailView`, `shared/party-debts/DebtGroupTable`) — dinamik sinif `vendor-status-unpaid` / `vendor-status-partiallypaid` yaradır və CSS-də belə sinif yoxdur; bunu düzəltmək görünüşü dəyişərdi, ona görə ayrıca qərar kimi saxlanıldı; (c) `FormActions`-ın 35 bloku — Mərhələ 1a qeydinə bax.

- [x] Mərhələ 2 — `shared/party-debts/DebtSummaryGrid.tsx` və `DebtGroupTable.tsx` yaradıldı; müştəri və tədarükçü `DebtsSegment`-ləri hər iki komponentə keçdi (cədvəl sətirləri və üç özet kartı artıq tək yerdə). Qrup başlığı (link + ümumi qalıq) səhifədə qaldı, çünki iki modulda fərqli davranır (müştəridə "Ödəniş qəbul et" düyməsi var).
- [x] Mərhələ 3 — `MuqavileDetailView` parçalandı: 979 sətirlik fayl 8 fayla ayrıldı. Əsas konteyner 296 sətir (importlar daxil), tək komponent isə ~237 sətir — yalnız data, əməliyyatlar və kompozisiya. Yeni fayllar: `ContractOverview.tsx` (düymələr + iki məlumat kartı), `ContractServices.tsx` (xidmət cədvəli), `ContractCharges.tsx` (borc cədvəli), `PayChargeModal.tsx`, `ServiceFormModal.tsx`, `DatesModal.tsx`, `TerminateModal.tsx`. JSX, mətnlər və status sinifləri söz-söz köçürüldü; yalnız `errorMessage` lokal surəti `shared/errors` ilə əvəzləndi (mətnlər eynidir).
- [x] Mərhələ 4 — `MusterilerView` (925) və `TedarukculerView` (807) yığıldı: hər səhifə iki incə konteynerə (41 sətir) çevrildi, seqmentlər və modallar ayrı fayllara köçdü.
  - `musteriler/`: `CustomersSegment.tsx` 260 · `DebtsSegment.tsx` 229 · `CustomerFormModal.tsx` 136 · `CreateChargeModal.tsx` 126 · `ReceivePaymentModal.tsx` 98 · `MusterilerView.tsx` 41.
  - `tedarukculer/`: `VendorsSegment.tsx` 260 · `DebtsSegment.tsx` 314 · `VendorFormModal.tsx` 136 · `PayVendorChargeModal.tsx` 81 · `TedarukculerView.tsx` 41.
  - `CustomerDetailView` modalları `../MusterilerView` əvəzinə `../CreateChargeModal` / `../ReceivePaymentModal`-dən import edir. Köçürmə yoxlanıldı: köhnə fayllardakı bütün sətir literalları ya yeni fayllarda, ya da `shared/ui` + `party-debts` komponentlərindədir (itki yoxdur).
- [x] Mərhələ 5 — `binalar/finance.tsx` (1 080) `shared/finance/`-ə köçdü və 6 modula bölündü: `helpers.tsx` 79 · `hooks.ts` 171 · `forms.tsx` 206 · `tables.tsx` 160 · `modals.tsx` 262 · `panels.tsx` 258 · `index.ts` 7 (barrel). Gövdələr sətir aralıqları ilə mexaniki köçürüldü; public API dəyişmədi. 13 import yeri yeniləndi (`../shared/finance`), üçü də `binalar/*/[id]` altındaki köhnə `../../finance` idi. `binalar/finance.tsx` silindi.
- [x] Mərhələ 6 — qalan detallar.
  - [x] `EmployeeDetailView` 987 → **138** sətir: `EmployeeInfoTab` 107 · `EmployeeEditModal` 56 · `EmployeeScheduleTab` 148 · `EmployeeWorkHistoryTab` 169 · `EmployeeEducationTab` 223 · `EmployeeVacationTab` 180 · `employeeDetailFormat.ts` 9. Hesablama/qrafik/təhsil/məzuniyyət tabları artıq ayrı fayllardadır; 6 istifadəsiz `VacationPay` importu da silindi (lint 13 → 7 problem).
  - [x] `TranzaksiyalarView` 708 → **200** sətir: `TransactionFilters` 129 · `TransactionsTable` 139 · `TransactionDocumentModal` 231 · `transactionHelpers.ts` 145. Filtr/xülasə paneli, aylara görə qruplaşdırılmış cədvəl və sənəd modalı artıq ayrı fayllardadır.
  - [x] `EmployeePaymentsTab` 598 → **65** sətir: `PayslipsSubTab` 238 (+`PayPayslipModal`) · `VacationPaysSubTab` 217 (+`PayVacationPayModal`) · `SalaryPaymentsSubTab` 82 (istifadəsiz kod ayrı fayla köçdü, silinmədi) · `paymentsFormat.ts` 19. İstifadəsiz `employeeFullName` propu da çıxarıldı.
  - [x] `TeqvimView` 554 → **189** sətir: `MonthCard` 83 · `CalendarDayModal` 107 · `BulkModal` 121 · `CalPickers` 43 (gün növü + qrafik seçiciləri) · `teqvimHelpers.ts` 32 (sabitlər, `expandRange`).
  - [x] `BuildingDetailView` 544 → **112** sətir: `BuildingHero` 92 · `ApartmentsSection` 265 (filtr state + sorğu) · `ApartmentFilterBar` 93 · `ApartmentsTable` 144 · `apartmentSort.ts` 15.
  - [x] `BorclarView` 521 → **222** sətir (əvvəlki addımda `AddChargeModal`, `ChargeAllocationModal`, `ChargeGroupCard` ayrılmışdı). Bu addımda axtarış/filtr kartı `DebtFilterCard.tsx` (63) faylına çıxarıldı; əsas komponent ~197 sətirdir.
  - [x] `BinaSiyahisiView` 487 → **198** sətir: yalnız siyahı + statistika qaldı. Modallar ayrı fayllara köçdü: `CreateBuildingModal` 74 · `CreateApartmentModal` 127 · `ApartmentTypesModal` 116 · `binaSiyahisiHelpers.ts` 7 (ortaq xəta mətni). `BuildingDetailView` modalları artıq `bina-siyahisi/BinaSiyahisiView`-dən deyil, öz fayllarından import edir.
  - [x] `EmekHaqqiView` 488 → **125** sətir: `usePayrollRun.ts` 232 (state + dövr sorğusu + bütün əməliyyatlar) · `EmekPeriodPicker` 84 (‹ ay ›, "Hesabla", dövr qeydi) · `PayslipsTable` 183 (run əməliyyatları + işçi cədvəli) · `PayrollStats` 35 (4 xülasə kartı) · `payrollHelpers.ts` 46 (`MONTHS`, `money`, `previousCalendarMonth`, `parseApiError`, `download`). API çağırışları hook-da qaldığı üçün səhifə komponenti yalnız kompozisiyadır.

### Yoxlama (Mərhələ 1b + 6 sonrası)

- `npx tsc --noEmit` → 0 xəta.
- `npx eslint app` → 5 problem; hamısı bu addımdan əvvəl mövcud olub: `components/SiteVideoPlayer.tsx:321`, `panel/SignedDocuments.tsx:218`, `panel/binalar/menzil/[id]/ApartmentDetailView.tsx:322` (rules-of-hooks), `panel/hr/CreateDocumentModals.tsx:156`, `panel/shared/finance/hooks.ts:93` (set-state-in-effect). Yeni fayllarda problem yoxdur.
- `npm run build` → `✓ Compiled successfully`; bütün `/panel/*` route-ları yığıldı.
- **Brauzer yoxlaması aparılmayıb** — dəyişikliklər yalnız statik yoxlama (tsc + eslint + build) ilə təsdiqlənib.

### Növbəti namizədlər

§6-daki "heç bir panel faylı > 300 sətir" hədəfinə hələ çatmayanlar (bu mərhələnin siyahısında deyildilər). Ən böyüklər: `MateriallarView` 478 · `CixarislarView` 473 · `DocumentDetailModal` 469 · `IscilerView` 441 · `MovementView` 436 · `OdenisQrafikiView` 434 · `GarageDetailView` 428 · `XerclerView` 428 · `BuildingsView` 422 · `OwnerDetailView` 403 · `ApartmentDetailView` 402 · `UsersView` 397 · `MuqavilelerView` 393 · `GroupsView` 385 · `BulkNomenclaturePicker` 379.
