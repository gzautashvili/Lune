# Lune web

Angular frontend for Lune, a French bistro in Tbilisi. The backend is `../LUNE_API` (ASP.NET Core, see its CLAUDE.md for the domain rules). Designs are in Figma: https://www.figma.com/design/8rdwmNE3G0lxqQYIUH1DPA (pages: Cover, Design system, Guest — desktop & phone, Host, Manager).

Areas: **guest** (public: home, menu, booking in 3 steps, my booking by code, reviews), **staff** (host and manager: login, day sheet, walk-in, tables) and **manager** (menu, tables, settings, staff accounts).

## Commands

```bash
npm start            # ng serve on http://localhost:4200, /api is proxied to the API on http://localhost:5188
npm run build
npm test             # Vitest
npm run lint         # angular-eslint
npm run format       # Prettier (+ Tailwind class sorting)
npm run api:types    # regenerate src/app/core/api/schema.d.ts from the running API's OpenAPI document
```

## Stack

Angular 22 (standalone, zoneless, OnPush by default, signals), Signal Forms, Tailwind CSS 4, Spartan UI (helm components generated into `libs/ui`, imported as `@spartan-ng/helm/<name>`), Lucide icons via `@ng-icons/lucide`, fonts from Fontsource (DM Sans, Playfair Display). Browser-only (no SSR).

## Layout

```
src/app/
  core/       singletons: api (generated schema + type aliases), auth (service, interceptor, guards), http (ProblemDetails helpers)
  shared/     reusable Lune components and pipes (table tile, dish card, status badge, ...)
  layout/     GuestLayout (header) and StaffLayout (sidebar)
  features/   guest/, staff/, manager/ — one folder per page, each area has its own *.routes.ts
libs/ui/      Spartan helm components (add more with `npx ng g @spartan-ng/cli:ui <name>`)
```

Path aliases: `@core/*`, `@shared/*`, `@layout/*`, `@features/*`.

## Conventions

- File names follow the 2025 style guide (`login.ts`, `login.html`, class `Login`, no `.component` suffix). Page components are `export default` so routes use `loadComponent: () => import('./x/x')`.
- Every page is lazy-loaded. Route files `export default [...] satisfies Routes`. Every route has a `title`.
- API types come from `core/api/schema.d.ts` (generated, never edit by hand). Add readable aliases in `core/api/api.types.ts`.
- API calls use relative URLs (`/api/...`). Reads use `httpResource`; commands use `HttpClient` (with `firstValueFrom` when awaited).
- API errors are `ProblemDetails` (`ValidationProblemDetails` with `errors` for 400). Use `toProblemDetails` / `problemMessage` from `core/http`.
- Auth: only staff log in. The JWT is kept in `localStorage`; `AuthService` exposes `user`, `isLoggedIn`, `isManager` as signals. Guards are `canMatch` functions (`staffGuard`, `managerGuard`, `guestOnlyGuard`). A 401 on an authenticated request logs out.
- Guests use their booking code (`LN-XXXX`) for "my booking" and reviews — never an account.
- Times: the API works in UTC. Display times in the browser's timezone (`date:'HH:mm'`, helpers in `core/time/local-time.ts`) and send UTC ISO strings (`2026-12-05T20:00:00Z`). Day strings (`YYYY-MM-DD`) are local days.
- Prices are shown with `$`.
- Theme tokens live in `src/styles.css` (Figma colours): shadcn tokens plus `wine`, `brass`, `status-*` and `table-*` colours (`text-wine`, `bg-status-seated`, `bg-table-free`, ...). Headings use `font-serif` (Playfair), body `font-sans` (DM Sans).
- Icons: `NgIcon` + `provideIcons({ lucideX })` in the component that uses them; decorative icons get `aria-hidden="true"`.

## Angular best practices

You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly. `OnPush` is the default in Angular v22+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

## Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`
- Use `computed()` for derived state
- Use `linkedSignal()` for state derived from multiple reactive sources that must stay synchronized
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ and provide signal-based state, type-safe field access, and schema-based validation
- When not using Signal Forms, prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- Do NOT import `CommonModule`, import only the directives and pipes the template uses, such as `AsyncPipe` or `DatePipe`
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton services (Angular v22+)
- Use the `inject()` function instead of constructor injection
