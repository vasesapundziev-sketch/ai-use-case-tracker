# AI Use-Case Tracker

Веб-апликација за евидентирање и следење на употреби на вештачка интелигенција (AI use-cases) по оддели во организацијата.

## Стек

- **Frontend:** React + Vite (TypeScript препорачливо)
- **Backend / база / auth:** Supabase (Postgres, Auth, Row Level Security)
- **Хостинг / deploy:** Netlify (статички build од Vite; без серверска логика на Netlify)

## Предложена структура на папки

```
/
├── CLAUDE.md
├── package.json
├── vite.config.ts
├── netlify.toml              # build команда и publish папка
├── .gitignore                # вклучува .env
├── .env.example              # само имиња на променливи, без вредности
├── public/
│   └── _redirects            # /* /index.html 200
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── components/           # повторливи UI компоненти
│   ├── pages/                # страници / рути
│   ├── features/             # логика по функционалност (use-cases, departments, auth)
│   ├── hooks/
│   ├── lib/
│   │   └── supabase.ts       # Supabase клиент
│   ├── types/                # типови (вклучително генерирани од Supabase)
│   └── styles/
└── supabase/
    ├── config.toml
    ├── migrations/           # SQL миграции (единствено место за промени на шемата)
    └── seed.sql
```

## Модел на податоци

### `departments`
| Колона | Тип | Забелешка |
|---|---|---|
| `id` | uuid, PK | `gen_random_uuid()` |
| `name` | text, unique, not null | име на оддел |
| `created_at` | timestamptz | default `now()` |

### `profiles`
Еден ред по корисник од `auth.users`.

| Колона | Тип | Забелешка |
|---|---|---|
| `id` | uuid, PK | FK → `auth.users(id)` on delete cascade |
| `full_name` | text, not null | се внесува при регистрација (`signUp` → `options.data.full_name`) |
| `email` | text | |
| `role` | text, not null | `CHECK (role IN ('employee','manager'))`, default `'employee'` |
| `department_id` | uuid | FK → `departments(id)` |
| `created_at` | timestamptz | default `now()` |

Секој нов профил добива `employee`. Улогата `manager` се доделува **рачно во Supabase Dashboard**, никогаш од апликацијата.

### `use_cases`
| Колона | Тип | Забелешка |
|---|---|---|
| `id` | uuid, PK | `gen_random_uuid()` |
| `user_id` | uuid, not null | FK → `profiles(id)`, default `auth.uid()`; автор на записот, не се менува |
| `title` | text, not null | |
| `problem` | text, not null | задолжително; `CHECK (length(btrim(problem)) > 0)` |
| `ai_tool` | text, not null | `CHECK (ai_tool IN ('ChatGPT','Claude','Copilot','Gemini','Other'))` |
| `hours_saved_per_week` | numeric, not null | `CHECK (hours_saved_per_week >= 0)`, default `0` |
| `status` | text, not null | `CHECK (status IN ('Idea','Testing','In use','Rejected'))`, default `'Idea'`; секој нов запис почнува со `'Idea'`; по креирањето го менува само менаџер (вклучително и на свој запис) |
| `manager_comment` | text | опционално; при креирање секогаш `NULL`; по креирањето го пишува само менаџер (вклучително и на свој запис) |
| `department_id` | uuid | FK → `departments(id)` |
| `created_at` | timestamptz | default `now()` |
| `updated_at` | timestamptz | default `now()`; се ажурира со тригер при секоја промена |

> Шемата е предлог; финалната верзија е онаа во `supabase/migrations/`.

## Безбедност: RLS и заштита на полиња

RLS е **вклучен на сите три табели** (`departments`, `profiles`, `use_cases`), со default-deny (без политика = без пристап). На `anon` се одзема пристапот (`REVOKE ALL ... FROM anon`).

### RLS политики

| Табела | Вработен (`employee`) | Менаџер (`manager`) |
|---|---|---|
| `departments` | SELECT за сите најавени корисници | SELECT; без запишување од клиент (одделите се во миграции/Dashboard) |
| `profiles` | SELECT и UPDATE само на својот ред; без INSERT/DELETE | SELECT на сите профили (имиња на автори) |
| `use_cases` | SELECT, INSERT, UPDATE и DELETE само на записи со `user_id = auth.uid()` (статус и коментар не може да менува, види подолу) | SELECT на сите записи (со `profiles.full_name` на авторот); INSERT, UPDATE и DELETE на свои записи; UPDATE на туѓи записи (само `status` и `manager_comment`); без DELETE на туѓи записи |

Улогата се проверува преку помошна функција `private.is_manager()` (`SECURITY DEFINER`, `STABLE`, `SET search_path = ''`) што чита од `profiles`. Така политиките на `profiles` не влегуваат во рекурзија.

### Како базата ги штити чувствителните полиња

RLS одлучува **кои редови** се достапни, но не може да ограничи **кои колони** се менуваат. Затоа заштитата е во `BEFORE INSERT OR UPDATE` тригер-функции (`SECURITY INVOKER`) што ги споредуваат `OLD` и `NEW`. Ако правилото е прекршено, фрлаат исклучок и промената се откажува. Работи и ако некој го заобиколи frontend и директно го повика API-то.

