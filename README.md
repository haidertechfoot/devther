This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

# DEVTHER — From Campus to Industry

DEVTHER is a global student-to-industry community and professional development ecosystem designed to bridge the gap between academic education and real-world industry requirements.

## 🚀 Quick Start

### 1. Prerequisites

- **Node.js**: 18.x or later
- **Database**: [Neon](https://neon.tech) (Lakebase Postgres)
- **Package Manager**: `npm` (preferred)

### 2. Environment Setup

Create a `.env.local` file in the root directory. Since we use **Neon**, you can pull your environment variables directly if you have the CLI installed:

```bash
# Pull Neon environment variables
npx neon env pull --file .env.local
```

Required variables:

- `DATABASE_URL`: Your Neon Postgres connection string.
- `NEXT_PUBLIC_APP_URL`: Defaults to `http://localhost:3000` for local development.
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`: For social authentication.

### 3. Install Dependencies

```bash
npm install
```

### 4. Database Migration & Seed

```bash
# Sync database schema
npx prisma migrate dev

# Seed initial roles and permissions
npx tsx src/infrastructure/database/seed.ts
```

### 5. Run Development Server

```bash
npm run dev
```

---

## 🌐 Application Architecture

### Local Access

- **Frontend/API**: [http://localhost:3000](http://localhost:3000)
- **API Base**: `http://localhost:3000/api/v1`

### Key Routes

- **Public**: `/`, `/about`, `/explore`
- **Auth**: `/login`, `/register`, `/onboarding`
- **Platform**: `/feed`, `/communities`, `/questions`, `/opportunities`
- **User**: `/u/[username]`, `/settings`, `/messages`
- **Admin**: `/admin` (Requires PLATFORM_ADMIN or SUPER_ADMIN role)

### API Endpoints (v1)

- **Authentication**: `/api/auth/[...all]` (Managed by Better Auth)
- **Onboarding**: `POST /api/v1/onboarding`
- **Universities**: `GET/POST /api/v1/universities`
- **Profiles**: `GET/PUT /api/v1/profiles`

---

## 🛠 Technology Stack

- **Framework**: [Next.js 16](https://nextjs.org) (App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Database**: [PostgreSQL](https://www.postgresql.org/) via [Neon](https://neon.tech)
- **ORM**: [Prisma](https://www.prisma.io/)
- **Authentication**: [Better Auth](https://www.better-auth.com/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/)
- **Validation**: [Zod](https://zod.dev/)

---

## 📂 Project Structure

```text
src/
├── app/               # Next.js App Router (Pages & API Routes)
├── modules/           # Domain-driven business logic
│   ├── identity/      # Auth & RBAC
│   ├── communities/   # Discussion groups
│   ├── careers/       # Jobs & Internships
│   └── ...            # Other product modules
├── infrastructure/    # External service integrations
│   ├── database/      # Prisma client & seeding
│   └── storage/       # S3-compatible file handling
└── shared/            # Common utilities, UI components, & hooks
```

---

## 🛡 Security & Authorization

- **RBAC**: Implemented via [permissions.ts](file:///Users/apple/Haider%20Personal/Tecrupt/Product/devther/src/shared/authorization/permissions.ts).
- **Session Management**: Handled securely by Better Auth with database persistence.
- **Resource Protection**: API routes and Server Components verify session and permissions before execution.

---

## 🧪 Development Workflow

1. **Branch-First Development**: Create a Neon branch for every feature.
2. **Schema Changes**: Update `prisma/schema.prisma` and run `npx prisma migrate dev`.
3. **Deployment**: Use `npx neon deploy` to push infrastructure changes.

---

## Docker Quick Start

```bash
cp .env.example .env
npm install
npm run docker:up
```

The stack provides:

- Next.js frontend/API: http://localhost:3000
- Adminer: http://localhost:8081
- PostgreSQL: localhost:5433

Database credentials from `.env`:

- System: PostgreSQL
- Server: postgres
- Database: devther
- Username: devther
- Password: devther_local_password

Useful commands:

```bash
npm run db:push
npm run db:seed
npm run docker:logs
npm run docker:down
```
The Docker stack is now running:

Frontend/API: http://localhost:3000
Adminer: http://localhost:8081
PostgreSQL: localhost:5433
Database: devther
PostgreSQL container is healthy
Prisma schema is synchronized
Seed data completed successfully
Auth, communities, and feed routes are served by Docker
Adminer login:

System: PostgreSQL
Server: postgres
Username: devther
Password: devther_local_password
Database: devther