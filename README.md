# ZYVORA — Full-Stack Luxury E-Commerce Platform

Complete full-stack React + Express storefront for **ZYVORA**, featuring Cash on Delivery checkout, server-side price & stock validation, unique order tracking numbers (`ZYV-YYYY-XXXXXX`), customer support + WhatsApp integration, and a protected `/admin` management dashboard.

## Local Setup in VS Code

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your values:
   - `ADMIN_USERNAME` (default: `ehsanali`)
   - `ADMIN_PASSWORD` (strong password for `/admin`; if omitted in first-run preview, `/admin` shows a one-time setup form to claim and hash your password)
   - `SESSION_SECRET` (random signing secret for admin session tokens)
   - `OWNER_EMAIL` (store owner inbox receiving order confirmations)
   - `WHATSAPP_NUMBER` (digits only with country code, e.g. `923001234567`)
   - Optional `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` for live email delivery

3. **Start the full-stack server**
   ```bash
   npm run dev
   ```
   Opens on `http://localhost:3000`.

## Database & Persistence

- **Live Preview Database**: Uses the provisioned **Firebase Firestore** project (`firebase-applet-config.json` + hardened `firestore.rules`) for cloud persistence of guest orders, support inquiries, and newsletter signups, alongside the Express server's atomic JSON store (`data/zyvora-db.json`) for instant admin CRUD, image uploads, and protected server-side sessions.
- **External Supabase PostgreSQL Migration**: Ready-to-run SQL schema and RLS policies are included at `database/supabase_schema.sql` for deploying with Supabase PostgreSQL & Storage.
