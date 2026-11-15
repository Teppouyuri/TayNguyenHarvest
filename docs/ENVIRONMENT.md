# Local environment variables

Copy `.env.example` to `.env.local` and populate values only on your machine. Never paste credentials into chat. Actual `.env*` files are ignored; only `.env.example` is tracked.

| Variable                               | Visibility                          | Purpose                                                                                                                                                             |
| -------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Public                              | Supabase project URL. Together with the public key, enables connected mode.                                                                                         |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public                              | Supabase publishable key (or legacy anon key). Does not grant privileged rights; RLS still applies.                                                                 |
| `SUPABASE_SERVICE_ROLE_KEY`            | Server only                         | Verified VNPAY callback and reservation expiry RPCs. Never use in client components.                                                                                |
| `APP_URL`                              | Server configuration, public origin | App's reachable origin, e.g. `http://localhost:3000`. QR codes and Auth callback/return URLs use it. Do not include a password, token, or query secret in this URL. |
| `VNPAY_TMN_CODE`                       | Server only                         | Sandbox merchant code, obtained from VNPAY sandbox.                                                                                                                 |
| `VNPAY_HASH_SECRET`                    | Server only                         | Sandbox signing secret. Never configure production credentials.                                                                                                     |
| `CRON_SECRET`                          | Server only                         | High-entropy bearer secret for the expiry endpoint.                                                                                                                 |
| `RESEND_API_KEY`                       | Server only                         | HTTPS email provider key; no SMTP or sender mailbox password.                                                                                                       |
| `EMAIL_FROM`                           | Server configuration                | Provider-authorized sender address/domain; not a login.                                                                                                             |
| `SUPABASE_AUTH_HOOK_SECRET`            | Server only                         | Signature secret for the Supabase Auth Send Email Hook.                                                                                                             |
| `TEST_DATABASE_URL`                    | Local test only                     | Disposable PostgreSQL database named **harvest_test**. The suite destroys its public/auth/storage schemas. Never point it at Supabase, production, or useful data.  |

Leave both Supabase public variables blank to run the credential-free simulator. Setting only one is an invalid setup; set both together. Connected mode never falls back to demo after a failed database request. The simulator payment endpoint is disabled in connected mode.

Supabase SSR authenticates with cookies and validates users with `getUser()`. Privileged credentials are only imported by modules protected by `server-only`. Do not add them to `next.config.ts` env exports or prefix them `NEXT_PUBLIC_`.

Restart the app after editing environment files; rebuild the production bundle after public configuration changes.

For same-network QR scanning, set `APP_URL` to your machine's LAN origin and start Next with the appropriate hostname yourself. The supplied scripts bind loopback by default. No tunnels or public exposure are created automatically.

Confirmation email setup without sender username/password: [EMAIL.md](EMAIL.md). No actual email is sent without the provider settings; the simulator never sends.