1. **`profiles.role`** (тригер на `profiles`):
   - при UPDATE, ако `NEW.role IS DISTINCT FROM OLD.role` и повикот доаѓа од најавен корисник (`auth.uid() IS NOT NULL`), се фрла исклучок. Тоа важи и за менаџерите, па улогата се менува само од Dashboard/SQL editor, каде што нема JWT на корисник (`auth.uid() IS NULL`);
   - `id` и `email` исто така не можат да се менуваат од клиентот;
   - при креирање профил (тригер `AFTER INSERT ON auth.users`, `private.handle_new_user()`, `SECURITY DEFINER`) улогата е секогаш цврсто `'employee'`, а `full_name` се чита од `raw_user_meta_data`. Улогата од метаподатоците се игнорира.
2. **`use_cases.status` и `manager_comment`** (тригер на `use_cases`):
   - при INSERT, за **сите** (вработени и менаџери): ако `status <> 'Idea'` или `manager_comment IS NOT NULL` → исклучок. Секој нов запис почнува како `Idea` со `manager_comment = NULL`;
   - при UPDATE: ако `private.is_manager()` не е точно, а `status` или `manager_comment` се разликуваат од `OLD` → исклучок;
   - по креирањето, `status` и `manager_comment` ги менува само менаџер, вклучително и на свој запис (менаџерот може да го одобри/одбие и сопствениот запис).
3. **Менаџер на туѓ запис:** при UPDATE (кога `OLD.user_id IS DISTINCT FROM auth.uid()`) се дозволени промени само на `status` и `manager_comment`. Ако се смени која било друга колона (`title`, `problem`, `ai_tool`, `hours_saved_per_week`, `department_id`, `user_id`, `created_at`) → исклучок. На свој запис менаџерот може да ги менува и останатите полиња, како секој вработен.
4. **Непроменливост:** `user_id` и `created_at` не се менуваат од никого од клиентот.
5. **Бришење:** вработен и менаџер можат да бришат само свои записи (RLS политика `DELETE` со `user_id = auth.uid()`; на `authenticated` му се дава `DELETE` привилегија на `use_cases`). Никој не може да брише туѓ запис, ни менаџерот.
6. **`updated_at`:** посебен `BEFORE UPDATE` тригер секогаш поставува `NEW.updated_at = now()`, независно од тоа што го испраќа клиентот.

Приемни тестови (пишуваат се како SQL тестови или рачна проверка по миграцијата): вработен не може да вметне запис со `status = 'Testing'` или `manager_comment` различен од `NULL`, да смени статус/коментар на свој запис или да си постави `role = 'manager'`; ниту менаџер не може да вметне запис со `status <> 'Idea'` или коментар; менаџер гледа сите записи со имиња на автори, на туѓ запис може да смени само статус и коментар, а на свој запис може да смени статус и коментар; вработен и менаџер можат да избришат свој запис, но не и туѓ.

## Правила и конвенции

- **Нови корисници се вработени:** секој што ќе се регистрира добива профил со `role = 'employee'` преку тригер на `auth.users`. `manager` се доделува рачно во Supabase Dashboard, никогаш од клиентот.
- **Дозволите се спроведуваат во Supabase:** RLS и тригерите (погоре) се изворот на вистината. Не се потпирај на скривање на UI елементи или на проверки во React.
- **Миграции:** секоја промена на шемата, RLS политиките, функциите и тригерите се пишува како SQL миграција во `supabase/migrations/`. Не прави рачни промени на шемата преку Dashboard без соодветна миграција (единствен исклучок е доделувањето на улогата `manager`, што е податок, не шема). Пред секоја миграција што ги допира политиките или заштитата на полиња, прво се објаснува како функцијата/тригерот ги штити полињата.
- **Git работен тек:** секоја функционалност се работи во своја Git гранка (на пр. `feature/use-case-list`) и се спојува преку pull request. Без директни commit-и на `main`.
- **Тајни:**
  - `.env` е во `.gitignore` и никогаш не се commit-ира. `.env.example` содржи само имиња на променливите (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), без вредности.
  - Frontend-от користи само `anon` клучот.
  - Клучот `service_role` се чува надвор од frontend кодот, надвор од GitHub и надвор од Netlify (ниту како environment variable). Не се користи ниту во `VITE_*` променливи, бидејќи тие се вградуваат во јавниот bundle.

## Команди

```bash
# Инсталација на зависности
npm install

# Локално стартување (Vite dev сервер, по подразбирање http://localhost:5173)
npm run dev

# Production build (излез во dist/)
npm run build

# Преглед на production build локално
npm run preview

# Локален Supabase (потребни се Supabase CLI и Docker)
supabase start
supabase migration new <име>   # нова миграција во supabase/migrations/
supabase db reset              # повторно примени ги сите миграции + seed
supabase stop
```

## Deploy

Netlify го извршува `npm run build` и го сервира `dist/`. SPA рутирањето се решава со `public/_redirects`, кој Vite го копира во `dist/`:

```
/* /index.html 200
```

Во Netlify се поставуваат `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`. За предавање, `VITE_DEMO_MANAGER_PASSWORD` е јавната лозинка само на посебната сметка `demo-manager@example.com` и се прикажува на страницата за најава. Таа се внесува во Netlify откако ќе се примени миграцијата за ограничено читање на `profiles`. Клучот `service_role` се чува надвор од frontend, GitHub и Netlify.
