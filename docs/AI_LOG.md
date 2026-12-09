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

---

## Phase 2: Wikipedia/TMDB clients, filtering, and popularity service (2026-12-09)

### What was done
- Created Wikipedia client with zod validation:
  - `getTopArticles()` with 3-day fallback on 404
  - `getArticleDetails()` with batching (20 per request) and continuation handling
  - `getArticlePageviews()` for 7-day view counts
  - Article filtering: service pages, ban words (from env), guard missing fields
  - Categories cleanup: strip "Категория:" prefix, filter service categories
- Created TMDB client with zod validation:
  - `getTrendingMovies()`, `getTrendingTV()`
  - `searchMulti()` for custom topics
  - `getMovieDetails()`, `getTVDetails()` with credits and images
  - Graceful degradation when API key not configured
- Created popularity service:
  - Log normalization: `min(100, round(log10(v+1)/log10(max+1)*100))`
  - Weight redistribution when signals unavailable
  - Breakdown storage with signal details (raw, normalized, contribution, source URLs)
  - Constants file with configurable weights (wiki 0.6, tmdb 0.4) and max values
- Implemented Topics module with full REST API:
  - `POST /api/topics/refresh` - fetch Wikipedia top + TMDB trending, compute popularity
  - `GET /api/topics?kind=` - list topics with filtering
  - `GET /api/topics/search?q=` - search Wikipedia + TMDB
  - `POST /api/topics/custom` - create custom topic from search results
  - `GET /api/topics/:id` - get topic with sources, materials, and popularity breakdown
- All JSON fields stored as strings with serialize/deserialize helpers

### How to verify
```bash
cd server && npm run build && npm run start:dev

# Test refresh (fetches top 20 Wikipedia articles)
curl -X POST http://localhost:3000/api/topics/refresh

# Test get topics
curl http://localhost:3000/api/topics

# Test get topic with breakdown
curl http://localhost:3000/api/topics/<topic-id>

# Test search
curl "http://localhost:3000/api/topics/search?q=Россия"
```

**Verified results**:
- ✅ 20 Wikipedia topics fetched with popularity scores (64-70)
- ✅ Popularity breakdown shows: raw views, log-normalized score, weight, contribution, source URL
- ✅ Weight redistribution working (TMDB unavailable → 100% weight to Wikipedia)
- ✅ Article filtering working (no service pages in results)
- ✅ All endpoints responding correctly

### Next steps
- Proceed to P3: Pipeline runner with job tracking and retry mechanism

---

## Phase 3: Pipeline runner, jobs, retry, and Gartic Phone UI (2026-12-09)

### What was done

**Backend - Pipeline Infrastructure:**
- Created pipeline service with 6-stage architecture:
  - Stage handlers: fetch → facts → generate → media → validate → save
  - Checkpoint system: saves progress after each successful stage
  - Retry mechanism: resumes from last failed stage using checkpoint
  - Stage status tracking: pending → running → done/failed with timestamps
- Implemented fetch stage:
  - Fetches Wikipedia article details (extract, thumbnail, categories, links)
  - Fetches 7-day pageviews data
  - Fetches TMDB movie/TV details with credits and images
  - Creates Source and Material records in database
  - Handles partial failures with warnings
- Implemented facts stage:
  - Structured extraction from Wikipedia (description, years, numbers, categories, links)
  - Category cleanup using WikipediaClient
  - TMDB structured facts (external ID, genres, cast)
  - LLM extraction placeholder (logs warning, uses template fallback)
  - Saves all facts to database with sourceIds and origin tracking
- Created Jobs module with REST API:
  - `POST /api/topics/:id/generate` - create generation job
  - `GET /api/jobs/:id` - get job status and stage details
  - `POST /api/jobs/:id/retry` - retry from failed stage
  - Async pipeline execution (non-blocking)
- Added `simulateFailure` option for demo:
  - Can simulate failure at any stage
  - Demonstrates failure UI and retry mechanism

**Frontend - Gartic Phone Aesthetic:**
- Installed react-spring for smooth animations
- Complete UI overhaul with Gartic Phone inspired design:
  - **Colors**: Vibrant purple primary, bright yellow secondary, teal accent
  - **Typography**: Titan One for headings (bold, uppercase), Poppins for body
  - **Shadows**: Playful offset shadows (Gartic-style 3D effect)
  - **Animations**: Bouncy spring animations using react-spring
- Home page with animated elements:
  - Bouncy title with scale + rotate animation
  - Staggered button trail animations
  - Gradient animated background
  - Decorative floating emoji with bounce
  - Wavy underlines and playful hover effects
- Added placeholder routes (Editor, Play) with consistent styling
- CSS utilities: shadow-gartic, btn-bounce, wavy-underline, bg-gradient-animated

### How to verify

**Backend:**
```bash
cd server && npm run start:dev

# Create a job with simulated failure
TOPIC_ID=$(curl -s http://localhost:3000/api/topics | jq -r '.[0].id')
curl -X POST http://localhost:3000/api/topics/$TOPIC_ID/generate \
  -H "Content-Type: application/json" \
  -d '{"simulateFailure": "facts"}'

# Check job status (should show fetch=done, facts=failed)
curl http://localhost:3000/api/jobs/<job-id> | jq '.stages'

# Retry the job
curl -X POST http://localhost:3000/api/jobs/<job-id>/retry

# Create successful job without simulation
curl -X POST http://localhost:3000/api/topics/$TOPIC_ID/generate \
  -H "Content-Type: application/json" -d '{}'
```

**Frontend:**
```bash
cd client && npm run dev
# Visit http://localhost:5173
```

**Verified results:**
- ✅ Pipeline runs all 6 stages with checkpoint saves
- ✅ Simulated failure stops at correct stage
- ✅ Retry resumes from failed stage (fetch stage skipped)
- ✅ Fetch stage creates sources and materials in database
- ✅ Facts stage extracts structured data (description, years, categories, links)
- ✅ Gartic Phone UI: vibrant colors, bouncy animations, playful shadows
- ✅ react-spring animations: smooth springs, staggered trails

### Next steps
- Proceed to P4: Quiz generators (all 5 mechanics)
