# EasySLR: Article Review Workspace

A full-stack product slice for managing systematic literature review workflows. This application allows researchers to create workspaces (Projects), import articles via Excel (`.xlsx`), and review them using a streamlined table-driven interface.

## 🌍 Live Deployment
- **URL:** [https://d35s270qlgjufl.cloudfront.net](https://d35s270qlgjufl.cloudfront.net)
- **Demo Credentials:** You can register a new account on the live site to provision your own isolated organization, or use a dummy email during sign-up to test the flow.

### Deployment Architecture & Notes
- **Infrastructure**: Deployed on AWS using **SST (Serverless Stack)**. The Next.js frontend and API are hosted via AWS CloudFront and AWS Lambda (`OpenNext`), providing a fully serverless, auto-scaling edge application.
- **Database**: The database is hosted on **Neon (Serverless Postgres)**.
- **Secrets Management**: Sensitive environment variables (`DATABASE_URL`, `AUTH_SECRET`) are injected directly into the Lambda environment via SST at deploy-time. In a larger production team setup, I would store these in AWS SSM Parameter Store and have SST pull them dynamically (`sst.Secret`).
- **Database Migrations**: Handled locally via `prisma db push` during deployment to keep the Neon database in sync. In a CI/CD pipeline (like GitHub Actions), I would run `prisma migrate deploy` before the SST deploy step to ensure schema parity.
- **Logs & Failure Modes**: Application logs (including tRPC backend errors) are captured automatically in **AWS CloudWatch** under the Lambda function's log group. If the DB connection fails, the frontend gracefully shows a generic error boundary, and the specific Prisma error is logged securely in CloudWatch.
- **Costs**: This architecture is effectively **$0/month** at baseline. AWS Lambda, CloudFront, and Neon Postgres all operate on pay-per-request / scale-to-zero pricing models, which is incredibly cost-efficient for this type of B2B workflow.
## 🚀 Setup & Local Development

This project uses the **T3 Stack** (Next.js, Tailwind, tRPC, Prisma). 

### Prerequisites
- Node.js (v18+)
- PostgreSQL (Local or hosted via Supabase/Neon)

### Installation

1. **Clone & Install**
   ```bash
   git clone <repo-url>
   cd EasySLR
   npm install
   ```

2. **Database Setup**
   Ensure you have a Postgres database running. Update the `.env` file in the root directory:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/easyslr"
   ```

3. **Migrate & Generate Client**
   ```bash
   npx prisma db push
   npx prisma generate
   ```

4. **Run Dev Server**
   ```bash
   npm run dev
   ```
   Navigate to `http://localhost:3000`. You will be automatically redirected to `/auth/signin`. Register a new account to begin!

---

## 🏗 Architecture & Data Modeling

### Tech Stack Choices
- **Next.js (App Router)**: Fast, server-rendered React.
- **tRPC**: Provides end-to-end type safety between the client and server without needing a separate GraphQL or REST schema.
- **Prisma & PostgreSQL**: Robust relational data modeling.
- **NextAuth (Credentials)**: Chosen to allow simple local sign-ups for reviewers without requiring OAuth configuration for the reviewer.
- **XLSX (SheetJS)**: Used for client-side parsing of Excel files to offload processing from the server.

### Domain Model
The database is strictly modeled around isolation and project scoping:
- `Organization`: Automatically provisioned when a user signs up.
- `Project`: Belongs to an Organization.
- `ProjectMembership`: A join table linking `User` and `Project` with a `Role` (OWNER, REVIEWER). This enforces **authorization boundaries**.
- `Article`: Belongs to a Project. Contains a compound unique key `@@unique([pmid, projectId])`.
- `Review`: Links a `User`, an `Article`, and a `Decision` (INCLUDE/EXCLUDE/MAYBE/PENDING).

---

## 🔒 Authorization Boundaries

Security is enforced **server-side** via tRPC middleware and explicit queries:
1. All data routes use `protectedProcedure` (NextAuth session required).
2. Inside the tRPC mutations (`article.bulkCreate`, `review.upsert`, `project.get`), we query `ctx.db.projectMembership` to verify that `ctx.session.user.id` is explicitly a member of the requested `projectId`. 
3. If no membership exists, a `TRPCError(FORBIDDEN)` is thrown, preventing unauthorized access even if someone manipulates hidden UI controls.

---

## 📥 Import Handling & Validation

Article imports are handled via the `sample_article_import.xlsx` file.

**Validation Choices:**
1. **Client-Side Extraction**: We use `xlsx` to parse the file in the browser. We map the exact column names (e.g., `"Publication Year"`) to our Prisma schema.
2. **Skipping Incompletes**: If a row lacks a `PMID` or `Title`, it is filtered out on the client. Other missing data (like DOI or PMCID) defaults to `undefined` (mapped to `NULL` in the DB) to ensure we don't reject valid but sparse PubMed exports.
3. **Duplicate Handling**: We utilize Prisma's `createMany({ skipDuplicates: true })`. Because of our `@@unique([pmid, projectId])` constraint, if a user uploads the same Excel file twice, the database silently ignores the duplicates while inserting any net-new rows.

---

## ⚖️ Tradeoffs & Assumptions

1. **Client-side vs Server-side parsing**: I chose to parse the `.xlsx` file on the client. *Tradeoff*: Large files (e.g., 50MB+) might freeze the browser tab, but it saves server bandwidth and CPU. For a production app handling massive datasets, a presigned S3 upload + background worker (e.g., Inngest) would be better.
2. **Organizations**: Assumed every user needs a workspace, so an Organization is auto-provisioned upon registration to reduce onboarding friction.
3. **Review State**: A review is modeled as a separate table (`Review`) rather than a column on `Article`. *Why?* Because Systematic Reviews require multiple researchers blindingly reviewing the same article. Our schema supports this out of the box (`@@unique([articleId, userId])`).

---

## 🤖 AI Usage Policy Disclosure

This project was built iteratively with the assistance of AI (Google DeepMind Agent / Claude 3.5 Sonnet / Gemini 3.1 Pro).

**What was AI-assisted:**
- **Scaffolding & Boilerplate**: Generating the Next.js UI structure and Tailwind styling.
- **Prisma Schema**: Prompting for best practices on joining tables for ProjectMemberships.
- **Excel Parsing**: I requested an AI to generate the exact mapping logic for the provided PubMed column headers.

**What I personally verified:**
- I manually tested the Auth flow (JWT session persistence).
- I verified the database constraints (`skipDuplicates`) by attempting to upload the same file twice.
- I enforced the server-side Authorization logic.

**AI Correction Example:**
- The AI initially suggested parsing the file using `papaparse` (which only works for `.csv`). I caught this discrepancy since the assignment explicitly requested Excel (`.xlsx`) support, rejected the code, and instructed the AI to pivot to `read-excel-file` / `xlsx` instead.

---

## ⏱️ Approximate Time Spent
~8 to 10 focused hours.

---

## 🔮 What I Would Improve Next

If given more time, I would focus on:
1. **Advanced Workflow Memory & Filtering**: Currently, all articles (both reviewed and unreviewed) are displayed in a single master list. To make the review flow much more efficient, I would add robust filtering to hide "already marked" articles. This would allow a researcher to focus strictly on a "Pending" queue, picking up exactly where they left off in previous sessions.
2. **Conflict Resolution UI**: Since our schema supports multiple users blindly reviewing the same article, I would build a managerial view showing where User A said "INCLUDE" but User B said "EXCLUDE", allowing a Project Owner to cast a tie-breaking vote.
3. **Bulk Actions & Keyboard Shortcuts**: Implementing keyboard shortcuts (e.g., pressing `1` for Include, `2` for Exclude) and shift-click bulk selection to rapidly categorize batches of obviously irrelevant articles.
4. **Pagination / Infinite Scroll**: The `article.list` query currently returns all articles at once. I would implement `useInfiniteQuery` in tRPC coupled with cursor-based pagination in Prisma to gracefully handle massive projects with 10,000+ imported articles.
