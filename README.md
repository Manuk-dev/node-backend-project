# E‑Signature Backend

A Node.js/TypeScript backend for an e‑signature platform. It exposes REST APIs for authentication, user management, file/folder/template handling, task tracking, notifications, payments/subscriptions, and integrates with Socket.IO for realtime features.

## Tech Stack
- Node.js + TypeScript
- Express
- Prisma (MongoDB provider)
- MongoDB (Atlas/local)
- Passport (Google OAuth 2.0)
- Socket.IO
- AWS S3 (file storage)
- Nodemailer (email)

## Prerequisites
- Node.js 18+ and npm
- MongoDB database (Atlas or local)
- AWS S3 bucket (if using file storage features)

## Environment Variables
Create a `.env` file in the project root. The app expects the following keys (names from the current codebase):

- Core
  - PORT
  - CLIENT_URL / FRONTEND_URL
- Database
  - MONGODB_URL
- Auth
  - JWT_SECRET
  - VERIFICATION_SECRET
- Email
  - EMAIL_ACCOUNT
  - EMAIL_SECRET (App Password)
  - EMAIL_SERVICE (e.g., gmail)
  - EMAIL_HOST (e.g., smtp.gmail.com)
- Firebase (optional features)
  - FIREBASE_API_KEY
  - FIREBASE_AUTH_DOMAIN
  - FIREBASE_PROJECT_ID
  - FIREBASE_STORAGE_BUCKET
  - FIREBASE_MESSAGEGING_SENDER_ID
  - FIREBASE_APP_ID
  - FIREBASE_MEASUREMENT_ID
- AWS
  - AWS_ACCESS_KEY_ID
  - AWS_SECRET_ACCESS_KEY
  - AWS_REGION
  - AWS_S3_BUCKET_NAME
- WhatsApp (optional features)
  - WHATSAPP_TOKEN
  - WHATSAPP_PHONE_NUMBER_ID
- Google OAuth
  - GOOGLE_CLIENT_ID
  - GOOGLE_CLIENT_SECRET
  - GOOGLE_CALLBACK_URL (e.g., http://localhost:8000/api/auth/google/callback)
- Cardcom (payments)
  - CARDCOM_BASE_URL
  - CARDCOM_TERMINAL_NUMBER
  - CARDCOM_API_NAME
  - CARDCOM_SUCCESS_REDIRECT
  - CARDCOM_FAIL_REDIRECT
  - CARDCOM_WEBHOOK_URL

Note: Do NOT commit real secrets. For safety, rotate any exposed keys and use a separate `.env.local` for development.

## Installation
```bash
# install dependencies
npm install

# generate Prisma client
npm run prisma:generate
```

## Running Locally
- Development (ts-node + nodemon):
```bash
npm run start:dev
```
- Alternative (ts-node without nodemon):
```bash
npm run start:network
```
- Production build and run:
```bash
npm run build
npm start
```
The server listens on PORT (default 8000) and mounts APIs under `/api`.

## API Routing Overview
Mounted under `/api`:
- /auth — authentication and OAuth
- /user — user profile and account
- /tasks — document/signing tasks
- /webhooks — external webhooks (payments, etc.)
- /clients — client records (protected)
- /folders — folder management (protected)
- /files — file handling (protected)
- /templates — template CRUD (protected)
- /batch — batch operations (protected)
- /dashboard — stats/metrics (protected)
- /notifications — user notifications (protected)
- /payments — payments and subscriptions (protected)
- /packages — subscription packages (protected)

Socket.IO is enabled and uses an authentication middleware. CORS is open by default (`*`) for development.

## Database
Prisma is configured with the MongoDB provider. Datasource URL is read from `MONGODB_URL`.

Schema location: `prisma/schema.prisma`

Generate client after schema changes:
```bash
npm run prisma:generate
```

## Linting & Formatting
```bash
npm run lint
npm run format
```

## Deployment Notes
- Ensure all required environment variables are provided securely.
- Build the project before starting in production (`npm run build` then `npm start`).
- Make sure the database and S3 credentials are set in the deployment environment.

## Security
- Rotate any secrets that may have been exposed in version control.
- Use environment-specific config and secret managers in production.

## License
ISC
