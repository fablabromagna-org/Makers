# Plan: authentication with Microsoft Entra External ID

Status: **proposal** (2026-11-30). Nothing is implemented yet; the app still runs on mocked auth.
Owner decisions are marked with **[decide]**, things to verify on a test tenant with **[verify]**.

## Goal

Members sign in to Makers with:

- email + password (sign-up collects first name, last name, email, password),
- Google account,
- Apple ID,

keeping the current product rules: every page behind login, the original URL is restored after sign-in, and the minimal Makers login page (logo + title).

**Clients:** the web app (this repo) **and native Android and iOS apps**. All of them must use the same accounts and the same Makers API, so the design must not be web-only.

## Why Entra External ID

- Hosted identity for customer/member apps: sign-up, email verification, password reset, Google and Apple federation, MFA, brute-force protection are handled by Microsoft.
- Free for the first **50,000 monthly active users** (premium add-ons such as SMS are billed separately).
- Fits the previous .NET / Azure Functions backend (`Microsoft.Identity.Web` validates tokens).

## Target architecture

```
Browser (Makers SPA)                 Entra External ID tenant              Makers API (backend)
──────────────────────               ─────────────────────────             ─────────────────────
Login page (our UI)  ── native auth ─▶ email + password, sign-up,
                                      email OTP, password reset
"Continua con Google/Apple" ─ popup ─▶ hosted flow ─▶ Google / Apple
           ◀────────── ID token + access token (MSAL) ──────────
api.ts adds "Authorization: Bearer <access token>" ─────────────────────▶ validates JWT
                                                                           upserts member by `oid`
                                                                           /api/v1/checkin …
```

Key choices:

1. **Native authentication for email + password.** It lets us keep our own login and registration pages instead of Microsoft's hosted page. Native auth only supports local accounts (email + password, email OTP).
2. **Browser-delegated (popup) for Google and Apple.** Federated providers always need a browser step; we open it in a popup with `domainHint` (`google` / `apple`) so the user goes straight to the provider. Because it is a popup, the user never leaves the original URL, so redirect preservation keeps working.
3. **Bearer tokens for every client.** Web, Android and iOS obtain access tokens from Entra (MSAL) and send `Authorization: Bearer …` to the same API. Mobile apps can't use a browser cookie session, so a cookie-only backend-for-frontend would mean two auth paths; one bearer-token API for all clients is simpler. This replaces the cookie session assumed by the current mocks. (A BFF for the web only remains possible later if XSS hardening requires it.)
4. **Our own member record.** Entra holds identities; the Makers API keeps a `members` table keyed by the Entra object id (`oid`) for app data (check-ins, roles, makerspaces). Created on first authenticated call.

## Mobile apps (Android, iOS)

- **Same tenant, same user flow, same API scope** (`access_as_user`); one app registration per client: `makers-spa`, `makers-android`, `makers-ios` (separate client IDs make logs, redirect URIs and revocation per platform clearer).
- **Email + password:** native authentication is available for mobile too (MSAL Android / MSAL iOS native auth SDKs), so the apps can have their own login and sign-up screens like the web.
- **Google / Apple:** browser-delegated via the system browser (Android Custom Tabs, iOS `ASWebAuthenticationSession`), never an embedded web view (Google blocks those).
- **Redirect URIs:** `msauth://<package>/<signature-hash>` (Android) and `msauth.<bundle-id>://auth` (iOS). Deep links / universal links (`https://<domain>/…`) let a link open the right screen in the app; the "return to the original URL" rule becomes "return to the original screen".
- **Token storage:** handled by MSAL in Android Keystore / iOS Keychain.
- **[decide] Mobile tech stack:**
  - *Native (Kotlin / Swift)*: official MSAL + native auth SDKs, best fit for Entra; two codebases.
  - *React Native / Expo*: shares TypeScript, API types and logic with the web; **no official Microsoft MSAL for React Native** — use the hosted (browser) flow with a generic OIDC library (e.g. `expo-auth-session`) or call the native auth REST API directly. To be prototyped before committing.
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
| External tenant | e.g. `fablabromagna-makers` → sign-in domain `fablabromagna-makers.ciamlogin.com`. One tenant for dev/test and one for production. **[decide]** |
| Google Cloud project | OAuth client (web) + consent screen; redirect URI given by Entra. Free. |
| Apple Developer Program | 99 $/year (also needed to publish the iOS app). App ID, Services ID, private key (.p8), domain verification. **The client secret must be renewed every 6 months** (calendar reminder!). |
| Google Play Console | One-time 25 $ fee to publish the Android app. |
| Domains | Production URL of the SPA (HTTPS). Optional custom sign-in domain (e.g. `login.fablabromagna.org`) requires Azure Front Door (extra cost). **[decide]** |

