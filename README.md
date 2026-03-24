# NestJS authentication challenge

NestJS API with SQLite (TypeORM), JWT auth, user-scoped cookies, and an admin-only cookie-jar aggregate. All HTTP routes are under the global prefix **`/api`**.

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended)
- [pnpm](https://pnpm.io/) (this repo uses a pnpm lockfile)

## Setup

```bash
pnpm install
cp .env.example .env
```

Edit `.env` and set at least **`JWT_SECRET`** to a long random string. Optional variables are documented in [`.env.example`](.env.example).

The default `SQLITE_PATH` is `data/app.sqlite`. The repo includes an empty **`data/`** directory (`.gitkeep`) so that path exists after clone; SQLite files under `data/` remain gitignored.

## Run the API

```bash
# development (watch)
pnpm run start:dev

# single run without watch
pnpm run start
```

The server listens on **`PORT`** from `.env`, or **3000** if unset.

### Optional bootstrap admin

To create or promote an admin user on startup, set **`BOOTSTRAP_ADMIN_EMAIL`** and **`BOOTSTRAP_ADMIN_PASSWORD`** in `.env`. That account can call admin-only routes (for example **`GET /api/cookie-jar`**).

### Optional demo seed (on startup)

Set **`SEED_DEMO_USERS=true`** and **`SEED_USERS_PASSWORD`** (or reuse **`BOOTSTRAP_ADMIN_PASSWORD`**) to insert **`admin@mail.com`** (admin role) and **`user-a@mail.com`**, **`user-b@mail.com`**, **`user-c@mail.com`** (user role) when those rows are missing. Existing users are left unchanged (no password reset). With the same flag, **`SEED_COOKIES_PER_USER`** (default **3**) tops up each demo account with cookies named `seed-<local-part>-1` … until that count is reached (idempotent on restart). Omit **`SEED_DEMO_USERS`** in production.

### Insomnia

With the API running, import [`insomnia/nestjs-challenge.insomnia.json`](insomnia/nestjs-challenge.insomnia.json) (**Application → Preferences → Data → Import Data**). Set **`base_url`** and **`auth_password`** (default `password123`) in the **Base environment**. Either enable **`SEED_DEMO_USERS`** (see above) or use **Signup (pick user)** once per account, then **Login (pick user)**. Each **Login** after-response script follows the official Kong flow ([Set a value from a response as an environment variable](https://developer.konghq.com/how-to/set-a-value-from-a-response-as-an-environment-variable/)): **`insomnia.test`** + **`insomnia.expect(insomnia.response.code).to.eql(200)`** + **`insomnia.environment.set('token', jsonBody.access_token)`** (this API uses **200** and **`access_token`**, not 201/`token` like the Konnect example). Collection/base env are updated too. Protected requests use **Auth → Bearer** with `{{ token }}`. **Create cookie** uses the same pattern with **201** and **`cookie_id`**.

After **Send**, check the **Tests** tab; then confirm **`token`** in **Environments**. Re-import the collection after pulling changes.

## Run tests

```bash
# unit tests
pnpm run test

# end-to-end (auth, cookies, cookie jar; uses a temp SQLite file per test)
pnpm run test:e2e
```

## API overview

| Area               | Prefix                                          | Notes                                                          |
| ------------------ | ----------------------------------------------- | -------------------------------------------------------------- |
| Sign up / log in   | `POST /api/auth/signup`, `POST /api/auth/login` | Public                                                         |
| Cookies CRUD       | `/api/cookies`                                  | Bearer JWT required; rows are scoped to the authenticated user |
| Cookie jar (admin) | `GET /api/cookie-jar`                           | Bearer JWT + `admin` role                                      |
