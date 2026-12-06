# Lune

Lune is a fictional French bistro in Tbilisi with one dining room. This repository holds its website: a backend API and an Angular frontend. The website shows the menu, takes table bookings and collects reviews after a visit. It doesn't sell food or take payments.

It is the teaching project for IT Academy STEP's Backend track. The **API is for students**, so it stays simple and readable, with no unnecessary abstractions. A later AI Engineering module adds AI features on top of it. The **web app is not for students**, so it can use the latest Angular and best practices freely.

## Repository

```
Lune/
  LUNE_API/   ASP.NET Core Web API, .NET 10, PostgreSQL (EF Core). Read LUNE_API/CLAUDE.md before working there.
  LUNE_WEB/   Angular 22 + Tailwind 4 + Spartan UI. Read LUNE_WEB/CLAUDE.md before working there.
```

Each project has its own `CLAUDE.md` with its commands, structure and conventions. This file covers only what connects them.

Designs are in Figma: https://www.figma.com/design/8rdwmNE3G0lxqQYIUH1DPA. It has 5 pages:
- Cover: the file cover.
- Design system: tokens and components.
- Guest — desktop & phone: each screen shows desktop on the left and phone on the right.
- Host
- Manager

Each page starts with a "Read me" block. Every flow or screen has its own numbered section (`3 · Book a table`). Screens in a section go left to right in flow order, with their URL under the name. The other states of a screen (loading, empty, dialogs, errors) sit under it, labelled STATES.

## Run everything locally

```bash
cd LUNE_API && docker compose up -d && dotnet run --launch-profile http   # API on http://localhost:5188, Swagger at /swagger
cd LUNE_WEB && npm start                                                   # web on http://localhost:4200, /api is proxied to the API
```

`dotnet` may not be on PATH. If not, use `~/.dotnet/dotnet`.

Logins (staff only, guests have no accounts): manager `manager@lune.ge` / `Manager123!`; hosts `davit.host@lune.ge`, `salome.host@lune.ge` / `Host123!`. Seeded booking codes: `LN-G5FW` (tomorrow), `LN-W2LK` (completed walk-in, can be reviewed).

## How the two projects connect

- **The API is the source of truth.** The domain rules (opening hours, booking policy, table rules, the review window) live in the API and in its `Settings` row. The web shows them and never re-implements them. The web may check the shape of input (required, lengths, formats) for quick feedback; the API checks again.
- **Types are generated.** `LUNE_WEB/src/app/core/api/schema.d.ts` is generated from the API's OpenAPI document (`/openapi/v1.json`) with `npm run api:types` while the API is running. After changing a contract in `LUNE_API/Contracts`, regenerate it. Never edit it by hand.
- **Errors** are always `ProblemDetails` (`ValidationProblemDetails` with `errors` for 400). The web reads them through `core/http/problem-details.ts`.
- **Auth.** Only staff log in, with a JWT whose claims are `sub`, `email`, `name` and `role` (`Host` | `Manager`). Guests are identified by their booking code (`LN-` plus 4 characters).
- **Time.** The API and the database work in UTC, and requests send UTC ISO strings (`2026-12-05T20:00:00Z`). The web shows times in the browser's timezone and converts the opening hours in Settings between local time and UTC. Emails and API error messages still show UTC times.
- **JSON.** Enums are sent as strings (`"Confirmed"`), numbers as numbers.
- **Prices** are shown with `$`.
- **Emails** to guests link to the web (`/my-booking?code=`, `/reviews?code=`, `/book`; base URL in the API's `Email:WebUrl`). Keep those routes and the `code` query parameter working.
- **Not part of the system:** guest accounts, online ordering, cart, delivery, payments, waitlist, deposits, SMS.

## Working with the user

- When the user asks a question, answer it. Change code only when they ask for a change.
- Don't commit, push or open pull requests unless asked.
- Never create, edit or run EF Core migrations or `dotnet ef database update/drop`. Migrations are the user's job, and they know when one is needed.
- When a change in one project affects the other (a contract, a rule, a route), say so, and update both when asked.