## Phase 1 — Tenant configuration

1. **App registrations**
   - `makers-api`: expose a scope, e.g. `api://makers-api/access_as_user`.
   - `makers-spa`: platform *Single-page application*, redirect URIs `http://localhost:5173` and the production URL; API permission to `access_as_user`; **enable native authentication**.
   - `makers-android` / `makers-ios` (when the mobile apps start): platform *Android* / *iOS/macOS* with package name + signature hash / bundle id; same API permission; enable native authentication.
2. **User flow** "Sign up and sign in": identity provider *Email with password*; attributes collected at sign-up: *Given name*, *Surname* (+ email, password). Link `makers-spa` to the flow.
3. **Identity providers**: add **Google** and **Apple** (built-in), then add them to the user flow.
4. **Branding** of the hosted pages (logo, colors) for the parts that still use them (provider popups, fallback).
5. **[verify]** Native auth from a browser SPA: Microsoft's docs say the Native Authentication API V2 requires a **tenant-verified custom domain** for browser-based apps (not for Android/iOS), and the React tutorial routes calls through a **CORS proxy**. Since the Makers API is served from the same origin under `/api`, such a proxy can be a route of our own backend (e.g. `/api/auth/...`). This may make the custom domain (Phase 0) mandatory for the web app; if it is too costly, the web app can use the hosted (browser-delegated) sign-in page instead, branded with the Makers logo, while mobile keeps native screens.
6. **[verify]** Account linking: what happens when the same email signs up with password and later with Google/Apple (one user or two?). Configure automatic linking by email if available, otherwise define the policy.

## Phase 2 — Frontend (TDD, mocks first)

All steps follow the TDD rules in `CLAUDE.md`; the MSW mocks stay the default so the app and tests run without a tenant.

