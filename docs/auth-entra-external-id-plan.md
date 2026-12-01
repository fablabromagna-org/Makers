# Plan: authentication with Microsoft Entra External ID

Status: **proposal**, updated 2026-12-01. Nothing is implemented yet; the app still runs on mocked auth.
Owner decisions are marked with **[decide]**, things to verify on a test tenant with **[verify]**.

**Decision (2026-12-01): every client uses Microsoft's hosted sign-in page** (browser-delegated flow), for email + password, Google and Apple, on the web, Android and iOS. Native authentication is not used. See [Why the hosted page](#why-the-hosted-page).

## Goal

Members sign in to Makers with:

- email + password (sign-up collects first name, last name, email, password),
- Google account,
- Apple ID,

keeping the current product rules: every page behind login, the original URL is restored after sign-in, and the minimal Makers login page (logo + title), which now only holds buttons that open the hosted page.

**Clients:** the web app (this repo) **and native Android and iOS apps**. All of them must use the same accounts and the same Makers API, so the design must not be web-only.

## Why Entra External ID

- Hosted identity for customer/member apps: sign-up, email verification, password reset, Google and Apple federation, MFA, brute-force protection are handled by Microsoft.
- Free for the first **50,000 monthly active users** (premium add-ons such as SMS are billed separately).
- Fits the previous .NET / Azure Functions backend (`Microsoft.Identity.Web` validates tokens).

## Why the hosted page

Native authentication (our own login/sign-up forms talking to Entra) was considered and rejected:

- **Passwords never touch our code.** With the hosted page they are typed only on Microsoft's domain. With native auth they go through our JavaScript, so an XSS bug, a compromised npm dependency or a malicious extension could read them, not just short-lived tokens.
- **No credential proxy.** Native auth from a browser needs a CORS proxy (it would have been a route of our backend) that sees emails, passwords and codes in clear, plus a tenant-verified custom domain (Azure Front Door, extra cost).
- **All Entra protections available.** Some features (passkeys, sign-up fraud/bot protection, stronger MFA and access policies) are limited or missing in native auth; when Entra needs one, native auth has to fall back to the browser anyway.
- **One flow for every client.** Same user flow, same screens and same code path on web, Android and iOS; mobile uses the system browser, which Google and Apple require anyway.
- **Less to build and maintain:** sign-up email verification, password reset and their error cases are Microsoft's screens.

Trade-off: the sign-in and sign-up screens are Microsoft's, customized with company branding (logo, colors, background, texts), not our React UI. Users briefly leave the app during sign-in.

## Target architecture

```
Client (web / Android / iOS)          Entra External ID tenant              Makers API (backend)
────────────────────────────          ─────────────────────────             ─────────────────────
Makers login page (buttons only)
  "Accedi" / "Crea account"  ── redirect ─▶ hosted page: email + password,
  "Continua con Google/Apple" ─ redirect ─▶ sign-up, email code, password
                                            reset, Google, Apple
           ◀──────── authorization code (PKCE) → ID + access token (MSAL) ────────
api client adds "Authorization: Bearer <access token>" ───────────────────────▶ validates JWT
                                                                                upserts member by `oid`
                                                                                /api/v1/checkin …
```

Key choices:

1. **Authorization code flow with PKCE via MSAL** on every client: `@azure/msal-browser` + `@azure/msal-react` on the web, MSAL Android / MSAL iOS on mobile (or a generic OIDC library, see the mobile section).
2. **Redirect, not popup, on the web.** Popups get blocked and behave badly on phones. The original URL travels in MSAL `state` and is validated with `safeRedirect` when the user comes back, so the "return to the original URL" rule keeps working.
3. **Our buttons jump straight to the right screen:** "Continua con Google/Apple" pass `domainHint` (`google` / `apple`), "Crea account" opens the sign-up screen (`prompt: "create"`, **[verify]** support in external tenants), "Accedi" opens the sign-in screen. All pass `ui_locales` with the current app language so the hosted page matches IT/EN.
4. **Bearer tokens for every client.** Web, Android and iOS obtain access tokens from Entra and send `Authorization: Bearer …` to the same API. This replaces the cookie session assumed by the current mocks.
5. **Our own member record.** Entra holds identities; the Makers API keeps a `members` table keyed by the Entra object id (`oid`) for app data (check-ins, roles, makerspaces, privacy consent). Created on first authenticated call.

## Privacy policy consent

The consent can no longer be a checkbox in our form, because sign-up happens on Microsoft's page, and Google/Apple users must be covered too.

