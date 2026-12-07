NOTE::  

[   solving the problem faced in vercel app where previously default branch was main but the source code in the master branch 
# Rangamati Risk Alert    ]

Risk zone reporting app for the Rangamati hill tracts.
Stack: static HTML frontend + Vercel serverless API (Node.js) + PostgreSQL. Login uses phone number + password (bcrypt) with a JWT in an HttpOnly cookie.

## Features in this version
- Register / log in / log out
- Report a risk zone (type, severity, area, GPS, radius, description)
- List active and resolved risk zones
- Reporter or admin can change severity and resolve or reopen a zone
- History of every change (stored in the database)

SMS alerts are the next step (see the marker comment in `api/risk-zones/index.js`).

## 1. Create the database
1. Create a free PostgreSQL database on **Neon** (neon.tech) or **Supabase**.
2. Open its SQL editor and run everything in `db/schema.sql`.
3. Copy the connection string (it looks like `postgresql://user:pass@host/db?sslmode=require`).

## 2. Run locally
```bash
npm install
npm i -g vercel
cp .env.example .env.local   # fill in DATABASE_URL and JWT_SECRET
vercel dev
```
Open http://localhost:3000

Generate a JWT secret with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## 3. Deploy to Vercel
1. Push this folder to a GitHub repository.
2. On vercel.com, choose **Add New > Project** and import the repo (no build settings needed; Framework Preset: Other).
3. Under **Environment Variables**, add `DATABASE_URL` and `JWT_SECRET`.
4. Deploy.

## 4. Make yourself an admin (optional)
After registering, run in the SQL editor:
```sql
UPDATE users SET role = 'admin' WHERE phone = '01XXXXXXXXX';
```

## API
| Method | Path | Purpose |
|---|---|---|
| POST | /api/auth/register | Create account and log in |
| POST | /api/auth/login | Log in |
| POST | /api/auth/logout | Log out |
| GET | /api/auth/me | Current user (null if logged out) |
| GET | /api/risk-zones?status=active\|resolved | List zones |
| POST | /api/risk-zones | Report a zone |
| PUT | /api/risk-zones/:id | Change severity, status, or description |
| GET | /api/history?zoneId= | Change history |
