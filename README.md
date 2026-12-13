# Sleeper

A reservation and payments platform built as a **NestJS microservices monorepo**. Four independently deployable services share one TypeScript codebase and communicate over NestJS TCP transport, while HTTP is exposed only where clients need it.

The system covers the full booking path: user registration and login, JWT-based sessions, role-protected reservation management, Stripe payments, and transactional email notifications.

## Architecture

```text
   Client
     │ HTTP :3000
     ▼
 reservations ──────────────────────► MongoDB
     │        │
     │        └── TCP: create_charge ──► payments ────────────► Stripe API
     │                                      │
     │                                      └── TCP: notify_email ──► notifications ──► Gmail (OAuth2)
     │
     └── TCP: authenticate ──► auth ────► MongoDB
                                 ▲
   Client ── HTTP :3001 ────────┘
```

- **reservations** is the only business API exposed to end users. It validates the caller's JWT by asking the auth service, then persists bookings in MongoDB.
- **auth** issues and verifies JWTs. It runs both HTTP (for clients) and TCP (for other services).
- **payments** is TCP-only. It creates Stripe PaymentIntents and Checkout Sessions, and emits email events after a successful charge.
- **notifications** is TCP-only. It consumes `notify_email` events and sends mail through Nodemailer using Gmail OAuth2.

## Services

| Service | Responsibility | Transport | Local port |
| --- | --- | --- | --- |
| `reservations` | Reservation CRUD, user linking, payment orchestration | HTTP | `3000` |
| `auth` | Registration, login, JWT issue/verify, roles | HTTP + TCP | `3001` (HTTP), internal TCP |
| `payments` | Stripe PaymentIntents and Checkout Sessions | TCP | internal only |
| `notifications` | Transactional email via Gmail OAuth2 | TCP | internal only |

