# Start here — run Tây Nguyên Harvest yourself

You can follow this guide without AI. The project includes the application, database migrations, sample products, **all 12 distinct product photos, one harvest/hero photo, and the SVG logo**. You do not need to find or download replacement images.

## 1. Install the prerequisites

- **Node.js 22.13 or later with npm**, preferably Node 22 LTS: https://nodejs.org/en/download . After installation, close and reopen your terminal.
- **Docker Desktop** for the full database version: https://www.docker.com/products/docker-desktop/ . Start Docker Desktop and wait until it reports that the engine is running. Windows should use Linux containers with the WSL2 backend. A full Supabase stack needs several GB of free disk space and roughly 7 GB RAM available for its services.
- **Git** only if you use the GitHub download method below: https://git-scm.com/downloads . Git is not required when using the provided ZIP.

Check Node in a terminal:

```sh
node --version
npm --version
```

Node should report `v22.13.0` or newer. You do not need a cloud Supabase account, a separately installed PostgreSQL server, an AI tool, a Gmail password, or a sender mailbox password for the local database and local Auth email inbox.

## 2. Get the project

### Option A: provided ZIP (no Git required)

Extract `tay-nguyen-harvest-handoff.zip` completely. Open a terminal in the extracted **`khuong-test`** folder, the folder containing `package.json` and this file.

- Windows: open that folder in File Explorer, click the address bar, type `powershell`, and press Enter.
- macOS: open Terminal, type `cd ` with a trailing space, drag the extracted `khuong-test` folder into Terminal, and press Return.
- Linux: use your file manager's “Open in Terminal” option, or `cd` to the extracted folder.

Run the commands from this folder, not from inside the ZIP viewer or the `scripts` subfolder.

### Option B: GitHub

```sh
git clone --branch feat/tay-nguyen-harvest https://github.com/Teppouyuri/TayNguyenHarvest.git khuong-test
cd khuong-test
```

If the repository is private, your GitHub account needs repository access. Do not paste GitHub tokens into chat or project files.

## 3. Set up and start the full local app

With Docker Desktop running:

```sh
npm run setup:local
npm run dev
```

Wait for setup to finish. The first run downloads npm packages and Supabase Docker images, so an Internet connection is required initially. The script installs the pinned Supabase CLI, starts local PostgreSQL/Auth/Storage, applies pending migrations, and writes generated connection keys privately into ignored `.env.local`. It does **not** reset an existing database or create a default admin password.

When the development server reports it is ready, open:

- **Website:** http://127.0.0.1:3000
- **Database dashboard (Supabase Studio):** http://127.0.0.1:54323
- **Local Auth email inbox:** http://127.0.0.1:54324

Keep this terminal open. In a **second terminal in the same folder**, run:

```sh
npm run jobs:local
```

This runs reservation-expiry and queued-email jobs once per minute. No Internet email is sent unless you separately configure the email provider.

### Simpler storefront demo without Docker

In a fresh extracted folder or clone with no Supabase configuration:

```sh
npm run setup:demo
npm run dev
```

This mode supports browsing, cart and explicitly labeled payment simulation. Its orders/inventory are temporary; it cannot provide real Auth accounts, farmer/admin operations or persistent database orders. The script refuses to erase an existing Supabase configuration to change modes.

## 4. Create your own test accounts

1. Open http://127.0.0.1:3000/tai-khoan and choose **Đăng ký**.
2. Enter a test email and a password of at least 10 characters. Supabase Auth manages the password.
3. Open http://127.0.0.1:54324 and open the signup confirmation message. Click its confirmation link. This message is captured **locally**; it does not arrive in your real mailbox.
4. Sign in and test an order using **COD** and **Nhận tại điểm** (pickup). Use fictional test customer information. These are classroom orders, not real purchases or deliveries.

For farmer/admin testing, create separate accounts the same way. In Supabase Studio, open **Authentication → Users** and copy the appropriate account's user ID. Then open **SQL Editor** and run the relevant statement after replacing the placeholder with that ID:

```sql
-- Only a trusted local database owner should do this.
update public.profiles set role = 'admin' where id = '<admin-user-uuid>';
update public.profiles set role = 'farmer' where id = '<farmer-user-uuid>';
update public.farmers set owner_id = '<farmer-user-uuid>' where id = 'vuon-nha-lan';
```

