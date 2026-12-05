# Lune API

Backend of **Lune**, a fictional French bistro in Tbilisi: classic French cuisine (soups, starters, mains, desserts, wine), one dining room, open every day (12:00–23:00 by default).

Like most sit-down restaurants, Lune's website doesn't sell food online and takes no payments. It exists for three things: **the menu, table bookings, and feedback after a visit.** Guests don't need an account: a booking returns a **booking code** (for example `LN-4K7Q`) that the guest uses to see, change or cancel the booking and, after the visit, to review it. Only staff log in.

This is the example project of the IT Academy STEP Backend track. This repository is the **base**: a complete restaurant API without AI, in the state a project is at the end of the ASP.NET course. The AI module adds its features on top of it, and those features call the same services the endpoints use.

**Stack:** .NET 10 · ASP.NET Core Web API (controllers) · EF Core 10 + PostgreSQL 17 (Npgsql) · FluentValidation · JWT · Argon2 · MailKit · OpenAPI + Swagger UI

## Run it

Requirements: .NET 10 SDK, Docker, and the EF Core tool (`dotnet tool install --global dotnet-ef`).

```bash
docker compose up -d            # PostgreSQL on localhost:5436 (db "lune", postgres/postgres)
dotnet ef database update       # creates the schema and seeds demo data
dotnet run --launch-profile http
```

Open **http://localhost:5188/swagger**. The page starts with an overview (roles, login, time format, errors); every endpoint says who can call it and when it returns each error. To call protected endpoints (marked with a lock): `POST /api/auth/login`, copy `accessToken`, click **Authorize** and paste it. The token is kept after a page refresh.

**Fresh demo data.** Bookings and reviews are seeded relative to the day the database is created (past visits, busy evenings in the coming week). To reseed:

```bash
dotnet ef database drop -f
dotnet ef database update
```

### Seeded accounts

| Role | Email | Password |
|---|---|---|
| Manager | `manager@lune.ge` | `Manager123!` |
| Host | `davit.host@lune.ge` | `Host123!` |
| Host | `salome.host@lune.ge` | `Host123!` |

There are no guest accounts. Seeded bookings have fixed codes to try the guest flow: `LN-L4TQ` (in 3 days, can be changed or cancelled), `LN-G5FW` (tomorrow, too late for the guest to change), `LN-W2LK` (a completed visit that can still be reviewed). All codes are in `Persistence/Seeding/BookingSeeder.cs`.

### Email

Guests get an HTML email when they book, when their booking is changed or cancelled (by them or by staff) and, after a completed visit, an invite to review it. Walk-ins have no email and get nothing. The emails are sent while the request runs, and their design and text are in `Infrastructure/Email/Templates/` (one shared layout, one file per email). Links in them point to the website at `Email:WebUrl` (`http://localhost:4200`).

Email goes through a shared Gmail account configured in `appsettings.json` (`Email` section, Gmail app password). To use your own account, override it with user secrets:

```bash
dotnet user-secrets set "Email:UserName" "you@gmail.com"
dotnet user-secrets set "Email:SenderEmail" "you@gmail.com"
dotnet user-secrets set "Email:Password" "your-app-password"
```

If sending fails, the request still succeeds and a warning is written to the console log. "The SMTP server has unexpectedly disconnected" means Gmail rejected the app password.

## Roles

- **Guest** (no account) browses the menu, checks free times, books a table with name, phone and email and gets a booking code, then with the code sees, changes or cancels the booking and reviews the visit.
- **Host** (staff at the door) sees the day's bookings, seats walk-ins and marks bookings as Seated, Completed or No-show.
- **Manager** (staff) does everything a host does, and manages the menu, tables and restaurant settings (including opening hours), and creates host accounts.

## Features

All times are UTC: opening hours, "today", requests and responses, for example `2026-12-05T20:00:00Z`. Booking rule values come from the restaurant settings in the database.

### Auth (staff): `/api/auth`
Login returns a JWT. Also `GET me` and `change-password` (current + new).

### Staff (manager): `/api/staff`
List staff and create a host account with a password. No deactivation or delete.

### Restaurant: `/api/restaurant`, `/api/manager/settings`
- **Settings** (one row in the database): name, address, phone, email, opening hours (the same every day) and the booking policy — booking duration, time step, how far ahead (minimum minutes, maximum days), maximum party size and the change/cancel deadline. `GET /api/restaurant` is public so the website can show "up to 10 guests", "2 hours", "change up to 24 h before". The manager changes them with `PUT /api/manager/settings` without a deploy. New values apply to new bookings and changes only; existing bookings keep what they were confirmed with.
- The guest-facing house rules (children welcome, small dogs welcome, allergies in the note) are not in the API. They are in the restaurant's rules document, which the AI module uses as its source.

