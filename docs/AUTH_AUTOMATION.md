# Auth pages: automation and responsive checks

Scope: the sign-in, register, sign-out and route-protection flows, plus how the auth pages should lay out at the three breakpoints the editor uses (375 / 768 / 1440 px).

## Pages and routes

| Route | Source | Purpose |
| --- | --- | --- |
| `/login` | `src/app/(auth)/login/page.tsx` | Sign in. Accepts `?next=` (same-site paths only). |
| `/register` | `src/app/(auth)/register/page.tsx` | Create account. Accepts `?next=`. |
| `POST /api/auth/login` | `src/app/api/auth/login/route.ts` | Sets session cookie on success. |
| `POST /api/auth/register` | `src/app/api/auth/register/route.ts` | Creates user, sets session cookie, returns 201. |
| `POST /api/auth/logout` | `src/app/api/auth/logout/route.ts` | Clears session cookie. |
| Protected prefixes | `src/proxy.ts` | `/dashboard`, `/projects`, `/components`, `/assets`, `/plan`, `/templates`, `/settings`, `/profile`, `/editor`. Missing or invalid session redirects to `/login?next=<path>`. |

Shared UI: `src/features/auth/components/auth-form.tsx` (one form, two modes), layout in `src/app/(auth)/layout.tsx` (public header, centred column `max-w-sm`, site footer).

## Fields and validation

| Field | Login | Register | Attributes |
| --- | --- | --- | --- |
| Full name | no | yes | `required`, `maxLength=80`, `autoComplete=name` |
| Email | yes | yes | `type=email`, `required`, `maxLength=254` |
| Password | yes | yes | `required`, `minLength=8`, `maxLength=128`; `current-password` (login) / `new-password` (register) |

The password show/hide toggle is a button with `aria-label` "Show password" / "Hide password".

On failure the form renders an inline `role="alert"` message and a toast. Network failures show "Could not reach the server. Check your connection."

## Automated scenarios

Run against a dev server on `http://localhost:3000` (`pnpm dev`). Each scenario should be an independent test with a fresh cookie jar.

### Happy paths

1. **Register** — open `/register`, fill name, a unique email, an 8+ character password, submit. Expect redirect to `next` (default target), a session cookie, and the user menu visible.
2. **Login** — log out, open `/login`, sign in with the registered credentials. Expect redirect and session cookie.
3. **Logout** — from the user menu, sign out. Expect cookie cleared and a protected page to redirect back to `/login`.

### Validation and errors

4. Register with a password of 7 characters: browser blocks submit (`minLength`), no request is sent.
5. Register with an existing email: API returns 409, inline alert shows the message.
6. Login with a wrong password: API returns an error, inline alert shown, no cookie set.
7. Login with an empty email or password: native `required` validation blocks submit.
8. Email longer than 254 characters or name longer than 80: blocked by `maxLength`.
9. Repeated bad logins from one address or account: expect 429 with `Retry-After`.
10. Cross-origin POST to any `/api/auth/*` route: expect 403.

### Routing

11. Visit `/dashboard` with no cookie: redirected to `/login?next=%2Fdashboard`. After sign-in, lands on `/dashboard`.
12. Visit `/login?next=https://evil.example`: `next` is ignored (not a same-site path); the user lands on the default page.
13. Visit `/login` while signed in: confirm the intended behaviour (currently the page is still shown).

### Accessibility basics

14. Every input has a visible `<label>` bound by `htmlFor`/`id`.
15. Submit by keyboard only (Tab to button, Enter). Focus returns sensibly after an error.
16. Error alert is announced (`role="alert"`).

## Responsive checks

Test each page at these viewports. Pass criteria are listed below each table.

| Viewport | Size | Device hint |
| --- | --- | --- |
| Mobile | 375 × 812 | iPhone-class |
| Tablet | 768 × 1024 | iPad portrait |
| Desktop | 1440 × 900 | Laptop |

Pages to check: `/login`, `/register`, a register error state (alert visible), and the public header with the footer.

### Pass criteria

- **No horizontal scroll** at any width (`document.documentElement.scrollWidth <= window.innerWidth`).
- **Form column** stays centred and no wider than `max-w-sm` (384 px) on tablet and desktop; on mobile it fills the width minus the `px-4` page padding.
- **Header** fits on one row at 375 px: brand, "Sign in" and "Get started" must not overlap or wrap awkwardly. Brand text may truncate, buttons must remain tappable.
- **Tap targets** for the password toggle, submit button and header links are at least 40 × 40 px on mobile.
- **Inputs** do not zoom on focus iOS-style: font-size is at least 16 px on mobile.
- **Vertical layout**: on 375 × 812, the submit button is reachable without the page needing more than one scroll on the register page.
- **Alert** text wraps inside the card; no clipping.
- **Footer** stacks without overflow.

### How to run

Manual or browser automation (Playwright or the built-in browser tools):

1. `pnpm dev`, then open each route.
2. For each viewport, set the size, reload, and record a screenshot.
3. Evaluate `document.documentElement.scrollWidth` and the bounding box of the form, header buttons and submit button.
4. Trigger an error state (wrong password) and screenshot again.

Automating the checks needs no new dependency: a `fetch`-based API check covers scenarios 5 to 10, and browser checks cover the rest.

## Latest responsive run

Run against `http://localhost:3000` in the built-in browser. Light checks only (no error-state screenshots).

| Page | 375 px | 768 px | 1440 px |
| --- | --- | --- | --- |
| `/login` | No horizontal scroll. Header on one row. Form 343 px wide. | No horizontal scroll. Form 384 px wide, centred. | No horizontal scroll. Form 384 px wide, centred. |
| `/register` | No horizontal scroll. Submit button ends at y=566 of 812. | Not checked. | Not checked. |

Findings against the pass criteria (first run, before fixes):

- **Input font size was 14px** on mobile, below the 16px target.
- **Buttons and toggle were 36px tall** on mobile, below the 40px target.

Fixed in the auth form and public header only (`touchInput` in `auth-form.tsx`, `h-10 md:h-9` on the header links). The shared `Input` and `Button` components are unchanged.

Re-run after the fix:

| Check | 375 px | 768 px | 1440 px |
| --- | --- | --- | --- |
| Input font size | 16px | 14px (unchanged) | 14px (unchanged) |
| Input and submit height | 44px | 36px | 36px |
| Password toggle | 44 × 44 px | 40 × 36 px | 40 × 36 px |
| Header links | 40px | 36px | 36px |
| Horizontal scroll | none | none | none |

Login error state at 375 px: the inline alert reads "Email or password is incorrect.", wraps inside the card, and the toast also shows.

`/register` at 768 px and 1440 px: no horizontal scroll, form 384 px wide and centred.

Not yet checked: the register error state (409 for an existing email). It needs an existing account, so it was left out of this run.

## Known gaps

- No automated browser test suite is committed yet. `tests/unit/auth.test.ts`, `auth-proxy.test.ts` and `ai-auth-gate.test.ts` cover the service and gate logic only.
- Scenario 13 needs a product decision: should a signed-in user be redirected away from `/login` and `/register`?
