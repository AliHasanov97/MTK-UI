# Panel i18n — iş qaydaları

Panel artıq `/[lang]/panel/...` altındadır və URL seqmentləri ingiliscədir
(`/panel/buildings`, `/panel/finance/payments`, `/panel/hr/employees`).
Bu sənəd panel mətnlərinin necə tərcümə olunduğunu göstərir.

## 1. Lüğət faylları

| Fayl | Nə üçün |
|---|---|
| `messages/<dil>/base.json` | İctimai sayt + `common`, `auth`, `nav`, `meta`, `notFound`, `error` |
| `messages/<dil>/panel-common.json` | Panel karkası, modul/tab adları, ümumi düymələr, `panel.errors`, `panel.ui`, `panel.documents`, `panel.bulk`, `panel.units` |
| `messages/<dil>/panel-<modul>.json` | Modulun öz mətnləri (`panel.<modul>` namespace-i) |

`messages/<dil>.json` **generated**-dir: `npm run i18n:build` onları fraqmentlərdən
birləşdirir (`predev`/`prebuild` avtomatik işlədir). Onları əl ilə redaktə etmə.

**Hər yeni açar həm `messages/az/...`, həm də `messages/ru/...` faylına yazılmalıdır**
(eyni struktur, eyni `{parametrlər}`). `npm run i18n:check` fərqi tutur.

## 2. Komponentdə istifadə

```tsx
"use client";
import { useTranslations } from "next-intl";

export function ExampleView() {
  const t = useTranslations("panel.buildings");      // modul namespace-i
  const tc = useTranslations("panel.common");        // ümumi düymələr
  ...
  return <h1>{t("title")}</h1>;
}
```

Qaydalar:

- `useTranslations` **komponentin başında**, şərtsiz çağırılır.
- Server komponentində: `const t = await getTranslations("panel.buildings")`.
- Açar **mənanı** bildirir: `t("createBuilding")`, `t("ownerName")` — mətnin özünü yox.
- Mətn parametrlə: `t("totalDebt", { amount })`.
- Cəm: `"{count, plural, one {# sətir} other {# sətir}}"`; RU üçün `one/few/many/other`.
- `aria-label`, `title`, `placeholder`, `alt` da tərcümə olunur.
- Şərhlər (comment) tərcümə olunmur — Azərbaycanca qala bilər.

## 3. Ümumi açarlar — təkrar yazma

Yeni açar yaratmazdan əvvəl bunlara bax (`panel-common.json`):

`panel.common.*` — save, saving, cancel, close, delete, edit, add, create, search,
searchPlaceholder, clear, loading, noResults, notFound, all, total, actions,
details, view, download, upload, back, yes, no, emptyValue, required, optional,
name, code, date, period, amount, quantity, price, unitPrice, notes, status,
type, description, address, phone, email, role, user, from, to, page, rows,
totalRows, saveFailed, loadFailed

`panel.ui.*` — modalEyebrow, close, filter, searchInList, noMatches, filtersAria,
clearCount, clear, prev, next, pageOf, pageOfTotal

`panel.errors.*` — denied, connection, backend, notFound, generic, loadTitle,
pageTitle, pageText, errorCode

`panel.documents.*`, `panel.bulk.*`, `panel.units.*` — ortaq komponentlər üçün.

Modul daxilində təkrarlanan sözlər (məs. "Bina", "Sahib") modul namespace-ində
saxlanılır — başqa modulda eyni söz lazım olsa, öz namespace-inə yaz.

## 4. Xətalar

`errorMessage` / `createErrorMessages` **istifadə etmə**. Əvəzinə:

```tsx
import { useErrorMessages } from "../../shared/errors";

const errorMessage = useErrorMessages();                     // standart mətnlər
const errorMessage = useErrorMessages({ parseJsonBody: true }); // backend `{error}` göstər
```

Faylın yuxarısındakı `const errorMessage = createErrorMessages({...})` sətrini sil,
komponentin içində hook-u çağır.

## 5. Tarix, pul, ədəd

```tsx
import { usePanelFormat } from "../../shared/format";

const fmt = usePanelFormat();
fmt.money(1234.5)   // "1 234,50 ₼"
fmt.quantity(12.5)
fmt.date(iso)       // 21.11.2026
fmt.dateTime(iso)   // 21.11.2026 14:35
```

`toLocaleString("az-AZ")`, `toFixed(...) + " ₼"` kimi əl ilə formatlama **qalmasın**.

## 6. Backend enum / status dəyərləri

Backend dəyəri (məs. `"Paid"`, `"Unpaid"`, `"Active"`) dəyişməz qalır — yalnız
görünən etiket tərcümə olunur. Modul namespace-inə `status` obyekti əlavə et:

```jsonc
"status": { "Paid": "Ödənilib", "Unpaid": "Ödənilməyib" }
```

```tsx
const label = t.has(`status.${value}`) ? t(`status.${value}`) : value;
```

Eyni qayda: `type`, `unit`, `method`, `role` və s.

## 7. Dinamik birləşdirmə

`${floor}-cü mərtəbə`, `${rooms} otaqlı`, `Cəmi ${n} qeyd` kimi sətirlər ICU ilə:

```jsonc
"floorLabel": "{floor}-cü mərtəbə",
"roomsLabel": "{count} otaqlı",
"totalApartments": "Cəmi {count} mənzil",
"pageOfTotal": "Səhifə {page}/{pages} — {count} mənzil"
```

RU: `"{floor}-й этаж"`, `"{count}-комнатная"`, `"Всего {count} квартир"`.

## 8. Yoxlama

Fayl bitəndə:

```bash
npx tsc --noEmit
```

Yalnız **öz** fayllarındaki xətaları düzəlt. `npm run i18n:build` işlətmə —
bu, bütün modulları birləşdirir və paralel işləyən digər agentlərlə toqquşur.
JSON-un düzgünlüyünü ayrıca yoxla:

```bash
node -e "JSON.parse(require('fs').readFileSync('messages/az/panel-xxx.json','utf8'))"
```

## 9. Tərcümə lüğəti (kilidlənib)

| AZ | RU | | AZ | RU |
|---|---|---|---|---|
| Bina | Здание | | Əmək haqqı | Заработная плата |
| Mənzil | Квартира | | Məzuniyyət | Отпуск |
| Qaraj | Гараж | | Ərizə | Заявление |
| Sahib | Владелец | | Əmr | Приказ |
| Sakin | Житель | | Tabel | Табель |
| Borc | Задолженность | | Təqvim | Календарь |
| Ödəniş | Оплата | | Müraciət | Обращение |
| Qəbz | Квитанция | | İstifadəçi | Пользователь |
| Müqavilə | Договор | | Rol | Роль |
| Tarif | Тариф | | Qrup | Группа |
| Müştəri | Клиент | | İcazə | Разрешение |
| Tədarükçü | Поставщик | | Audit | Аудит |
| Balans / qalıq | Баланс / остаток | | Xəbər | Новость |
| Avans | Аванс | | Təlimat | Инструкция |
| Hesabat | Отчёт | | Profil | Профиль |
| Anbar | Склад | | Yadda saxla | Сохранить |
| Material | Материал | | Ləğv et | Отменить |
| Nomenklatura | Номенклатура | | Sil | Удалить |
| Daxilolma | Поступление | | Axtar | Поиск |
| Çıxarış | Выдача / списание | | Əlavə et | Добавить |
| İşçi | Сотрудник | | Məlumat tapılmadı | Данные не найдены |

## 10. Yeni dil əlavə etmək (məs. Qazaxıstan → `kk`)

Məhsul yalnız AZ/RU üçün deyil — yeni ölkəyə satılanda dil əlavə etmək üçün
kod dəyişmir, yalnız qeydiyyat lazımdır.

**Frontend (`MTK-UI`):**

1. `i18n/routing.ts` → `locales: ["az", "ru", "kk"]`.
2. `messages/kk/` qovluğunu yarat: `base.json` və `panel-*.json` fraqmentlərini
   `az` fayllarının strukturunda tərcümə et. `npm run i18n:check` çatışmayan
   açarı göstərəcək.
3. `app/[lang]/components/assistant/AssistantChat.tsx` → `SPEECH_LOCALES`-ə
   `kk: "kk-KZ"` əlavə et (səsli giriş üçün).
4. `content.ts` / `guides.ts` / `video.ts` — ictimai sayt mətnləri (əgər
   sayt da həmin dildə olacaqsa).

**Backend (`MTK` — yalnız AI köməkçi):**

1. `AssistantLanguage.Definitions`-a yeni `Definition` əlavə et:
   dilin adı + 40-a yaxın sabit mətn (`paymentConfirmTitle`, `receiptReady`…).
   Çatışmayan açar avtomatik AZ mətninə düşür, yəni yarımçıq da işləyir.
2. Başqa heç nə lazım deyil: modelə `"{Name} ({Code})"` verilir və **istənilən
   dildə** cavab verir; dil kodu frontend-dən `language` sahəsi ilə gedir
   (`az`, `ru`, `kk`, `en`…).

Yoxlama: `/kk/panel`-də AI köməkçiyə sual ver → cavab qazax dilində, təsdiq
kartının başlığı/düyməsi də qazax dilində olmalıdır.
