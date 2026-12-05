# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

LUNE_API is the backend of "Lune", a fictional French bistro in Tbilisi (one dining room). The website does not sell food and takes no payments; it is for the menu, table bookings and feedback after a visit. Roles: Guest (no account: sees the menu, books a table and gets a booking code, sees/changes/cancels the booking and reviews the visit with that code), Host (staff at the door: day sheet, walk-ins, seating) and Manager (staff: menu, tables, restaurant settings including opening hours, host accounts; can also do everything a host does). It is the teaching project for IT Academy STEP's Backend track — this repo is the "base" (a complete, realistic API with no AI); an AI Engineering module will later add AI features on top that call the same services the endpoints use.

ASP.NET Core Web API, .NET 10, single project (no test project), PostgreSQL via EF Core (Npgsql). Code, names, data and docs are in English. Keep it realistic and simple — no demo-only endpoints, no unnecessary abstractions. Features: staff auth (login, change password), host accounts, restaurant settings (with opening hours), menu, tables & bookings, public reviews. Not part of the system: guest accounts, online ordering, cart, delivery, payments, waitlist, deposits, SMS. Guests get booking emails (see Emails). `README.md` describes the features and rules for lecturers.

## Commands

```bash
docker compose up -d                  # Postgres 17 (db "lune", postgres/postgres; host port in compose.yml must match appsettings.json)
dotnet build                          # solution file is LUNE_API.slnx
dotnet run --launch-profile http      # http://localhost:5188, Swagger UI at /swagger
dotnet ef migrations add <Name> -o Persistence/Migrations
dotnet ef database update             # also runs the seeders
```

- `dotnet-ef` is a global tool (no tool manifest). Always pass `-o Persistence/Migrations`.
- `appsettings.json` holds infrastructure only (connection string, JWT, SMTP and the web URL used in email links). Restaurant info and the booking policy live in the database (`Settings`).
- Email goes through a shared Gmail account for lectures; its credentials are intentionally in `appsettings.json` (`Password` is a Gmail app password; `SenderEmail` must equal `UserName`). A lecturer can override them with `dotnet user-secrets set "Email:Password" ...`.
- If sending fails with "The SMTP server has unexpectedly disconnected", Gmail rejected the login (535) — the app password is wrong or was revoked.
- The JWT signing key for development is in `appsettings.Development.json`.
- Seed data is created by `dotnet ef database update` (only into empty tables). Booking and review dates are relative to the day the database is seeded, so recreate the database (`dotnet ef database drop -f` + `database update`) to get fresh demo data. Seeded bookings have fixed codes (`LN-G5FW` tomorrow, `LN-L4TQ` in 3 days, `LN-W2LK` a completed walk-in without a review, ...; see `BookingSeeder`).
- Seeded logins: manager `manager@lune.ge` / `Manager123!`; hosts `davit.host@lune.ge`, `salome.host@lune.ge` / `Host123!`. There are no guest accounts.

## Project layout

```
Domain/Entities/     Entity base class (Guid Id, CreatedAt, UpdatedAt) + rich entities with their rules: User, Settings, Category, Allergen, Product, Table, Booking, Review
Domain/Enums/        BookingSource, BookingStatus, Occasion, UserRole
Domain/Results/      Result, Result<T>, Error, ErrorType
Infrastructure/Auth/    TokenService, JwtOptions
Infrastructure/Email/   EmailSender, EmailOptions, EmailTemplates + Templates/ (HTML)
Contracts/<Feature>/ request/response records (Contracts/Common: PagedResponse<T>)
Validators/<Feature>/ FluentValidation validators, one per request
Controllers/         MVC controllers, one per feature
Services/            application services, flat (AuthService, ...): load, call the entity, save
Persistence/         DataContext, Configurations/ (one folder), Migrations/, Seeding/
Extensions/          AddServices, AddAuth, AddRateLimits, AddDocumentation/UseDocumentation (OpenAPI + Swagger UI), UseApplication, ResultExtensions
```

Namespaces follow folders (`LUNE_API.Domain.Entities`, `LUNE_API.Validators.Auth`), file-scoped. `Domain/` holds only the core model (no EF, ASP.NET or HTTP); `Infrastructure/` holds technical services grouped by concern (each with its own options class).

## Architecture & conventions

**Wiring.** `Program.cs` only calls `AddServices(config)` and `UseApplication()`. Register DI in `ServiceExtensions.AddServices`; auth (JWT, authorization policies, `TokenService`, `GetUserId()`) lives in `AuthExtensions.AddAuth`, rate limiting in `RateLimitExtensions.AddRateLimits`. Middleware order is in `ApplicationExtensions` (`UseRateLimiter` comes after `UseAuthentication`, so limits can be per user).

