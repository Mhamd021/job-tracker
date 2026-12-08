# Job Application Tracker — API

Backend API for tracking job applications during a Germany job search.
NestJS, GraphQL (code-first), PostgreSQL, Prisma 7

## Stack
- **NestJS** — TypeScript backend framework
- **GraphQL** — API layer (code-first with @nestjs/graphql)
- **PostgreSQL** — primary database
- **Prisma v7** — ORM with pg adapter
- **JWT** — stateless authentication

## Setup
```bash
docker compose up -d postgres
cd server
cp .env.example .env        # then fill in real values
npm install
npx prisma migrate deploy 
npm run start:dev          
```
The compose password is a development default and the port is bound to localhost only.

## Architecture
```
Next.js Client
     ↓ GraphQL queries
NestJS API (port 3001)
     ↓ Prisma
PostgreSQL (Docker)
```
## Tests
```bash
npm run test:db                  
```
Integration tests run against a separate database (`TEST_DATABASE_URL`).
Guards refuse to run them against any other database.

## GraphQL API

### Auth
```graphql
mutation { register(input: { email: "", password: "" }) { access_token } }
mutation { login(input: { email: "", password: "" }) { access_token } }
```

### Applications
```graphql
query { applications(status: APPLIED) { id companyName jobRole status } }
query { application(id: "uuid") { companyName notes } }
query { stats { total byStatus { status count } } }

mutation { createApplication(input: { companyName: "", jobRole: "", status: APPLIED }) { id } }
mutation { updateApplication(input: { id: "", status: INTERVIEW }) { id status } }
mutation { deleteApplication(id: "") { id } }
```

## Design decisions
- **Ownership:** every query is scoped by the authenticated user's id; another user's record answers "not found".
- **Auth:** HS256 JWT, pinned algorithm, tokens without `sub` are refused. Stateless, so no revocation yet.
- **Validation:** Zod on register, login, create and update; status is a GraphQL enum.
- **Errors:** a central formatter hides internals from clients.
- **GraphQL exposure:** introspection and Playground are on only when `NODE_ENV` is `development` or `test`.
- **Status history:** every status change writes a `StatusHistory` row in the same transaction. Concurrent changes are guarded by a conditional update, so the loser gets a conflict error. History is recorded but not yet exposed by the API.
- **Delete:** a hard delete (history is deleted with it). Archiving was deferred because every read would need an `archivedAt` filter.
- **Indexes:** added for the list and filter queries; not benchmarked.


## Why GraphQL here?
The client asks for exactly the fields it needs from one typed endpoint,
and the schema is generated from the code. I also wanted to practise
code-first GraphQL with auth, validation and error handling around it.
