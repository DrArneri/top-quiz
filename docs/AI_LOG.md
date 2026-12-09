# AI Development Log

## Phase 1: Monorepo skeleton (2026-12-09)

### What was done
- Created monorepo structure with `/client` and `/server` directories
- Set up React 18 + Vite + TypeScript client with:
  - Tailwind CSS + PostCSS configuration
  - React Router
  - TanStack Query
  - Basic routing structure (Home page placeholder)
  - "Retro cinema arcade" color scheme (dark navy + amber accent)
- Set up NestJS server with:
  - Prisma 7 with better-sqlite3 adapter
  - Custom `prisma.config.ts` configuration
  - Complete database schema (Topics, Sources, Materials, Facts, Quizzes, Questions, Stats, Jobs, Attempts, Adaptation)
  - PrismaService with @Global PrismaModule
  - CORS enabled for client
  - API prefix `/api`
- Root package.json with `npm run dev` using concurrently
- Environment files (.env.example, server/.env)
- Basic .gitignore

### How to verify
```bash
npm install
cd server && npm install
cd ../client && npm install
cd ..
npm run db:setup  # Will be functional once migration is created
npm run dev       # Should start both server and client
```

Client should be at http://localhost:5173 (placeholder home page)
Server should be at http://localhost:3000/api

### Next steps
- Create initial Prisma migration
- Test that both dev servers start correctly
- Proceed to P2: Wikipedia/TMDB clients and popularity service