- **Source of truth: the Makers API.** The member record stores when the user accepted the privacy policy (https://fablabromagna.org/trasparenza) and which version. `GET /api/v1/auth/me` returns it; if it is missing (or the policy version changed), every client shows a one-time **consent screen** ("Ho letto e accetto l'informativa sulla privacy.", with the link) before any other page and sends `POST /api/v1/me/privacy-consent`. This covers email, Google and Apple users on every client in one place, and keeps the GDPR record in our database.
- **On Microsoft's page:** add the policy link to the sign-up texts via company branding, and **[verify]** whether the user flow can collect a boolean custom attribute rendered as a checkbox with a link; if yes, use it as well, but the API record above stays authoritative.
- **On our login page:** keep the notice under the social buttons ("Accedendo con Google o Apple accetti l'informativa sulla privacy.").

## Mobile apps (Android, iOS)

- **Same tenant, same user flow, same API scope** (`access_as_user`); one app registration per client: `makers-spa`, `makers-android`, `makers-ios` (separate client IDs make logs, redirect URIs and revocation per platform clearer).
- **Hosted page in the system browser** (Android Custom Tabs, iOS `ASWebAuthenticationSession`), never an embedded web view (Google blocks those). Same screens as the web.
- **Redirect URIs:** `msauth://<package>/<signature-hash>` (Android) and `msauth.<bundle-id>://auth` (iOS) with MSAL. Deep links / universal links (`https://<domain>/…`) let a link open the right screen in the app; the "return to the original URL" rule becomes "return to the original screen".
- **Token storage:** handled by MSAL in Android Keystore / iOS Keychain (or the platform secure storage with a generic OIDC library).
- **[decide] Mobile tech stack:**
  - *Native (Kotlin / Swift)*: official MSAL libraries; two codebases.
  - *React Native / Expo*: shares TypeScript, API types and logic with the web. There is no official MSAL for React Native, but with the hosted page a standard OIDC library with PKCE (e.g. `expo-auth-session`) works against the tenant's OpenID configuration. To be prototyped before committing.
- **Shared code:** if mobile uses TypeScript, move `lib/api-types.ts`, the API client and the MSW mocks into a shared package (pnpm workspace) so web and mobile use one contract. **[decide]** repo layout (monorepo vs separate repos).
- **App Store / Play Store requirements:**
  - Apple guideline 4.8: an app that offers Google sign-in must also offer Sign in with Apple (already planned).
  - Apple guideline 5.1.1(v) and Google Play policy: apps that allow account creation must let users **delete their account from inside the app** → needs a "Elimina account" feature (API endpoint that deletes the member data and the Entra user via Microsoft Graph).
  - Sign in with Apple on iOS must follow Apple's button guidelines.
- **Check-in on mobile:** same 6-digit flow; later the screen could also show a QR code to scan. **[decide]**

## Phase 0 — Prerequisites (association admin)

| Item | Notes |
|---|---|
| Azure subscription | Needed to create/link the external tenant and for billing of any add-on. |
| External tenant | Created 2026-11-30. One tenant for dev/test and one for production? **[decide]** |
| Google Cloud project | OAuth client (web) + consent screen; redirect URI given by Entra. Free. |
| Apple Developer Program | 99 $/year (also needed to publish the iOS app). App ID, Services ID, private key (.p8), domain verification. **The client secret must be renewed every 6 months** (calendar reminder!). |
| Google Play Console | One-time 25 $ fee to publish the Android app. |
| Domains | Production URL of the SPA (HTTPS). A custom sign-in domain (e.g. `login.fablabromagna.org` instead of `<tenant>.ciamlogin.com`) is now **optional, branding only**; it requires Azure Front Door (extra cost). **[decide]** |

## Phase 1 — Tenant configuration

**Done on 2026-12-01 in the portal**, then imported into Terraform (sibling repository `infra`: `entra/` for the tenant objects, `azure/` for the Key Vault `kv-makers-flr` and the subscription resources), tenant **Makers** (`makersflr.onmicrosoft.com`, tenant ID `8868fcec-9be3-41b1-91be-059141e2052d`, sign-in domain `makersflr.ciamlogin.com`):

| Item | Value |
|---|---|
| `makers-api` | client ID `0db002f5-9773-4622-8e96-106ccef327ec`, Application ID URI `api://0db002f5-9773-4622-8e96-106ccef327ec`, scope `access_as_user` (admins only consent, enabled); optional access token claims `given_name`, `family_name`, `email` (with Graph `email` + `profile` permissions), without them the API gets no name |
| `makers-spa` | client ID `e20f46a3-7463-4a23-9860-dd359e2ff797`, single tenant, SPA redirect `http://localhost:5173/` (the azuread Terraform provider requires the trailing slash), delegated `makers-api/access_as_user` + `User.Read`, admin consent granted |
| User flow `makers-signup-signin` | sign up and sign in, email with password, collects Given Name and Surname, identity providers email + Apple, linked to `makers-spa` |
| Apple provider (Entra) | Services ID `org.fablabromagna.makers.signin`, Team ID `H77FF3G678`, Key ID `LQ47FDRZW8`; the `.p8` key is uploaded in Entra and kept by the association outside the repo. **Renew the Apple client secret before 2027-06-01** (every 6 months). |
| Apple Developer (team FabLab Romagna APS) | App ID `org.fablabromagna.makers` (Sign in with Apple, primary; also the future iOS app), Services ID `org.fablabromagna.makers.signin` with domains `makersflr.ciamlogin.com`, `8868fcec-9be3-41b1-91be-059141e2052d.ciamlogin.com` and return URLs `https://makersflr.ciamlogin.com/<tenant-id>/federation/oauth2`, `https://<tenant-id>.ciamlogin.com/<tenant-id>/federation/oauth2`, `https://<tenant-id>.ciamlogin.com/makersflr/federation/oauth2` |

**Verified on 2026-12-01 from `http://localhost:5173`** with `VITE_AUTH_PROVIDER=entra` (mocked API): "Crea account" opens the hosted sign-up page in Italian (`prompt=create`, `ui_locales`), the user comes back to the original URL (`state`), the API receives the bearer token and the consent screen works. **Sign in with Apple verified** the same day: Apple shares first and last name, and the access token carries `given_name`, `family_name` and `email`. Each sign-in method created its own Entra user (one with email + password, one with Apple), so the account linking check below is still open. The authority must include the tenant ID (`https://makersflr.ciamlogin.com/<tenant-id>/`).

Still to do: Google identity provider (until then `domain_hint=google` fails with a "not an external identity provider" error; `domain_hint=apple` goes straight to Apple), company branding (logo, colors, privacy link, IT/EN), production redirect URI, the checks marked **[verify]** below. The frontend values are in `.env` (`VITE_ENTRA_*`).


1. **App registrations**
   - `makers-api`: expose a scope, e.g. `api://<app-id>/access_as_user`.
   - `makers-spa`: platform *Single-page application*, redirect URIs `http://localhost:5173` and the production URL; API permission to `access_as_user`. Native authentication stays **off**.
   - `makers-android` / `makers-ios` (when the mobile apps start): platform *Android* / *iOS/macOS* with package name + signature hash / bundle id; same API permission.
2. **User flow** "Sign up and sign in": identity provider *Email with password* (email verified with a one-time code); attributes collected at sign-up: *Given name*, *Surname* (+ email, password); self-service password reset on. Link all client registrations to the flow.
3. **Identity providers**: add **Google** and **Apple** (built-in), then add them to the user flow.
4. **Company branding** of the hosted pages: FabLab Romagna logo, Makers colors, background, sign-in texts with the privacy policy link; Italian and English (**[verify]** language customization and `ui_locales` behavior).
5. **[verify]** `prompt=create` opens the sign-up screen directly; `domain_hint=google|apple` skips the provider picker.
6. **[verify]** Account linking: what happens when the same email signs up with password and later with Google/Apple (one user or two?). Configure automatic linking by email if available, otherwise define the policy.

## Phase 2 — Frontend (TDD, mocks first)

All steps follow the TDD rules in `CLAUDE.md`; the MSW mocks stay the default so the app and tests run without a tenant.

1. **Auth client abstraction** — `AuthClient` with `signIn({ provider?, signUp?, returnTo })`, `handleRedirect()` (returns the validated `returnTo`), `signOut`, `getAccessToken`, `getAccount`. Two implementations: `MockAuthClient` (simulates the round trip, no network) and `EntraAuthClient` (MSAL). Picked by `VITE_AUTH_PROVIDER=mock|entra` (already in `src/config.ts`). `AuthProvider` depends only on the interface.
2. **Login page = buttons only** — logo, "Makers", "Accedi", "Crea account", "Continua con Google", "Continua con Apple", privacy notice, language switcher. The email/password form, the registration form and its privacy checkbox are removed; `/register` redirects to `/login` (keeping `redirect`) or calls `signIn({ signUp: true })` directly. **[decide]**
3. **Return to the original URL** — `RequireAuth` keeps sending users to `/login?redirect=…`; the buttons put that URL in MSAL `state`; a `/auth/callback` route (or MSAL's redirect handling at startup) reads it back through `safeRedirect`.
4. **Consent screen** — shown when `/auth/me` has no valid privacy consent; blocks every other route until accepted.
5. **API client** — `api.ts` gets the access token from `AuthClient.getAccessToken()` and sends `Authorization: Bearer …`; on `401` try a silent refresh once, then sign out and go to `/login?redirect=…`.
6. **Profile completion** — **[verify]** reports say Apple sign-ups can reach Entra without first/last name. If names are missing, show a one-time "Completa il profilo" step before the dashboard.
7. **Language** — pass `ui_locales` (current i18n language) to Entra.
8. **Config** — `VITE_ENTRA_CLIENT_ID`, `VITE_ENTRA_AUTHORITY` (`https://<subdomain>.ciamlogin.com/<tenant-id>/`; without the tenant ID MSAL can't load the OpenID configuration), `VITE_ENTRA_API_SCOPE`: already validated by `src/config.ts`; fill them in `.env.development` / `.env.production` once the tenant is configured.

## Phase 3 — Backend

1. Validate access tokens (issuer = the external tenant, audience = `makers-api`, scope `access_as_user`). In .NET: `Microsoft.Identity.Web`.
2. `GET /api/v1/auth/me` → upsert the member from token claims (`oid`, `email`, `given_name`, `family_name`) and return the profile, including the privacy consent (date + policy version).
3. `POST /api/v1/me/privacy-consent` → stores date and policy version for the current member.
4. Protect `/api/v1/checkin*` and future endpoints; derive the user from the token, never from the request body.
5. Roles (e.g. staff who manage makerspaces and screen codes): **[decide]** Entra app roles vs a role column in the members table.
6. Accept tokens from all client app registrations (web, Android, iOS): validate audience = `makers-api` and optionally allow-list the client ids (`azp`).
7. `DELETE /api/v1/me` — account deletion (store requirement): removes member data and the Entra user (Microsoft Graph, app permission `User.ReadWrite.All` on a backend-only registration).
8. The mock-only endpoints `POST /api/v1/auth/login`, `/register`, `/oauth/:provider` and `/logout` disappear: sign-in, sign-up and sign-out are Entra's.

## Phase 4 — Go-live

- Production tenant + app registrations, production redirect URIs, provider apps pointing to them.
- Turn mocks off in production builds (`VITE_API_MOCKS=false`, `VITE_AUTH_PROVIDER=entra`) and add a CI check that the production build doesn't include them.
- Operational checklist: Apple secret renewal every 6 months, Google consent screen published, sign-in logs/alerts in Entra, privacy notice (GDPR: what is stored in Entra vs Makers DB, data residency of the tenant).

## Risks and open questions

| Risk | Mitigation |
|---|---|
| Less control over the sign-in UI | Company branding (logo, colors, texts, IT/EN); our login page stays the entry point with our design. |
| `domain_hint=google` issues in desktop browsers (community reports) | Fall back to Entra's provider picker for Google. |
| Apple name not passed to Entra (community reports) | Profile completion step. |
| Privacy consent not collected by the hosted sign-up | Consent screen in the app, recorded by the API. |
| Tokens in the browser (SPA) | MSAL session storage, strict CSP, no third-party scripts; or a backend-for-frontend later. |
| Account linking between providers | Verify behavior; document the policy for members. |
| No official MSAL for React Native | Generic OIDC library with PKCE; prototype the sign-in before building screens. |
| Store review rejections (Apple sign-in, account deletion) | Ship "Sign in with Apple" and in-app account deletion from the first mobile release. |

## Sources

- [Identity providers for external tenants](https://learn.microsoft.com/en-us/entra/external-id/customers/concept-authentication-methods-customers)
- [Add Apple for customer sign-in](https://learn.microsoft.com/en-us/entra/external-id/customers/how-to-apple-federation-customers)
- [Choose an authentication approach (native vs browser-delegated)](https://learn.microsoft.com/en-us/entra/external-id/customers/concept-choose-authentication-approach)
- [Supported features in external tenants](https://learn.microsoft.com/en-us/entra/external-id/customers/concept-supported-features-customers)
- [Prepare a React SPA for authentication](https://learn.microsoft.com/en-us/entra/external-id/customers/tutorial-single-page-app-react-sign-in-prepare-app)
- [Plan a deployment](https://learn.microsoft.com/en-us/entra/external-id/customers/concept-planning-your-solution)
- [Native authentication overview](https://learn.microsoft.com/en-us/entra/identity-platform/concept-native-authentication) (not used, kept for reference)
- [Pricing and billing model](https://learn.microsoft.com/en-gb/entra/external-id/external-identities-pricing)
- Community reports (Microsoft Q&A): [domain_hint=google in desktop browsers](https://learn.microsoft.com/en-gb/answers/questions/5916011/domain-hint-google-fails-with-aadsts90023-in-deskt), [Apple first/last name not pre-filled](https://learn.microsoft.com/en-us/answers/questions/6054985/entra-external-id-sign-in-with-apple-does-not-pre)