**Rich domain model (DDD-style).** Rules about one entity live in the entity; rules that need the database live in the service. Controllers validate input, call one service method, and map the result. Services never touch `HttpContext` — the controller passes `User.GetUserId()` in as a `Guid userId`. This is so future AI tools can call the same service methods. No repositories, no domain events: services use `DataContext` directly.

**Services**
- Concrete `sealed` classes, no interfaces, registered as scoped in `AddServices`.
- Primary constructor; inject `DataContext` as `db`. Parameter names: `req` for requests, `ct` for `CancellationToken`.
- Return `Result<T>` (or `Result` when there is nothing to return). Implicit conversions let you `return value;` or `return Error.NotFound("...");`.
- `ErrorType` → HTTP: NotFound 404, Validation 400, Conflict 409, Unauthorized 401, Forbidden 403.
- A service loads what it needs, calls entity methods (which return `Result`) and saves. It keeps only the rules that need queries: availability and table assignment, overlaps, uniqueness (names, emails, booking codes, one review per booking), "has upcoming bookings". Never in validators.
- Use concrete collection types (`List<T>`, arrays) as `Result<T>` values — implicit conversions don't work from interface types.
- Reads project to the response in the query (`.Select(ToResponse)` with a `static readonly Expression<Func<TEntity, TResponse>>`), never load entities with `Include` and map in memory. Use `x.HasValue ? x.Value... : null` instead of `?.` inside expressions. Load tracked entities only when you're going to change them.

**Validation**
- FluentValidation, one `AbstractValidator<TRequest>` per request in `Validators/<Feature>/`, named after the request without `Request` (`ChangePasswordRequest` → `ChangePasswordValidator`). Validators check request shape only (required, lengths, formats, ranges) — no database calls.
- Validation is manual: inject `IValidator<TRequest>` as an action parameter (no `[FromServices]`; `[ApiController]` infers it) and call `ValidateAsync`.