### Menu: `/api/products`, `/api/categories`, `/api/allergens`
22 French dishes and wines in 5 categories, with photos, descriptions, vegetarian/vegan flags and allergens. The menu is public. Filters: category, vegetarian, vegan, exclude allergens, name search. Dishes marked "not available today" are shown with `isAvailable: false`. The manager manages dishes and categories.

### Tables and bookings: `/api/tables`, `/api/bookings`
- A booking is for 1–10 guests and holds the table for 2 hours. Bookings start every 30 minutes from opening time (the opening time must fall on that step, for example 12:00 or 12:30) and must end by closing, at least 1 hour and at most 30 days ahead. (These are the default settings.)
- Guests pick their table. `GET /api/bookings/availability?date=&guests=` lists free start times; `GET /api/bookings/tables?startsAt=&guests=` returns the floor plan for that time: every table with its position (`positionX`, `positionY` on a grid) and `status` (`Free`, `Booked`, `TooSmall`, `TooBig`, `Closed`, or `Yours`). The guest books a free table with its `tableId`. When a guest changes a booking, both endpoints take `exceptBookingId`, so the booking doesn't block itself and its table shows as `Yours`. A table fits a party when it has enough seats and at most 2 empty seats, so a couple can't take the 10-seat table; a taken table returns 409.
- **No double booking:** before saving, the service checks that no active booking on the table overlaps the time; a taken table returns 409. (There is no database constraint, so two guests booking the same table in the very same moment is not handled; fine for a teaching project with a few users.)
- Guests book with name, phone, email, an optional occasion (Birthday, Anniversary, Business) and a note ("high chair", "nut allergy"), and get `{ id, code }`. With the code (`/api/bookings/code/{code}`) they see the booking and change (time, guests, table) or cancel it up to 24 hours before. A change checks all rules again for the chosen table.
- Hosts get the day sheet and seat **walk-ins** (the host picks the table; created as Seated). A guest who calls is booked through the same online endpoint. Staff can change or cancel any booking before it starts.
- Status flow: `Confirmed → Seated → Completed`, `Confirmed → NoShow`, `Confirmed → Cancelled`. Walk-ins start as `Seated`. Source: `Online` or `WalkIn`.
- Tables: hosts and the manager see the list (hosts pick a table for walk-ins); only the manager adds, edits (number, seats, floor plan position) and deactivates them (for example for repairs). No delete; a table with upcoming bookings (or guests seated there now) can't be deactivated or made smaller than them.
- Rate limits per minute (per user when logged in, otherwise per IP): 120 reads, 30 writes, and 10 for login, password change, booking and the booking-code and review endpoints. Over the limit the API returns 429 with `Retry-After`.

### Reviews: `/api/reviews`
After a completed visit, the guest reviews it with the booking code once (rating 1–5 and text, within 30 days). Reviews and the rating summary are public.

## Known simplifications

Real systems have these; Lune leaves them out on purpose:
- The booking duration is the same for every party (real systems vary it by party size).
- One booking = one table (no combining tables for big groups).
- No SMS and no reminder emails before the visit (that would need a background job).
- No waitlist, no deposits for no-shows.

## Response conventions

| Action | Response |
|---|---|
| Read | 200 with data |
| Create | 201 with the new id |
| Update, delete, status change | 204 |
| Invalid input | 400 `ValidationProblemDetails` |
| Not logged in / wrong role | 401 / 403 |
| Not found (including a wrong booking code) | 404 |
| Business rule violated (table taken, wrong status, too late to change) | 409 `ProblemDetails` with a readable message |

## Project structure

```
Controllers/     one controller per feature: validate → call the service → map the result
Services/        application services: load entities, call their methods, check rules that need queries, save (one per feature)
Contracts/       request and response records, per feature
Validators/      FluentValidation validators (request shape only)
Domain/          the core model: Entities/ (rich entities with their business rules), Enums/, Results/ (Result pattern)
Persistence/     DataContext, entity configurations, migrations, seeders
Infrastructure/  technical services by concern: Auth (JWT tokens), Email (SMTP)
Extensions/      DI registration, auth and policies, rate limits, API docs (OpenAPI + Swagger UI), middleware pipeline, result mapping
```

Business rules live in the domain model (rich entities such as `Booking.Seat`, `Booking.Cancel`, `Settings.CheckBooking`) and, when they need the database, in services; never in controllers or validators. Any caller (an endpoint today, an AI tool later) goes through the services and gets the same behaviour. `CLAUDE.md` describes the coding conventions in detail.
