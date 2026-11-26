# Video fullstack authentication

Video runs one Next.js 16 application at the root (localhost:3031). Hono runs in the Next Node.js runtime through @hono/vercel. Archived client/server sources stay in pkg and are excluded from TypeScript, ESLint, formatting and Tailwind discovery.

## Ownership and layout

- app: pages, layouts and thin Hono route bridges.
- routes/controllers/services/middlewares: backend HTTP, domain logic and authorization at root.
- services/client: React query services and the native Better Auth UI facade.
- database: existing Video domain tables plus native Better Auth schema.
- database/drizzle: 24 historical SQL/snapshot files copied unchanged from the archived backend; database/migrations contains the separate native auth migration.
- lib/auth: application configuration, native client/server instances, DAL and resource/event adapters.
- utils/environment.ts: the only application environment reader. No dotenv, BFF secrets or retired server URLs.
- public/assets: application logos. The original player/feature UI is preserved.
- utils/caller.tsx and utils/fetcher.ts are byte-identical to the archived client files.

Public content APIs live at /catalog/video/feed, /catalog/video/view/:id, /catalog/channel/handle/:handle, /catalog/search and /catalog/recommendation. Other domain CRUD APIs also use /catalog/<domain>, avoiding collisions with /video, /channel, /playlist and /search pages. Every protected route explicitly invokes requireAuth(). Shared services forward directly from their fixed configured origins; there is no retired Video server, HMAC RPC or browser access-token cookie fallback.

## Official login and sessions

1. The React Better Auth SDK invokes signIn.social with provider gorth.
2. The official Generic OAuth plugin owns discovery, PKCE/state/nonce, callback exchange and verified ID tokens. Every login requests prompt=select_account, including when SSO has one account.
3. The registered callback is /auth/callback/gorth. The local Video API audience is http://localhost:3031. All non-empty seven service audiences are requested as repeated OAuth resources; their policy stays owned by the respective service.
4. Native user/account/session/verification storage uses the Drizzle adapter. Accounts bind to immutable SSO sub (external_user_id), never email. Existing local UUIDs, roles, bans and domain foreign keys are preserved.
5. OAuth tokens are encrypted at rest. Native token/account/link/password endpoints are disabled for browser callers. Each app uses its own OAuth-client cookie prefix, with normal Better Auth origin/CSRF protections.
6. APIs verify access-token signature, issuer, audience, scopes, SSO session binding, persistent revocation and current local user policy. ID tokens are not service access tokens. CRUD ownership uses the local user UUID; shared services use SSO sub.
7. UI uses the native useSession state; background refresh does not replace the entire app with loading. There is no custom 30-second auth polling or self-fetch from Next Proxy. Sensitive calls check SSO directly; identity freshness is bounded to 120 seconds.

## Logout and revocation

signOut deletes only the native Video app session. Generic OAuth disables provider logout: SSO and other apps remain logged in, and the next login shows the account chooser. A deleted app session blocks later forwarding even though provider tokens may remain valid until expiry or SSO revocation. Local logout must not be advertised as revoking all issued access tokens.

Verified SSO backchannel events independently record durable revocation receipts and delete related native sessions. Replay/signature/issuer/audience checks are enforced. DPoP proofs use atomic persistent storage. Refresh/live-check results are fenced against a session deleted or revoked while those operations run. Webhooks and machine authentication are independent of user cookies.

## Environment

Use the root .env.example. NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_AUTH_URL, NEXT_OAUTH_CLIENT_ID, NEXT_OAUTH_AUDIENCE, NEXT_SESSION_SECRET (at least 32 random bytes) and DATABASE_URL are required. Seven NEXT_OAUTH_*_AUDIENCE values are optional for unused services. NEXT_SESSION_MAX_AGE_SECONDS is limited to 120–2592000. No secret file was manually read, copied or modified; Next loads env normally for the authorized migration.

## Migration and verification (2026-10-11)

- pnpm db:migrate-auth completed against Video cloud DB in a transaction. Four user identities and counts in all 25 domain tables were preserved. Old session/verification tables were archived as legacy_session/legacy_verification; native account bindings were backfilled by SSO sub, not by email. Existing sessions require a new login.
- SSO database/migrate-video-oauth.mjs updated only the Video client's callback paths and local resource from localhost:5051 to localhost:3031. Resource policy, client grants, secrets, production origins and unrelated client fields were preserved. The script is idempotent; maintained Video seeds use the same contract.
- pnpm test: 53 tests pass, including native OAuth round trips with signed isolated fixtures, bad nonce/signature rejection, local logout, fresh checks, refresh/logout races, cached identity checks, signed backchannel logout, middleware and Hono domain route smoke tests.
- pnpm typecheck passes. pnpm lint has no errors; any remaining UI warnings are inherited from the archived UI.
- pnpm build remains default Turbopack. The normal build could not reach Google Fonts; the network-enabled retry reached CSS processing but the execution environment denied the PostCSS worker socket with Operation not permitted. Do not switch to Webpack or disable CSS/security to hide this limitation. Re-run pnpm build locally before deployment.
- No real user sign-in was performed; fixture OAuth tests do not replace a manual SSO account-selection round trip.

References: [Generic OAuth](https://better-auth.com/docs/plugins/generic-oauth), [Hono integration](https://better-auth.com/docs/integrations/hono), [Next.js integration](https://better-auth.com/docs/integrations/next).
