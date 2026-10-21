# Security model

## Principals

- Anonymous visitor: reaches `/`, the embedded files, `/healthz`, `/api/session` (401 with the language) and the login routes. Reads no ledger data.
- Stranger: an account at the OIDC provider that `access.json` does not list. Refused at the callback with a page that names its id (`internal/auth/auth.go`, `refusedPage`).
- Account: a `sub` listed under `accounts` (`internal/access/access.go`, `Known`), checked at sign-in and on every request. With `[]` it signs in and sees no ledger.
- Ledger member: an account that `access.json` names for a ledger (`internal/access/access.go:79`). Every member reads and writes the whole ledger; there are no roles inside a ledger.
- Owner: edits `access.json` and the environment on the host, runs the CLI (`import`, `new`, `backup`).

## Assets

- The ledger files: the family's transactions, categories and templates.
- `BUDGET_SESSION_SECRET`: the HMAC key of the session cookie. Whoever holds it can sign in as any account.
- `OIDC_CLIENT_SECRET`: the client credential at the provider.

## Entry surfaces

- `GET /auth/login`, `GET /auth/callback`, `POST /auth/logout` (`internal/auth/auth.go:93`). Callback checks the signed login cookie, `state`, PKCE and the id_token (signature, `iss`, `aud`, `azp`, `exp`, `nonce`).
- `GET /api/session` (`internal/server/server.go:167`): account and its ledger names.
- `/api/ledgers/{ledger}/…` (`internal/server/server.go:68`): every route goes through `withLedger` (`server.go:133`), which checks the session, then `access.Ledger(account, id)`, then `Content-Type: application/json` on POST and PUT. Ids inside a ledger need no further check: one ledger is one file.
- Static files (`internal/server/static.go:44`): read-only from the embedded `web/` tree.
- CLI (`cmd/budget/main.go:49`): owner only, on the host.
- No WebSocket, no uploads, no webhooks, no model calls, no CI workflows.

## Controls

- Session: a stateless HMAC-signed cookie, 90 days, renewed on use; `HttpOnly`, `SameSite=Lax`, `Secure` when the base URL is https (`internal/auth/auth.go:126`).
- Cross-site writes: `http.CrossOriginProtection` refuses cross-origin POST, PUT and DELETE (`cmd/budget/main.go`, `protect`). Behind it, `SameSite=Lax` and the JSON content type.
- Revocation: removing an account from `access.json` ends its session on the next request. Changing `BUDGET_SESSION_SECRET` ends every session.
- Headers on every response (`internal/server/headers.go`): strict CSP, `frame-ancestors 'none'`, `nosniff`.
- Request bodies are capped at 64 KiB (`internal/server/server.go:226`); the server sets read, write and header timeouts (`cmd/budget/main.go:165`).

## Deployment

Seen in `~/Development/infrastructure/rivendell/`:

- Host `rivendell`, Docker stack behind caddy-docker-proxy (TLS), domain `budget.kuehns.club`, port 4000 not published.
- Issuer `https://box.kuehns.club` (the family Nextcloud); `BUDGET_DEV_ACCOUNT` is not set.
- Both secrets come from herald's secret store; the session secret is generated hex.
- Data in `/srv/budget/data` (bind mount); the container is read-only, drops all capabilities, runs as uid 1000.

## Accepted risks

None recorded yet.

## Unverified

- Does the Nextcloud OIDC app let a user rename themselves so that a new `sub` equals an old one?