Ports and service addresses are environment-driven. The Kubernetes chart uses its own port assignments; see [Deployment](#deployment).

## Features

### Authentication and authorization

- Registration with email validation and strong-password rules.
- Passwords hashed with **bcrypt**; plaintext passwords are never persisted.
- **Passport** local strategy for credential verification and JWT strategy for token validation.
- JWTs signed with `@nestjs/jwt`, delivered in an **HTTP-only `Authentication` cookie** with a configurable expiry, and also accepted through an `Authentication` header.
- A shared `JwtAuthGuard` validates tokens across services by sending them to the auth service over TCP (`authenticate` message pattern).
- Role-based access control through a `@Roles()` decorator. Role membership is checked in the guard, and `DELETE /reservations/:id` is restricted to `Admin`.
- `@CurrentUser()` parameter decorator exposes the authenticated user to controllers.

### Reservations

- Full CRUD REST API.
- Nested DTO validation with `class-validator` and `class-transformer`, including date coercion and a validated charge payload.
- Every reservation is linked to the authenticated user (`userId`) and to the payment (`invoiceId`).
- A reservation is only written after the payments service confirms the charge.

### Payments

- Stripe **PaymentIntents** for direct charges.
- Stripe **Checkout Sessions** with success/cancel URLs and a client reference to the reservation.
- Amounts are validated as positive decimals and converted to the smallest currency unit.
- A payment event triggers the notification flow without blocking the HTTP response.

### Notifications

- Dedicated microservice using **Nodemailer** with Gmail **OAuth2** (client ID, client secret, refresh token).
- Consumes `notify_email` events from payments, so email delivery is decoupled from the request path.

### Shared platform library (`@app/common`)

- Abstract Mongoose repository with typed `create`, `find`, `findOne`, `findOneAndUpdate` and `findOneAndDelete`, lean reads and consistent `NotFoundException` handling.
- Reusable schemas, DTOs, guards, decorators, service tokens, health module and logger module.
- HTTP health endpoint (`GET /`) for every HTTP-enabled service.

### Configuration and observability

- Per-service `.env` files loaded through `@nestjs/config`.
- Startup validation of every required variable with **Joi**, so a misconfigured service fails fast.
- Structured request logging with **nestjs-pino** / **pino-pretty**.

### Testing and delivery

- Unit-test setup with **Vitest** (`pnpm test`).
- Containerized end-to-end suite in `e2e/` that boots all services with MongoDB and checks:
  - HTTP and TCP health of all four services.
  - Registration, login and an authenticated create-and-fetch reservation flow.
- Multi-stage **Docker** builds for each service with a production stage that installs production dependencies and runs the compiled output.
- **Helm** chart with Deployments, Services, path-based Ingress, and secret-backed environment variables.
- **GCP Cloud Build** pipeline and **AWS ECR** buildspec for image builds.

## Tech stack

| Area | Technologies |
| --- | --- |
| Runtime and framework | Node.js, NestJS 12, TypeScript (ESM) |
| Data | MongoDB, Mongoose, `@nestjs/mongoose` |
| Service communication | NestJS microservices (TCP transport), RxJS |
| Security | Passport, `@nestjs/jwt`, bcryptjs, class-validator |
| Payments | Stripe SDK (PaymentIntents, Checkout Sessions) |
| Email | Nodemailer, Gmail OAuth2 |
| Config and logging | `@nestjs/config`, Joi, nestjs-pino, pino-http |
| Build and tooling | pnpm workspaces, Rspack, oxlint, Prettier |
| Testing | Vitest, Jest, Supertest, Docker Compose |
| Deployment | Docker, Kubernetes, Helm, GCP Cloud Build, AWS ECR |

## Repository layout

```text
apps/
  auth/            # registration, login, JWT, roles (HTTP + TCP)
  reservations/    # booking REST API (HTTP)
  payments/        # Stripe integration (TCP)
  notifications/   # email delivery (TCP)
libs/
  common/          # shared repository, schemas, DTOs, guards, logger, health
e2e/               # Docker Compose end-to-end suite
k8s/sleeper/       # Helm chart (deployments, services, ingress)
docker-compose.yaml
cloudbuild.yaml    # GCP Cloud Build
buildspec.yaml     # AWS CodeBuild / ECR
```

## Getting started

### Prerequisites

- Node.js 22+
- pnpm
- Docker and Docker Compose (for MongoDB and the e2e suite)
- A Stripe account with test keys
- A Google Cloud OAuth client with a refresh token for Gmail SMTP (notifications only)

### Install

```bash
pnpm install
```

### Configure environment variables

Each service reads its own `.env` file. The files are git-ignored, so create them locally.

`apps/reservations/.env`

```env
MONGODB_URI=mongodb://mongo:27017/sleeper
PORT=3000
AUTH_HOST=auth
AUTH_PORT=3002
PAYMENTS_HOST=payments
PAYMENTS_PORT=3001
```

`apps/auth/.env`

```env
MONGODB_URI=mongodb://mongo:27017/sleeper
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRATION=3600
HTTP_PORT=3001
TCP_PORT=3002
```

`apps/payments/.env`

```env
PORT=3001
NOTIFICATION_HOST=notifications
NOTIFICATION_PORT=3000
STRIPE_SECRET_KEY=sk_test_...
STRIPE_SUCCESS_URL=http://localhost:3000/success
STRIPE_CANCEL_URL=http://localhost:3000/cancel
```

`apps/notifications/.env`

```env
PORT=3000
SMTP_USER=your-account@gmail.com
GOOGLE_OAUTH_CLIENT_ID=...
GOOGLE_OAUTH_CLIENT_SECRET=...
GOOGLE_OAUTH_CLIENT_REFRESH_TOKEN=...
```

Hostnames such as `mongo`, `auth`, `payments` and `notifications` resolve inside Docker Compose. When running services directly on your machine, point these variables at `localhost` and give each service a distinct port, since they then share one host network.

### Run with Docker Compose

```bash
docker compose up --build
```

This starts MongoDB and all four services. Only the reservations API (`3000`) and the auth API (`3001`) are published to the host; payments and notifications stay on the internal network.

### Run a single service locally

Start MongoDB first, then run any app in watch mode:

```bash
pnpm start:dev reservations
pnpm start:dev auth
pnpm start:dev payments
pnpm start:dev notifications
```

### Build for production

Build the app you want to run, then start its compiled entry point:

```bash
pnpm build reservations
pnpm build auth
pnpm build payments
pnpm build notifications

# examples
node dist/apps/reservations/main.js
node dist/apps/auth/main.js
```

## API

### HTTP endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/users` | Public | Register a user |
| `POST` | `/auth/login` | Public | Log in, set the `Authentication` cookie and return the JWT |
| `GET` | `/users` | JWT | Return the current user |
| `POST` | `/reservations` | JWT | Create a reservation and charge it |
| `GET` | `/reservations` | JWT | List reservations |
| `GET` | `/reservations/:id` | JWT | Get one reservation |
| `PATCH` | `/reservations/:id` | JWT | Update a reservation |
| `DELETE` | `/reservations/:id` | JWT + `Admin` | Delete a reservation |
| `GET` | `/` | Public | Health check |

### Example flow

Register:

```bash
curl -X POST http://localhost:3001/users \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"StrongPass123!","roles":["Admin"]}'
```

Log in and store the session cookie:

```bash
curl -c cookies.txt -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"StrongPass123!"}'
```

Create a reservation:

```bash
curl -b cookies.txt -X POST http://localhost:3000/reservations \
  -H "Content-Type: application/json" \
  -d '{
    "startDate": "2026-01-10T00:00:00.000Z",
    "endDate": "2026-01-12T00:00:00.000Z",
    "charge": { "amount": 120.50 }
  }'
```

### Microservice message patterns

| Pattern | Service | Type | Payload |
| --- | --- | --- | --- |
| `authenticate` | `auth` | Request/response | `{ Authentication: string }` |
| `create_charge` | `payments` | Request/response | `{ amount, email }` |
| `create_checkout_session` | `payments` | Request/response | `{ amount, email, reservationId }` |
| `notify_email` | `notifications` | Event | `{ email, text }` |

## Testing

Run the unit suite:

```bash
pnpm test
pnpm test:cov
```

Run the containerized end-to-end suite. The e2e Compose file reuses the `sleeper-*:latest` images, so build them first:

```bash
docker build -t sleeper-reservations:latest -f apps/reservations/Dockerfile .
docker build -t sleeper-auth:latest -f apps/auth/Dockerfile .
docker build -t sleeper-payments:latest -f apps/payments/Dockerfile .
docker build -t sleeper-notifications:latest -f apps/notifications/Dockerfile .

pnpm test:e2e
```

The reservation test performs a real Stripe charge in test mode, so use Stripe test keys.

## Deployment

Each app has its own multi-stage Dockerfile and produces an image named `sleeper-<service>`. The Helm chart in `k8s/sleeper` defines one Deployment and Service per microservice plus an Ingress that routes `/reservations/*` and `/auth/*`.

The chart expects these Kubernetes Secrets:

| Secret | Keys |
| --- | --- |
| `mongodb` | `connectionString` |
| `jwt` | `jwtSecret` |
| `stripe` | `apiKey` |
| `google` | `clientSecret`, `refreshToken` |

Install or upgrade the release:

```bash
helm upgrade --install sleeper ./k8s/sleeper
```

CI/CD files:

- `cloudbuild.yaml` builds and pushes all four images with Google Cloud Build.
- `buildspec.yaml` builds and tags the images for AWS ECR.
- `cluster.yaml` defines the EKS cluster (three `t2.micro` nodes in `eu-north-1`).

## Design notes and next steps

- `createCharge` currently confirms payments with Stripe's test payment method `pm_card_visa`. A production flow should collect a payment method with Stripe Elements or rely on the Checkout Session redirect.
- Checkout completion should be finalized through a Stripe webhook instead of trusting the browser redirect.
- Reservation read/update/delete endpoints are JWT-protected but not yet scoped to the owning user. Adding an ownership filter would make them multi-tenant safe.
- The auth service returns the full user document, including the password hash, to internal callers. Strip sensitive fields before returning a user across service boundaries.
- Unit tests are scaffold-level; the main coverage today comes from the Dockerized e2e suite.
- Consider an outbox/retry strategy for email events, and key rotation for JWT and Google OAuth credentials.

## License

No license has been declared for this project.