1. **Auth client abstraction** — introduce `AuthClient` (`signIn`, `signUp`, `submitCode`, `resetPassword`, `signInWithProvider`, `signOut`, `getAccessToken`, `getAccount`) with two implementations: `MockAuthClient` (current MSW behavior) and `EntraAuthClient` (MSAL + native auth SDK). Pick via env (`VITE_AUTH_PROVIDER=mock|entra`). `AuthProvider` depends only on the interface.
2. **Sign-up gets a verification step** — native sign-up sends a one-time code to the email. New UI: after "Crea account", a 6/8-digit code step (reuse the `InputOTP` pattern), then the user is signed in and redirected to the original URL.
3. **Password reset** — "Password dimenticata?" link on login → email → code → new password. Two new routes, guest-only, carrying the `redirect` param.
4. **Google / Apple** — `loginPopup({ domainHint })`. **[verify]** community reports of `domain_hint=google` failing in desktop browsers (AADSTS90023): if it reproduces, open the popup without `domainHint` (Entra's provider picker) for Google.
5. **API client** — `api.ts` gets the access token from `AuthClient.getAccessToken()` and sends `Authorization: Bearer …`; on `401` try a silent refresh once, then sign out and go to `/login?redirect=…`.
6. **Profile completion** — **[verify]** reports say Apple sign-ups can reach Entra without first/last name. If names are missing, show a one-time "Completa il profilo" step before the dashboard.
7. **Config** — `VITE_ENTRA_CLIENT_ID`, `VITE_ENTRA_AUTHORITY` (`https://<tenant>.ciamlogin.com/`), `VITE_ENTRA_API_SCOPE`. Document in `CLAUDE.md`, add `.env.example`.

## Phase 3 — Backend

1. Validate access tokens (issuer = the external tenant, audience = `makers-api`, scope `access_as_user`). In .NET: `Microsoft.Identity.Web`.
2. `GET /api/v1/auth/me` → upsert the member from token claims (`oid`, `email`, `given_name`, `family_name`) and return the profile.
3. Protect `/api/v1/checkin*` and future endpoints; derive the user from the token, never from the request body.
4. Roles (e.g. staff who manage makerspaces and screen codes): **[decide]** Entra app roles vs a role column in the members table.
5. Accept tokens from all client app registrations (web, Android, iOS): validate audience = `makers-api` and optionally allow-list the client ids (`azp`).
6. `DELETE /api/v1/me` — account deletion (store requirement): removes member data and the Entra user (Microsoft Graph, app permission `User.ReadWrite.All` on a backend-only registration).

## Phase 4 — Go-live

- Production tenant + app registrations, production redirect URIs, provider apps pointing to them.
- Turn mocks off in production builds (`VITE_API_MOCKS=false`, `VITE_AUTH_PROVIDER=entra`) and add a CI check that the production build doesn't include them.
- Operational checklist: Apple secret renewal every 6 months, Google consent screen published, sign-in logs/alerts in Entra, privacy notice (GDPR: what is stored in Entra vs Makers DB, data residency of the tenant).

## Risks and open questions

| Risk | Mitigation |
|---|---|
| Native auth on the web needs a verified custom domain and/or a CORS proxy | Verify in Phase 1; fallback: hosted sign-in page for the web only. |
| `domain_hint=google` issues in desktop browsers (community reports) | Fallback to Entra's provider picker in the popup. |
| Apple name not passed to Entra (community reports) | Profile completion step. |
| Popups blocked by the browser | Popups are opened from a click handler; fallback to redirect flow storing the original URL in MSAL `state`. |
| Tokens in the browser (SPA) | MSAL session storage, strict CSP, no third-party scripts; or the BFF alternative. |
| Account linking between providers | Verify behavior; document the policy for members. |
| No official MSAL for React Native | Decide the mobile stack early; prototype the sign-in before building screens. |
| Store review rejections (Apple sign-in, account deletion) | Ship "Sign in with Apple" and in-app account deletion from the first mobile release. |

## Sources

- [Identity providers for external tenants](https://learn.microsoft.com/en-us/entra/external-id/customers/concept-authentication-methods-customers)
- [Add Apple for customer sign-in](https://learn.microsoft.com/en-us/entra/external-id/customers/how-to-apple-federation-customers)
- [Choose an authentication approach (native vs browser-delegated)](https://learn.microsoft.com/en-us/entra/external-id/customers/concept-choose-authentication-approach)
- [Supported features in external tenants](https://learn.microsoft.com/en-us/entra/external-id/customers/concept-supported-features-customers)
- [Social sign-in in a React SPA with the native auth JS SDK](https://learn.microsoft.com/en-us/entra/identity-platform/tutorial-native-authentication-single-page-app-react-social-sign-in)
- [Prepare a React SPA for authentication](https://learn.microsoft.com/en-us/entra/external-id/customers/tutorial-single-page-app-react-sign-in-prepare-app)
- [Plan a deployment](https://learn.microsoft.com/en-us/entra/external-id/customers/concept-planning-your-solution)
- [Native authentication overview (web, Android, iOS)](https://learn.microsoft.com/en-us/entra/identity-platform/concept-native-authentication)
- [Pricing and billing model](https://learn.microsoft.com/en-gb/entra/external-id/external-identities-pricing)
- Community reports (Microsoft Q&A): [domain_hint=google in desktop browsers](https://learn.microsoft.com/en-gb/answers/questions/5916011/domain-hint-google-fails-with-aadsts90023-in-deskt), [Apple first/last name not pre-filled](https://learn.microsoft.com/en-us/answers/questions/6054985/entra-external-id-sign-in-with-apple-does-not-pre)
