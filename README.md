# InLine

A full-stack event discovery and ticket reservation platform built with
test-driven development, transactional inventory management and automated
quality checks.

Developed for the Incubyte Software Craftsperson Apprenticeship assessment.

[![CI](https://github.com/krishnaprasharkp/InLine/actions/workflows/ci.yml/badge.svg)](https://github.com/krishnaprasharkp/InLine/actions/workflows/ci.yml)
![Backend Tests](https://img.shields.io/badge/backend_tests-62_passed-brightgreen)
![Frontend Tests](https://img.shields.io/badge/frontend_tests-32_passed-brightgreen)
![Backend Coverage](https://img.shields.io/badge/backend_coverage-94%25-brightgreen)

![InLine homepage](docs/screenshots/homepage.png)

## Overview

InLine enables users to discover upcoming events, filter listings,
reserve tickets and manage their bookings. Administrators can manage
events and available inventory through a dedicated workspace.

The central engineering challenge is maintaining inventory consistency
when multiple customers attempt to reserve tickets concurrently.

Rather than relying exclusively on application-level validation,
InLine uses PostgreSQL transactions, row-level locking and database
constraints to protect booking integrity.

## Features

### Customer

- Account registration and secure authentication.
- Upcoming event discovery with automatically rotating featured events.
- Category-based navigation and horizontal event carousels.
- Search by name, venue, category, date and price range.
- Interactive dual-handle price filter.
- Ticket selection with calculated total price.
- Personal booking history and cancellation.
- Five default avatars and custom profile picture uploads.

### Administrator

- Role-protected management workspace.
- Create, update and delete events.
- Unique event codes.
- Atomic seat inventory additions.
- Protection against accidental inventory overwrites.
- Protection against deletion of events with booking history.

## Application Screenshots

### Event discovery and filtering

![Event filters](docs/screenshots/filter.png)

### Ticket reservation

![Booking interface](docs/screenshots/event.png)

### Booking history

![My bookings](docs/screenshots/my-bookings.png)

### Administration

![Admin dashboard](docs/screenshots/admin.png)

### Inventory management

![Inventory management](docs/screenshots/inventory.png)

### Profile customization

![Profile customization](docs/screenshots/profile.png)

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, HTML5, CSS3, Tailwind CSS |
| Build tooling | Vite |
| Backend | Python 3.13, FastAPI |
| ORM | SQLAlchemy |
| Database | PostgreSQL 17 |
| Database driver | Psycopg |
| Schema migrations | Alembic |
| Authentication | JWT |
| Password hashing | Argon2 |
| Backend testing | Pytest, pytest-cov |
| Frontend testing | Vitest, React Testing Library |
| Code quality | ESLint, TypeScript |
| Infrastructure | Docker Compose |
| Continuous integration | GitHub Actions |
| Secret detection | Gitleaks |

## System Architecture

```mermaid
flowchart TD
    U[Customer / Administrator] --> R[React Application]
    R -->|HTTP REST and JSON| A[FastAPI]
    A --> M[Authentication and Role Authorization]
    M --> E[Event Service]
    M --> B[Booking Service]
    M --> S[Authentication Service]
    E --> O[SQLAlchemy]
    B --> O
    S --> O
    O --> P[(PostgreSQL 17)]
    L[Alembic Migrations] --> P
```

The frontend communicates with the backend through a centralized
API client. Backend routing, validation, persistence and business
logic are separated into dedicated modules.

## Repository Structure

```text
InLine/
├── .github/workflows/
│   └── ci.yml
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   └── services/
│   ├── tests/
│   ├── requirements.txt
│   └── seed.py
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── pages/
│   │   └── test/
│   └── package.json
├── docs/screenshots/
├── prompts/
├── .env.example
├── compose.yaml
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.13
- Node.js 22.14 or compatible version
- npm
- Docker with Docker Compose
- Git

### 1. Clone the repository

```bash
git clone https://github.com/krishnaprasharkp/InLine.git
cd InLine
```

### 2. Configure environment variables

Copy `.env.example` to `.env`.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux/macOS:

```bash
cp .env.example .env
```

Generate a secure JWT secret:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Replace the JWT_SECRET placeholder in `.env` with the generated value.
Generate a second, independent secret using the same command and set RATE_LIMIT_SECRET in `.env`. Do not commit the resulting `.env` file.

### 3. Start PostgreSQL

```bash
docker compose up -d
docker compose ps
```

The local database is exposed on port 5434.

### 4. Install backend dependencies

From the repository root:

```bash
python -m venv .venv
```

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Linux/macOS:

```bash
source .venv/bin/activate
```

Then:

```bash
cd backend
python -m pip install -r requirements.txt
python -m alembic upgrade head
```

### 5. Seed demonstration data

From the backend directory:

```bash
python seed.py
```

Local demonstration accounts:

| Role | Email | Password |
|---|---|---|
| Administrator | admin@example.com | AdminDemo123! |
| Customer | customer@example.com | CustomerDemo123! |

These are intentionally public demonstration credentials.
They must not be used in a production deployment.

### 6. Start the backend

```bash
python -m uvicorn app.main:app --reload --port 8002
```

Interactive API documentation:

http://localhost:8002/docs

### 7. Start the frontend

Open a separate terminal from the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Application:

http://localhost:5173

## API Reference

| Method | Endpoint | Authorization |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/auth/me | Authenticated |
| POST | /api/events | Admin |
| GET | /api/events | Authenticated |
| GET | /api/events/search | Authenticated |
| PUT | /api/events/{id} | Admin |
| DELETE | /api/events/{id} | Admin |
| POST | /api/events/{id}/book | Authenticated |
| POST | /api/events/{id}/add-seats | Admin |
| GET | /api/bookings/me | Authenticated |
| POST | /api/bookings/{id}/cancel | Booking owner |

Protected endpoints require an Authorization header containing
a valid Bearer token.

FastAPI provides interactive OpenAPI documentation for request
schemas, response schemas and endpoint contracts.

## Database Design

```mermaid
erDiagram
    USER ||--o{ BOOKING : makes
    EVENT ||--o{ BOOKING : receives

    USER {
        int id PK
        string email UK
        string password_hash
        string role
        datetime created_at
    }

    EVENT {
        int id PK
        string event_code UK
        string name
        string venue
        string category
        datetime event_datetime
        decimal ticket_price
        int seats_available
    }

    BOOKING {
        int id PK
        int user_id FK
        int event_id FK
        int tickets
        decimal total_price
        string status
        datetime booked_at
        datetime cancelled_at
    }
```

Schema changes are managed using Alembic migrations.

Monetary values use decimal database types rather than floating-point
storage. Each booking stores its total price at reservation time.

## Transactional Booking and Concurrency

A booking is performed within a database transaction.

```mermaid
sequenceDiagram
    participant C as Customer
    participant A as Booking API
    participant D as PostgreSQL

    C->>A: Reserve tickets
    A->>D: Begin transaction and lock event row
    D-->>A: Current inventory
    A->>A: Validate event time and ticket quantity

    alt Sufficient inventory
        A->>D: Deduct seats and create booking
        A->>D: Commit transaction
        A-->>C: Booking confirmed
    else Insufficient inventory
        A->>D: Roll back transaction
        A-->>C: Booking rejected
    end
```

### Important invariants

- Available inventory must never become negative.
- Bookings require a positive integer ticket quantity.
- Events cannot be booked after their start time.
- Successful bookings persist their original total price.
- Failed transactions must not leave partial inventory changes.
- Only booking owners can cancel their reservations.
- A booking cannot restore inventory more than once.
- Event metadata updates cannot overwrite reserved inventory.

Seat additions use an atomic database update. Event metadata
editing and inventory modification are deliberately separated
to prevent stale administrative forms from restoring booked seats.

## Reliability Experiments

Dedicated PostgreSQL integration tests verify concurrent operations
using independent database sessions.

| Experiment | Verified outcome |
|---|---|
| 100 concurrent booking attempts for 10 seats | 10 confirmed, 90 rejected |
| Simultaneous cancellation requests | Inventory restored only once |
| Simulated transaction failure | No partial booking or seat deduction |
| Concurrent administrative seat additions | No lost inventory updates |

These experiments test database transaction behaviour. They are
not claims of production load-testing capacity or HTTP throughput.

## Test-Driven Development

Core backend functionality was developed using the Red-Green-Refactor
approach.

1. RED: Define expected behaviour through failing tests.
2. GREEN: Implement functionality to satisfy those tests.
3. REFACTOR: Improve implementation while preserving behaviour.

Selected commits:

| Commit | Description |
|---|---|
| 1faa8e5 | Login contract - RED |
| b2bf426 | Secure login and JWT issuance - GREEN |
| 9073555 | Token and authorization contracts - RED |
| 794e841 | Authentication and role authorization - GREEN |
| ddc0c35 | Event management contracts - RED |
| 037e6a2 | Event management implementation - GREEN |
| 35b82d6 | Booking and cancellation invariants - RED |
| 9c98482 | Transactional reservations - GREEN |
| bcbac7d | Inventory overwrite and deletion bugs - RED |
| 6633678 | Inventory and booking history protection - GREEN |

Frontend regression tests were added after implementation.
They are not represented as test-first development.

## Testing

### Backend

Create the isolated test database once:

```bash
docker exec inline-db psql -U inline -d inline -c "CREATE DATABASE inline_test;"
```

From the backend directory:

```bash
python -m pytest -q --cov=app --cov-report=term-missing
```

Tests use a dedicated PostgreSQL database rather than replacing
PostgreSQL with an in-memory database.

### Frontend

From the frontend directory:

```bash
npm test
npm run lint
npm run build
```

### Verified Results

Recorded on 13 December 2026.

| Metric | Result |
|---|---:|
| Backend tests | 62 passed |
| Frontend tests | 32 passed |
| Total automated tests | 94 passed |
| Backend statement coverage | 94% |
| ESLint errors | 0 |
| Production build | Passed |

Frontend tests cover event discovery, featured carousel behaviour,
price range constraints, profile selection, API requests and the
booking interface.

Frontend API and workflow tests use mocked backend responses.
They complement real PostgreSQL integration tests but do not
constitute a complete automated browser-to-database test suite.

## Continuous Integration

GitHub Actions runs independent backend and frontend jobs.

The backend job starts PostgreSQL, creates an isolated test
database, applies migrations and executes the test suite with
a minimum coverage threshold of 90%.

The frontend job installs locked dependencies, runs ESLint,
executes Vitest tests and builds the production application.

The first CI run completed successfully in approximately one minute.

![GitHub Actions](docs/screenshots/ci.png)

## Security

- PostgreSQL-backed fixed-window authentication rate limiting, with account and IP counters, HMAC-derived identities, atomic updates, HTTP 429 and Retry-After.
- Argon2 password hashing.
- Signed JWT authentication with expiration.
- Database-backed role authorization.
- Booking ownership validation.
- Request schema validation.
- Transactional inventory management.
- Environment-based secret configuration.
- Version-controlled schema migrations.

Gitleaks 8.30.1 scanned the initial 22 commits and detected no
secrets. This is evidence of secret-scanning results, not a
comprehensive security certification.

The rate-limiting RED/GREEN commits are `c9d8395` and `c138077`. Three API-level rate-limit tests passed locally, alongside the full 62-test backend regression suite. Rate-limiter concurrency, restart persistence and failure handling have not been independently validated.

## Known Limitations

- Fixed-window throttling permits boundary bursts and account throttling can temporarily affect legitimate users. Expired-counter cleanup exists as a helper but is not scheduled. Proxy trust configuration requires deployment-specific review.
- Profile pictures are stored in browser LocalStorage and do not
  synchronize across devices.
- Category imagery is illustrative rather than official event artwork.
- The application does not integrate a real payment gateway.
- Historical bookings may display an event identifier instead of
  event details when the event is no longer upcoming.
- Frontend integration tests use mocked API responses.
- Production deployment, monitoring and distributed load testing
  are outside the verified scope.
- The current stylesheet contains accumulated design overrides
  that would benefit from further consolidation.

## My AI Usage

ChatGPT was used extensively as a collaborative coding assistant
throughout the development of InLine.

It assisted with architecture, implementation, test design,
database transactions, concurrency experiments, debugging,
frontend development, CI configuration and documentation.

I directed the requirements, made product and design decisions,
executed commands locally, reviewed application behaviour and
provided actual compiler errors and test results for iteration.

AI-generated suggestions were not always correct. Some frontend
changes introduced compilation errors, layout regressions and
incorrect component integration. These required debugging and
revision based on actual application behaviour.

Backend RED/GREEN commits provide evidence of test-driven
implementation. Automated test results and GitHub Actions
provide independent checks of the resulting code.

AI-assisted commits include co-author attribution. Complete
AI interaction history is a separate assessment deliverable
maintained under the prompts directory or provided through
the permitted submission method.

## Image Credits

Event photographs were retrieved from Unsplash and stored locally
for demonstration purposes. They are illustrative category imagery,
not official photographs or promotional assets for the listed events.

Individual image provenance and licensing must be verified before
public distribution.

Default profile avatars were created as SVG artwork with AI assistance.