**Controllers**
- `[ApiController]`, `[Route("api/<feature>")]`, `[Produces("application/json")]`, primary constructor with the service. No base controller class.
- Actions return `Task<ActionResult>`. Every action has `[EndpointSummary]` (a full short sentence of what it does, for example "Book a table and get a booking code") and `[EndpointDescription]` (what it does, the rules, and when it returns 400, 404 or 409) — not XML comments. Don't write the role: `DocumentationExtensions` prefixes the summary with `[Public]`, `[Logged in]`, `[Host, Manager]` or `[Manager]` and the description with an **Access** line, read from `[Authorize]` and `[EnableRateLimiting]`.
- Document only the action's own responses with `[ProducesResponseType<T>(...)]` / `[ProducesResponseType(...)]` (200/201/204, 400, 404, 409). `DocumentationExtensions` adds the rest from endpoint metadata: the Bearer lock, 401 for `[Authorize]`, 403 when a policy is set, the rate limit line, and 429 and 500 everywhere. It also sorts responses by status code, gives 400/404/409 readable descriptions, and points every error response to one shared schema (`ValidationProblemDetails` for 400, `ProblemDetails` for the rest); Swagger UI shows them as collapsed models. Don't write those by hand (login's own 401 for a wrong password is the exception).
- No `[Description]` attributes on contracts or action parameters; endpoint docs come from `[EndpointSummary]` and `[EndpointDescription]` only.
- Map results with the `ControllerBase` extensions in `ResultExtensions`: `this.ToOk(result)` (200), `this.ToNoContent(result)` (204), `this.ToCreated(result)` (201), `this.ToValidationProblem(validation)` (400). All errors are `ProblemDetails`.
- Response rules: create → 201 with only the new id (`Result<Guid>`), no `Location` header — except bookings, which return `{ id, code }` because the guest needs the code; update → 204; delete → 204; status changes and other commands → 204. Reads return data (200).

```csharp
public async Task<ActionResult> Login(LoginRequest req, IValidator<LoginRequest> validator, CancellationToken ct)
{
    var validation = await validator.ValidateAsync(req, ct);
    if (!validation.IsValid) return this.ToValidationProblem(validation);

    var result = await authService.LoginAsync(req, ct);
    return this.ToOk(result);
}
```

**Entities & EF Core**
- Every entity inherits `Entity`. `DataContext.SaveChangesAsync` updates `UpdatedAt`; only async `SaveChangesAsync` is used.
- Property order: scalar properties first, relationships at the bottom, each preceded by a `// Relationship with X (one to many)` comment.
- One `IEntityTypeConfiguration<T>` per entity in `Persistence/Configurations/`. No check constraints — validate in the app.
- Enums are stored as strings (convention in `DataContext`) and serialized as strings in JSON.
- Don't initialize reference navigations (`= new()`); use `= null!` and create related entities explicitly.
- Entities are rich: every property has a `private set` (`Id` is `protected init`), a private parameterless constructor for EF, and a static factory (`Booking.CreateOnline`, `Table.Create`, ...). State changes go through methods (`booking.Seat(now)`, `booking.Cancel(settings, isStaff, now)`, `product.SetAvailable(...)`, `user.ChangePassword(...)`). Methods that can fail return `Result`/`Result<T>`; plain setters-with-a-name return `void`.
- Collection navigations are read-only: `private readonly List<T> _items = []` plus `public IReadOnlyCollection<T> Items => _items` (EF finds the backing field by convention). Put the field directly above its property, under the relationship comment, with no blank line between them.
- Entities get "now" as a `DateTimeOffset now` parameter instead of reading the clock, and the booking policy as the `Settings` entity (loaded with `AsNoTracking()`).
- `Domain/` may use plain libraries (Argon2 for passwords in `User`), but no EF, ASP.NET or HTTP.
- `DataContext` sets `CreatedAt` (only when it is still default) and `UpdatedAt`. Seeders that need past dates set them with `entry.Property(e => e.CreatedAt).CurrentValue`.
- Seeders build data through the factories and methods, passing a past `now`, so seed data obeys the same rules (`BookingSeeder` seats, completes, cancels bookings through `Booking`).
- Seeders run through `UseSeeding`/`UseAsyncSeeding` and only insert into empty tables, in dependency order in `DatabaseSeeder`.

**Auth**
- Only staff have accounts. Guests are anonymous and identified by the booking code (`LN-` + 4 characters without 0/O/1/I, unique, case-insensitive on input).
- JWT bearer (`MapInboundClaims = false`); claims `sub` (user id), `email`, `name`, `role`. Read the user id with `User.GetUserId()`.
- Roles (`UserRole`): `Host`, `Manager`. Policies in `AuthExtensions`: `StaffPolicy` (Host or Manager) and `ManagerPolicy`, used as `[Authorize(Policy = AuthExtensions.StaffPolicy)]`.
- The manager lists staff and creates host accounts with a password (`/api/staff`); staff change their own password (current + new). No password reset by email, no deactivation, no delete.
- Passwords are hashed with Argon2id (`Isopoh.Cryptography.Argon2`, `Argon2.Hash` / `Argon2.Verify`).
- Rate limits (`RateLimitExtensions`, sliding window of 1 minute in 6 segments of 10 seconds, per user id when logged in, otherwise per IP): a global limiter covers every request, **read** (GET) 120/min and **write** (POST/PUT/PATCH/DELETE) 30/min; the **strict** policy (10/min) is added with `[EnableRateLimiting(RateLimitExtensions.StrictPolicy)]` on endpoints that can be abused: login, change password, booking create and the booking-code endpoints, review create. Over the limit → 429 `ProblemDetails` with `Retry-After: 10` (one segment; the sliding limiter gives no exact time).

**Time**
- Everything is UTC: the database, the rules (opening hours, "today", time steps, day sheets) and the responses. There are no time zone conversions.
- Use `DateTimeOffset` (never `DateTime`) in entities and contracts, and `DateTimeOffset.UtcNow` for "now".
- Requests take `DateTimeOffset` in UTC (`2026-12-05T20:00:00Z`); responses return UTC.

**Domain rules** (in the entities, or in services when they need queries; the numbers come from `Settings`)
- Settings: one `Settings` row (seeded): info (Name, Address, Phone, Email), opening hours (OpensAt, ClosesAt) and booking policy (BookingDurationMinutes, BookingIntervalMinutes, MinMinutesAhead, MaxDaysAhead, MaxGuests, ChangeDeadlineHours), plus UpdatedAt. `GET /api/restaurant` is public; `PUT /api/manager/settings` is manager only. New values apply only to new bookings and changes — existing bookings keep their stored `EndsAt`.
- Guest-facing rules in prose (children, dogs, allergies) are not in the API: they live in the restaurant's rules document, which the AI module uploads for RAG. Don't add a `Rules` field. There is no terrace and no private room.
- Opening hours: `Settings.OpensAt`/`ClosesAt` in UTC, the same every day (default 12:00–23:00). There is no weekly schedule, no closed day and no one-off closures; `OpensAt` must fall on the booking interval (12:00 or 12:30 for 30 minutes); `ClosesAt` must be after `OpensAt` and leave room for one booking.
- Bookings (defaults): 2 hours, start every 30 min from opening until closing minus the duration, 1 hour to 30 days ahead, 1–10 guests. The guest picks the table on a floor plan (`GET /api/bookings/tables?startsAt=&guests=` returns every table with `PositionX`/`PositionY` and a `Status`: `Free`, `Booked`, `TooSmall`, `TooBig`, `Closed`, or `Yours` for the booking sent as `exceptBookingId` when changing) and books it with `tableId`; nothing is assigned automatically. A bookable table is active, has at least as many seats as guests and at most `Table.MaxEmptySeats` (2) empty seats (`Table.CanBook`); walk-ins only need enough seats (`Table.CanSeat`). A taken table returns 409.
- Every booking has a unique `Code` and stores `GuestName`/`GuestPhone`; `GuestEmail` is required online and absent for walk-ins. `Source` is `Online` (the guest booked, also when a host books for a caller) or `WalkIn`. `Occasion` defaults to `None` (or Birthday, Anniversary, Business); `Note` is optional.
- Status flow: `Confirmed → Seated → Completed`, `Confirmed → NoShow` (after start), `Confirmed → Cancelled`. Walk-ins are created `Seated` at the table the host picks, starting now. Completing a visit early sets `EndsAt` to now, which frees the table.
- Changing (time, guests, table) re-checks every rule for the table sent in the request (the same one to keep it). Guests change or cancel with the code (`/api/bookings/code/{code}`) up to `ChangeDeadlineHours` before; staff use the id and can do it any time before the start.
- No double booking: active bookings (`Confirmed`, `Seated`) on one table can't overlap. `BookingService.CheckTableFreeAsync` checks it in C# before saving (409 with the taken time). There is no database constraint for it: the project has only a few users at a time, so two people booking the same table in the same moment is not handled.
- Tables: staff can list them (hosts need them for walk-ins); only the manager adds, changes or closes them. Each table has a floor plan position (`PositionX`, `PositionY`: grid cells 0–20, set by the manager; seeded to match the dining room: tables 1–3 by the windows, the bar on the right, the entrance at the bottom). No zones, no delete; can't deactivate or shrink a table that has upcoming bookings.
- Menu: public; guests see unavailable dishes with `isAvailable: false`; the manager manages dishes and categories.
- Reviews: with the booking code, only for a `Completed` booking, within 30 days of the visit, one per booking; rating 1–5, text 10–2000. Reviews, the paged list (`PagedResponse<T>`, max 30) and the rating summary are public. Guests can't edit or delete reviews.

**Emails**
- `BookingEmailService` sends the guest an email when a booking is created, changed or cancelled (by the guest or by staff; the intro line says which) and a review invite when a visit is completed. `BookingService` calls it with one line after `SaveChangesAsync`. Walk-ins have no `GuestEmail`, so they get nothing.
- Emails are HTML, sent inline (awaited, no background job) with MailKit (`SendRequest` API of MailKit 5). `EmailSender` catches and logs SMTP failures, so a mail problem never fails a request — check the log if an email doesn't arrive.
- The design and wording live in `Infrastructure/Email/Templates/*.html` (copied to the build output), not in C#. `_Layout.html` is the shared frame (header, card, footer with the restaurant info from `Settings`), `_BookingDetails.html` the code + date/time/guests/table block (inserted with `{{BookingDetails}}`), and one file per email. `EmailTemplates.Render` puts the email into the layout and replaces `{{Name}}` placeholders with HTML-encoded values. Templates use table layout and inline styles (email clients ignore `<style>` and modern CSS) with the web's colours.
- Times in emails are UTC, like everywhere else. Links use `Email:WebUrl` (`/my-booking?code=`, `/reviews?code=`, `/book`).

**Code style**
- No code comments (except the entity relationship comments above).
- Use a C# 14 `extension(...)` block only when it groups several methods for the same type (like `ResultExtensions`); a single extension method is a classic `this` method.

## Gotchas

- Swagger UI (`/swagger`) and OpenAPI (`/openapi/v1.json`) are mapped in all environments, not only Development. The overview text, tag descriptions and Swagger UI options are in `DocumentationExtensions`; keep the overview in step with the rules here.
- Every error response has a `ProblemDetails` body: `Result` errors, validation (`ValidationProblemDetails`), 429 from the rate limiter, 500 from the exception handler, and empty 401/403/404 through `UseStatusCodePages` in `ApplicationExtensions`.