Sign into the matching account, then visit `/quan-tri` for admin or `/nha-vuon/quan-ly` for the farmer. No privileged account is automatically seeded.

## 5. Images, fonts and database contents

- All **13 photographs** are already in `public/images/`; the logo is `public/logo.svg`. The storefront uses these local files, not live stock-photo URLs. Photo credits and licenses are recorded in `docs/ASSETS.json` and the website's **Nguồn ảnh & ghi nhận** page.
- Be Vietnam Pro is installed by npm and served locally. You do not need a Google Fonts account or manual font installation.
- Three SQL migrations and `supabase/seed.sql` are included. A fresh database starts with 12 products, 24 fixed-weight variants, fictional farmers and delivery rules.
- Each computer creates its **own** users, orders, inventory changes and uploads. GitHub does not synchronize database contents. To see the same orders on two computers, configure one shared Supabase development project; see `docs/OTHER_COMPUTER.md`.
- Existing users, passwords, private uploads and API keys from someone else's computer are intentionally not included in the ZIP.

## 6. What is optional

Real Internet confirmation emails need a Resend API key, authorized sender/domain and signed Supabase Auth hook configuration. No SMTP username or sender mailbox password is used; follow `docs/EMAIL.md` when ready. The local Auth inbox works without that setup.

VNPAY needs separate **sandbox-only** credentials and a reachable callback endpoint. Connected Supabase mode does not enable the simulator's payment buttons. Use COD first; no live payment mode exists.

## Troubleshooting

| Problem                                   | What to do                                                                                                                                                                          |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node` or `npm` is not recognized         | Install Node 22.13+ and reopen the terminal.                                                                                                                                        |
| Node version is too old / “Bad CPU type”  | Select a supported Node installation for your computer's CPU; on Apple Silicon, use the arm64 Node installer. Do not disable macOS security protections.                            |
| Docker is not ready                       | Open Docker Desktop and wait for its engine; rerun `npm run setup:local`.                                                                                                           |
| Setup seems slow                          | First startup downloads multiple images. Wait for its completion message. On failure, inspect the named `.data/` log locally; it may contain local credentials, so do not share it. |
| Setup refuses a hosted configuration      | It is preserving existing settings. Use a new extracted folder/clone for an independent local instance.                                                                             |
| Port is already in use                    | Stop the other program using that port, then rerun. The project uses app port 3000 and Supabase ports 54320–54324. Do not terminate unrelated work without checking it first.       |
| Signup email is missing from Gmail        | Local Auth email is captured at http://127.0.0.1:54324, not sent to Gmail.                                                                                                          |
| Admin/farmer access is denied             | Confirm the account's email, assign its role in Studio as described above, and sign in to that account.                                                                             |
| Pictures are missing                      | Fully extract the ZIP and confirm `public/images/` contains 13 `.jpg` files. Run setup from the folder containing `package.json`. No asset-download command is needed.              |
| Pending online stock never releases       | Keep `npm run jobs:local` running with the app.                                                                                                                                     |
| An OS or browser security warning appears | Stop and investigate the warning. Do not disable protection or bypass the warning to run this project.                                                                              |

## Stop and restart later

Stop the app and worker with Ctrl+C in their terminals. Stop Supabase without resetting its data:

```sh
npm exec -- supabase stop
```

Next time, start Docker Desktop, run `npm run setup:local`, then `npm run dev` and `npm run jobs:local` in separate terminals. Do **not** use `supabase db reset` for routine startup: it deletes local database data. Do not point `npm run test:db` at your app's actual Supabase database; that test suite only uses its own disposable fixture database.

The app's type/lint/build checks, unit tests, PostgreSQL concurrency/RLS scenarios and demo HTTP flow were tested locally. Clean-copy demo setup was tested. Full Supabase stack startup and Windows execution have not been verified on every target computer; external email and VNPAY delivery require their separate configuration and end-to-end checks. More detail: `docs/OTHER_COMPUTER.md`, `docs/TEST_RESULTS.md`, and `docs/CLASS_DEMO.md`.
