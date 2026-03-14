# CodeAnalyzer AI

## Overview

A full-stack AI-powered code analysis and security scanning platform for developers. Built as a pnpm workspace monorepo.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/codeanalyzer)
- **Backend API**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM
- **Auth**: JWT + bcryptjs
- **AI**: Replit AI Integrations (OpenAI gpt-5.2) via @workspace/integrations-openai-ai-server
- **Validation**: Zod, drizzle-zod
- **API codegen**: Orval (from OpenAPI spec)
- **Animations**: Framer Motion
- **Charts**: Recharts
- **Syntax highlighting**: react-syntax-highlighter

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── codeanalyzer/       # React + Vite frontend (serves at /)
│   └── api-server/         # Express API server (serves at /api)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   └── integrations-openai-ai-server/ # OpenAI AI integration
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Database Schema

- **users** - User accounts (id, username, email, passwordHash, timestamps)
- **projects** - Code projects (id, userId, name, language, sourceType, codeContent, qualityScore, status)
- **analysis_results** - Analysis data (qualityScore, securityScore, issues, vulnerabilities, suggestions)
- **chat_messages** - AI conversation history (userId, projectId, role, content)

## API Routes

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (JWT required)
- `GET/POST /api/projects` - List/create projects
- `GET/DELETE /api/projects/:id` - Get/delete project
- `POST /api/analysis/analyze` - Analyze code (runs static analysis + AI)
- `GET /api/analysis/results/:projectId` - Get analysis results
- `POST /api/ai/chat` - Chat with AI assistant
- `GET /api/ai/history/:projectId` - Get chat history
- `GET /api/reports/list` - List all reports
- `GET /api/reports/:projectId` - Get full report

## Frontend Pages

- `/` - Landing page with hero, features, CTA
- `/login` - Login form
- `/signup` - Registration form
- `/dashboard` - User dashboard with stats and recent projects
- `/analyze` - Code upload/paste for analysis
- `/results/:projectId` - Analysis results with scores, issues, vulnerabilities
- `/projects` - All projects list
- `/ai` - AI chat assistant
- `/reports` - Reports list
- `/cicd` - CI/CD pipeline status (simulated)

## Environment Variables

- `DATABASE_URL` - PostgreSQL connection string (auto-provisioned)
- `JWT_SECRET` - JWT signing secret (defaults to hardcoded value, set in prod)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` - Replit AI proxy URL (auto-provisioned)
- `AI_INTEGRATIONS_OPENAI_API_KEY` - Replit AI key (auto-provisioned)
- `PORT` - Server port (auto-assigned)

## Code Analysis Features

- Static analysis for security vulnerabilities (SQL injection, XSS, hardcoded secrets, etc.)
- Code quality checks (var usage, loose equality, empty catch, deep nesting, etc.)
- AI-powered code review and suggestions using gpt-5.2
- Four quality scores: overall quality, security, maintainability, performance

## Root Scripts

- `pnpm run build` - Typecheck + build all packages
- `pnpm run typecheck` - Full typecheck
- `pnpm --filter @workspace/api-spec run codegen` - Regenerate API client from OpenAPI spec
- `pnpm --filter @workspace/db run push` - Push DB schema changes
