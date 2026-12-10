---
name: new-dashboard-card
description: Додава нова метрика (картичка) на менаџерскиот dashboard во AI Use-Case Tracker, со постојните Supabase податоци, заштитената менаџерска рута и постојните стилови. Користи кога се бара нова статистика, бројач или збир за менаџери.
---

# Нова картичка на менаџерскиот dashboard

Метриките се пресметуваат во frontend од редовите на `use_cases` што менаџерот веќе ги гледа преку RLS. Не се менува шема, не се прават нови табели и не се користи `service_role`.

## Пред да почнеш

1. Прочитај `CLAUDE.md` (модел на податоци и безбедност). Метриката мора да користи само постојни колони: `status`, `ai_tool`, `hours_saved_per_week`, `department_id`, `user_id`, `created_at`, `manager_comment`.
2. Работи во своја гранка, на пример `feature/dashboard-<метрика>`. Без директни commit-и на `main`.
3. Провери дали веќе постои страница `src/pages/ManagerDashboardPage.tsx`:
   - ако постои, само додади картичка (чекори 2 и 3);
   - ако не постои, прво направи ја по чекор 1.

## Чекори

### 1. Заштитена менаџерска рута (само ако dashboard-от не постои)

- Создај `src/pages/ManagerDashboardPage.tsx` со `AppHeader` од `src/components/AppHeader.tsx` и `<main className="card extra-wide">`, како во `src/pages/ManagerReviewPage.tsx`.
- Во `src/App.tsx` додади ја рутата **внатре** во `<Route element={<ManagerRoute />}>`, покрај `/manager/review`:
  ```tsx
  <Route path="/manager/dashboard" element={<ManagerDashboardPage />} />
  ```
  Надворешната `ProtectedRoute` бара најава, а `ManagerRoute` (`src/features/auth/ManagerRoute.tsx`) пренасочува сè што не е `profiles.role = 'manager'`. Не прави своја проверка на улога во страницата.
- Во `src/components/AppHeader.tsx` додади `NavLink` до `/manager/dashboard` во условот `profile?.role === 'manager'`, покрај „Преглед (менаџер)“.
- Ова е само UI-заштита. Вистинската заштита е RLS: вработен не може да чита туѓи записи и кога би ја отворил рутата.

### 2. Податоци

- Користи го постојниот клиент `src/lib/supabase.ts` (`import { supabase } from '../../lib/supabase'`). Не создавај втор клиент.
- Земи ги записите преку `listAllUseCases()` од `src/features/manager/reviewApi.ts` (враќа `ReviewUseCase[]` со `author` и `department`) и оддели преку `listDepartments()` од `src/features/use-cases/useCasesApi.ts`. Ако ти треба друга форма, додај нова функција во истата API датотека. Таа:
  - користи `supabase.from('use_cases').select(...)` само со потребните колони;
  - фрла `new Error(error.message)` при грешка;
  - никогаш не праќа `status`/`manager_comment` од dashboard (картичките се само за читање).
- Вчитувај во `useEffect` со `cancelled` знаме, како во `ManagerReviewPage.tsx`, и држи `loading` и `error` состојби.
- Метриката пресметај ја со чиста функција, на пример во `src/features/manager/metrics.ts`:
  ```ts
  export function totalHoursSaved(cases: ReviewUseCase[]): number {
    return cases
      .filter((c) => c.status === 'In use')
      .reduce((sum, c) => sum + c.hours_saved_per_week, 0)
  }
  ```
  Користи ги типовите и константите од `src/types/useCase.ts` (`STATUSES`, `AI_TOOLS`, `ReviewUseCase`). Бројот ограничи го на реални статуси; `Rejected` не се брои во заштеда освен ако метриката експлицитно го бара тоа.
- Ако метриката бара агрегат што не може да се добие од клиентот (на пример огромен број редови), тоа е промена на шемата: напиши SQL миграција во `supabase/migrations/` (view со `security_invoker = true` или функција `SECURITY INVOKER`, за да важи RLS) и **прво објасни како ја штити приватноста**, според правилото од `CLAUDE.md`.

### 3. Картичка и стилови

- Користи ги постојните стилови од `src/index.css`: `.card`, `.card.extra-wide`, `.badge`, `.filters`, `.use-cases`, `.comment`, `.error`. Не додавај библиотеки за UI.
- Ако ги нема класите за мрежа од картички, додади ги еднаш во `src/index.css`, во истиот стил (бела површина, `border-radius: 0.5rem`, сива рамка `#e5e7eb`, сив текст `#6b7280` за ознаки):
  ```css
  .metric-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr)); gap: 1rem; margin: 1rem 0; }
  .metric-card { padding: 1rem; border: 1px solid #e5e7eb; border-radius: 0.5rem; }
  .metric-card .value { font-size: 1.75rem; font-weight: 600; }
  .metric-card .label { font-size: 0.8rem; color: #6b7280; }
  ```
- Картичката е мал компонент во `src/features/manager/MetricCard.tsx` (props: `label`, `value`, по желба `hint`) и се рендерира во `<div className="metric-grid">`. Текстовите се на македонски, како остатокот од апликацијата.
- Ако dashboard-от има филтри по оддел/статус, користи ги истите `select` елементи како во `ManagerReviewPage.tsx` и пресметај ја метриката врз филтрираните записи.
- Прикажи состојби за вчитување („Се вчитува…“), грешка (`<p className="error" role="alert">`) и празни податоци (на пример `0` или „—“).

## Проверка

```bash
npm run build
npm run lint
```

На Windows: `npm.cmd run build` и `npm.cmd run lint`.

Забелешка: без `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`, `src/lib/supabase.ts` фрла грешка при вчитување и bundler-от го отстранува апликацискиот код. За да потврдиш дека новиот код влегува во bundle-от, изврши build со привремени вредности (на пример `http://localhost:54321` и `dummy`), без да ги зачуваш во датотека. Потоа провери дека `dist/assets/*.js` ја содржи рутата `/manager/dashboard`.

## Не прави

- Не го менувај `status`/`manager_comment` од dashboard-от и не заобиколувај RLS.
- Не користи `service_role` и не додавај тајни во `VITE_*` променливи.
- Не ја сокривај картичката само со UI-проверка наместо `ManagerRoute`.
- Не прави рачни промени на шемата преку Dashboard без миграција.
