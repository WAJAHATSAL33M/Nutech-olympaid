# NUTECH Olympiad V7 — Vercel-only edition

Complete standalone source based on the supplied V7 frontend and logos. The
backend uses Next.js Node.js route handlers, PostgreSQL (Neon integration or
another Vercel Marketplace Postgres provider), and private Vercel Blob. No
Cloudflare Workers, D1, R2, Hostinger, or external PHP server is required.
Live dashboard and tracking updates retain the existing 5-second polling.
The same CNIC may enter different sports, not twice in the same sport. Public
name/CNIC tracking returns all matching registrations with limited information.

## 1. Deploy
1. Extract the ZIP, upload all contents to a private Git repository. Do not upload
   real secrets, database exports, or .env.local.
2. In Vercel select Add New Project, import that repository, framework Next.js,
   project root = folder containing package.json, Node.js 22 or 24.
   Install npm ci; build npm run build. No custom server or start file.
3. Use an appropriate Vercel plan for an official paid-registration event;
   the scheduled hourly cleanup requires a plan that permits hourly cron.
4. In Vercel Storage/Marketplace connect a PostgreSQL database (e.g. Neon).
   Use the provider pooled DATABASE_URL or POSTGRES_URL. Prefer matching the
   database and function regions. Require verified TLS per provider instructions.
5. Create/connect a **Private** Vercel Blob store. Use its server-only
   BLOB_READ_WRITE_TOKEN or the connected project's supported credentials.
6. Add environment variables from .env.example. APP_ORIGIN is the exact HTTPS
   origin with no trailing slash. For preview testing use a separate database,
   Blob store, secrets and the actual HTTPS preview/staging hostname. Never
   reuse production records for testing.
7. Run schema.sql in the PostgreSQL provider's SQL console. Alternatively set
   DATABASE_URL in the local shell and run npm ci && npm run db:setup.
   This schema is safe to repeat and does not drop existing tables.
8. Generate independent 64-hex secrets, locally, three times:
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   Set ENCRYPTION_KEY, SETUP_TOKEN and CRON_SECRET. Preserve the existing
   encryption key if importing compatible encrypted records.
9. Redeploy. Test on staging, then add nutecholympiad.com in Vercel Project
   Settings > Domains and follow the provided DNS records. Do not cancel the
   old host or change live DNS before data migration and verification.

## 2. Admin setup
Visit https://YOUR-APP-ORIGIN/setup.html; enter setup token and create your
first Super Admin account (12–72 byte password). Setup is blocked once any
staff account exists. Remove SETUP_TOKEN after creation and redeploy.
Open Staff Login from the original homepage. Configure confirmed payment
account title/number in Settings before registration is accepted.
Create staff accounts for each officer; never share Super Admin credentials.

## 3. Uploads and storage
The original UI accepts JPEG/PNG/WebP source images up to 20 MB and optimizes
them client-side. The backend validates, decodes, strips metadata and re-encodes
images (2 MB max optimized size). Each image is uploaded individually as
a JSON request below the normal Vercel function payload limit. The API encrypts
the evidence (AES-256-GCM) before sending it to the private Blob store.
The one-time upload token expires after 1 hour, and the final registration
atomically consumes tokens in PostgreSQL. Only staff with allowed roles can
retrieve evidence; Blob URL and credentials are never exposed to participants.
The hourly authenticated /api/cleanup cron removes expired upload tokens/objects,
old rate buckets and expired sessions. It processes up to 100 objects per run.
For high traffic monitor pending uploads and adjust cleanup frequency/limits.
Ambiguous remote upload or transaction failures can leave storage orphans;
audit them before deleting any object. No automatic deletion of committed
evidence is implemented. Adopt an organizer-approved retention policy.

## 4. Security and operations
Same-origin POST, role checks, rate limits backed by Postgres, password hashes
(PBKDF2-SHA256, 600k iterations; legacy PHP bcrypt verification supported),
secure HttpOnly cookies, encryption and blind indexes, parameterized SQL,
and no-store API responses. A PostgreSQL transaction-level advisory lock
serializes writes (including pass issuance/capacity checks) across instances;
rate counters commit independently so failed requests still count. This
correctness-first design may queue writes during peak traffic. Load-test it.
Use Vercel Firewall for volumetric/rate-limit defense. Keep third-party analytics
off pages containing private data. Existing V7 frontend relies on inline handlers,
so CSP permits inline scripts/styles; a nonce-only CSP requires refactoring.

## 5. Existing records
This package creates a fresh PostgreSQL schema. It does NOT transfer existing
Hostinger/MySQL or D1 records, settings, staff or uploaded files automatically.
The encrypted payload format intentionally remains compatible with V7; MySQL
binary encrypted values must be converted to base64 TEXT, and encrypted evidence
uploaded to private Blob with references rewritten. Preserve the original key,
IDs, tracking hashes, and payment data. Do not import unconverted SQL dumps into
PostgreSQL. Test a migration on staging before DNS change. Existing sessions
are not migrated. No default admin/password is included.

## 6. Verification
npm ci
npm test
npm run check
npm run build
Tests use an embedded PostgreSQL engine (PGlite), in-memory object storage and
serialized test requests; they do not use a real Vercel Blob store or hosted
Postgres, or exercise a real distributed advisory lock. Test those on staging,
including a 12-player registration, concurrent issuance, private evidence,
replacement, staff revocation and cleanup, before launch.

## Optional Hostinger MySQL (Vercel remains the host)

Use a fresh MySQL database or explicitly migrate existing data: the old PHP
schema and encrypted payload formats are not interchangeable. In phpMyAdmin,
select the target database and import `schema-mysql.sql`. Verify all 15 tables
and the live_revision seed row. Set DB_ENGINE=mysql, DB_HOST, DB_PORT, DB_NAME,
DB_USER, DB_PASSWORD. The MySQL adapter requires verified TLS; if Hostinger
uses a private CA, supply its trusted PEM certificate in DB_SSL_CA. Do not
disable TLS checking. Allowlist the Vercel outbound IPs in Hostinger; do not
enable unrestricted remote access for sensitive data. Keep the current
encryption key and private Blob settings. PostgreSQL remains the default.
The database must be reachable before switching DB_ENGINE. This option
has not been tested against your live Hostinger database.
