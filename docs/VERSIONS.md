# Dependency verification

Checked against official documentation during implementation on 2026-11-15. Exact installed versions are pinned in `package-lock.json`; use `npm ci` for reproduction.

- Next.js 16.4.6: official App Router installation documentation lists TypeScript, App Router, React, ESLint and Tailwind setup, and a Node minimum of 20.9: https://nextjs.org/docs/app/getting-started/installation . This project sets a stricter **Node >=22.13** floor for the complete current tooling chain.
- React 19.3.1 (React DOM 19.3.1): official version history and API documentation cover the React 19 family, including `useActionState` and `useSyncExternalStore`: https://react.dev/versions . React and React DOM resolve to matching versions in the lockfile.
- Tailwind CSS 4.3.5 with `@tailwindcss/postcss`: official Next.js integration uses the PostCSS plugin and `@import 'tailwindcss'`: https://tailwindcss.com/docs/installation/framework-guides/nextjs . Tailwind's current dependency chain cannot build on the host's older Node 20.17; the verified build uses project-local Node 22.23.5.
- Supabase JS 2.57.4 and SSR 0.7.0: installed v2 client and SSR cookie integration follow official client setup and Next.js server-side documentation: https://supabase.com/docs/reference/javascript/installing and https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs . SDKs are pinned; actual Auth/Storage service interoperability is a separate credential-dependent check.
- PostgreSQL integration tests run on PostgreSQL 16 (Docker `postgres:16-alpine`), using real transactions, sorted row locks, advisory locks, RLS and unique constraints. Local Supabase CLI config targets PostgreSQL 17; that complete stack has not been started here.
- Use a supported LTS Node runtime: https://nodejs.org/en/about/previous-releases . The local runtime install in ignored `.tools/` does not modify system Node or security settings.
- Be Vietnam Pro is self-hosted from Fontsource; the font is provided under SIL Open Font License 1.1. Copyright/license retained in `BE-VIETNAM-PRO-OFL.txt`. Official specimen: https://fonts.google.com/specimen/Be+Vietnam+Pro ; original license: https://github.com/google/fonts/blob/main/ofl/bevietnampro/OFL.txt .

`npm audit` initially found a moderate lint-only transitive minimatch advisory. A scoped override updates the `@typescript-eslint/typescript-estree` minimatch dependency to patched 11.x; lint and build are rechecked afterward. The final audit result is recorded in TEST_RESULTS.md.

VNPAY integration source was requested at https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html but the documentation request timed out. The implemented sandbox signing and IPN flow must still be checked against the merchant's current official sandbox specification and exercised with valid sandbox credentials before calling it a functioning gateway connection.

- Portable setup pins Supabase CLI **3.1.0** in devDependencies. Local config uses `[local_smtp]` and `auth.email.enabled`, as required by current v3 documentation: https://supabase.com/docs/guides/local-development/cli/migrating-to-v3 . CLI version/help and config parsing were checked; the full local Supabase stack has not been launched during this handoff change.
