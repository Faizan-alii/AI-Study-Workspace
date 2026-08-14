# AI Study Workspace

An all-in-one AI-powered study environment. Upload your PDFs or notes and Gemini turns them into an interactive learning system: chat with your documents, generate summaries, quizzes, and flashcards, track your progress, and get a personalized study plan.

The product loop: **Upload → Understand → Practice → Evaluate → Improve → Return**

---

## 1. Product overview

| Feature | Description |
|---|---|
| Document upload | Drag-and-drop PDF/TXT/Markdown upload with live processing status |
| AI Chat | Ask questions about a document; answers are grounded in retrieved content, streamed token-by-token, with page-level source citations |
| Summaries | Quick / Detailed / Exam-focused summaries |
| Quizzes | Configurable MCQ / True-False / Multiple-select quizzes with per-topic scoring |
| Flashcards | AI-generated flashcards with a lightweight spaced-repetition review cycle |
| Study Plan | Day-by-day plan generated from exam date, available hours, and topics |
| Progress | Accuracy trends, strong/weak topics, and next-step recommendations |

## 2. Architecture — no database

This project deliberately uses **no database, no Redis, no vector database, no message broker, and no microservices**. Instead:

- **Persistence** — a small `JsonStore<T>` utility (`backend/src/common/utils/json-store.ts`) keeps an in-memory `Map` mirrored to a single JSON file per entity type under `backend/data/store/`. Reads are in-memory speed; writes are synchronous file writes.
- **File storage** — uploaded files live on disk under `backend/data/uploads/`.
- **Queueing** — an in-process `IngestionQueue` (array-based FIFO + a single worker loop) replaces Redis/BullMQ.
- **Search** — a local BM25-style keyword ranker over chunks replaces a vector database.
- **Rate limiting** — an in-memory fixed-window limiter replaces Redis-backed limiting.

This is a deliberate simplification for a single-process study tool, not a production multi-tenant SaaS. Section 9 documents how each piece would be swapped for real infrastructure if this needed to scale.

```mermaid
flowchart TD
    A[Browser - Next.js] -->|REST + SSE| B[NestJS API]
    B --> C[Documents Service]
    C --> D[In-Memory Ingestion Queue]
    D --> E[Ingestion Worker]
    E --> F[PDF/Text Extraction]
    F --> G[Semantic-first Chunking]
    G --> H[Local BM25 Search Index]
    B --> I[Gemini Service]
    H --> I
    I --> J[Gemini API]
    B --> K[JSON File Store]
```

## 3. Request lifecycle

Three distinct request strategies are used, matched to the nature of the operation:

**Fast request** (summary, flashcards, study plan)
```
Client → Controller → Service → GeminiService → Gemini API → Response
```

**Async request** (document upload)
```
Client → Upload Controller → Save file to disk → Enqueue ingestion job → Immediate 201 response
                                                        ↓
                                    Worker: extract → chunk → index → emit document.ready
                                                        ↓
                                    Client observes progress via SSE (GET /documents/:id/status)
```

**Streaming request** (AI chat)
```
Client → Chat Controller → SearchService (retrieve top-K chunks) → GeminiService.streamChat()
                                                                          ↓
                                                    Gemini streams tokens → SSE `token` events → browser renders incrementally
                                                                          ↓
                                                              SSE `sources` event → citations rendered
```

## 4. Async document ingestion pipeline

```mermaid
flowchart TD
    A[POST /documents/upload] --> B[Validate file type/size]
    B --> C[Persist StudyDocument metadata, status=uploaded]
    C --> D[Enqueue IngestionJob]
    D --> E[Return 201 immediately]
    D -.async.-> F[IngestionWorker picks up job]
    F --> G[ExtractionService: PDF/TXT/MD to text]
    G --> H[normalizeText]
    H --> I[splitIntoBlocks - heading detection]
    I --> J[buildChunks - pack blocks + overlap]
    J --> K[Persist DocumentChunk records]
    K --> L[status=ready, emit document.ready]
```

The controller never blocks on extraction/chunking — `DocumentsService.acceptUpload()` returns as soon as the job is queued. The frontend subscribes to `GET /documents/:id/status` (Server-Sent Events) to reflect `uploaded → extracting → chunking → indexing → ready` live, without a client polling loop.

Error handling: `ExtractionService` throws specific errors for empty documents, corrupt/password-protected PDFs, and unsupported file types; the worker catches these, stores a friendly `error` message on the document (status `failed`), and emits `document.processing.failed` — nothing is ever exposed to the client as a raw stack trace.

## 5. Event-driven flow

Application-level events (via `@nestjs/event-emitter`, no message broker) decouple the ingestion pipeline, chat, quizzes, and flashcards from anything that might want to react to them later (e.g. the Progress module's activity log):

```
document.uploaded → document.processing.started → document.text.extracted
  → document.chunked → document.ready | document.processing.failed
quiz.generated → quiz.completed
flashcards.generated
chat.message.answered
```

## 6. Chunking strategy

See `backend/src/documents/ingestion/chunking.util.ts` for the full implementation and inline reasoning. Summary:

1. Normalize whitespace and line endings.
2. Split into blocks along blank lines; classify short, title-case/numbered lines as headings using a small set of regex heuristics (`Chapter 3`, `2.1 Memory Management`, etc).
3. Greedily pack blocks into chunks up to `CHUNK_SIZE_CHARS`, always starting a fresh chunk at a heading so headings stay attached to the content that follows them rather than getting buried mid-chunk.
4. Carry the last `CHUNK_OVERLAP_CHARS` characters of a chunk into the next one, so an idea spanning a chunk boundary isn't lost when only one chunk is retrieved.

This avoids the two main failure modes of naive fixed-size chunking: cutting sentences/headings in half, and losing context at chunk boundaries.

## 7. Search architecture (no vector DB)

`backend/src/search/search.service.ts` implements a **BM25-style local keyword ranker**:

```
query → normalize → tokenize (stopword-filtered) → BM25 score every chunk → heading-match boost → top-K
```

This is not semantic search — it won't match pure paraphrases with zero shared vocabulary — but for study material, keyword/term overlap on technical vocabulary is a strong, free signal, and Gemini supplies the semantic reasoning on top of the retrieved chunks. The `SearchService.search()` interface (query in, ranked `DocumentChunk[]` out) is the only thing the rest of the app depends on, so swapping in embeddings + a real vector database later only means rewriting this one file.

## 8. Gemini integration

`backend/src/ai/gemini.service.ts` is the **only** place in the codebase that calls the Gemini API. It exposes `chat`, `streamChat`, `summarize`, `generateQuiz`, `generateFlashcards`, `generateStudyPlan`. Controllers never call Gemini directly.

- **Model selection**: `GEMINI_FAST_MODEL` for latency-sensitive, frequent calls (chat, quizzes, flashcards); `GEMINI_REASONING_MODEL` for exam-focused summaries and study plans (less frequent, benefits from stronger reasoning). Both are environment-configurable, never hardcoded.
- **Structured output**: quizzes, flashcards, and study plans are requested as strict JSON. `backend/src/ai/schemas/validators.ts` validates every field before it's ever persisted or sent to the frontend — malformed AI output throws `AiOutputInvalidError`, which the caller turns into a friendly "please try again" response rather than crashing or rendering broken data.
- **Prompting**: all prompts live in `backend/src/ai/prompts/prompts.ts` so wording is auditable in one place.

## 9. Streaming architecture

Chat responses stream over **Server-Sent Events**: `POST /documents/:id/chat` sets `Content-Type: text/event-stream` and writes `token` / `sources` / `done` / `error` frames as Gemini's stream yields text. The frontend (`lib/streaming/sse.ts`) reads the response body as a `ReadableStream` and parses SSE frames by hand (native `EventSource` only supports `GET`, and this endpoint needs a JSON body).

Document ingestion status also streams over SSE (`GET /documents/:id/status`), polling internal state every 800ms and closing automatically once the document reaches `ready`/`failed`.

## 10. Cost reduction

- Chat, summaries, and quizzes/flashcards only ever see the **top-K retrieved chunks**, never a full document.
- Summaries cap at the first 24 chunks; quizzes/flashcards cap at 16–18 chunks.
- Model selection (fast vs. reasoning) is chosen per task, not globally.
- All AI structured output is validated once rather than retried blindly on parse failure.

## 11. Rate limiting

In-memory, per-IP, fixed-window limiting via `@RateLimit()` (`backend/src/common/guards/rate-limit.guard.ts`):

| Route | Limit |
|---|---|
| Chat | 20 / minute |
| Quiz generation | 5 / minute |
| Flashcard generation | 5 / minute |
| Summary generation | 5 / minute |
| Study plan generation | 5 / minute |

Exceeding a limit returns `429` with a friendly message, not a raw error.

## 12. Scaling considerations

**Today:**
```
Browser → NestJS (single process) → In-memory queue → Worker (same process) → Gemini
```

**If this needed to scale:**
```
Browser → Load Balancer → NestJS instances → Redis-backed queue (BullMQ) → Worker pool
                                            → PostgreSQL (documents/quizzes/attempts)
                                            → Vector DB (Pinecone/Weaviate) for retrieval
```

None of the future-architecture pieces are implemented here — the point is that today's interfaces (`JsonStore`, `IngestionQueue`, `SearchService`) are narrow enough that each could be swapped for its production equivalent without touching the rest of the app.

## 13. Project structure

```
backend/
  src/
    documents/          # upload, metadata, ingestion pipeline
      ingestion/         # queue, worker, extraction, chunking
    search/              # BM25 local search
    ai/                  # GeminiService, prompts, structured-output validators
    chat/                # streaming chat endpoint
    summaries/
    quizzes/
    flashcards/
    study-plan/
    progress/            # derived stats + recommendations
    common/              # JsonStore, RateLimiter, filters, guards

frontend/
  app/                   # Next.js App Router pages (one per sidebar feature)
  components/            # ui/ (Button, Card, Input...), layout/ (Sidebar, AppShell), feedback/ (Toast, Skeletons)
  features/              # feature-specific components, grouped like the backend
  lib/                   # api client, SSE streaming helper, formatting utils
  hooks/                 # useAsync, useChatStream, useDocumentStatus
  types/                 # shared domain types mirroring backend DTOs
```

## 14. Local development

### Backend
```bash
cd backend
cp .env.example .env      # then set GEMINI_API_KEY
npm install
npm run start:dev         # http://localhost:3001
```

### Frontend
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev                # http://localhost:3000
```

### Environment variables

**backend/.env**
```
GEMINI_API_KEY=
GEMINI_FAST_MODEL=gemini-1.5-flash
GEMINI_REASONING_MODEL=gemini-1.5-pro
PORT=3001
CHUNK_SIZE_CHARS=1800
CHUNK_OVERLAP_CHARS=200
MAX_DOCUMENT_CHARS=400000
MAX_UPLOAD_SIZE_MB=25
SEARCH_TOP_K=6
```

**frontend/.env.local**
```
NEXT_PUBLIC_API_URL=http://localhost:3001
```

Without `GEMINI_API_KEY` set, the app still runs fully (upload, chunking, search, dashboard, progress all work) — AI-dependent endpoints return a clear "AI features are not configured yet" error instead of crashing.

## 15. Testing

```bash
cd backend
npm test
```

Covers: chunking strategy (heading detection, overlap, size limits), BM25 search ranking, the in-memory rate limiter, and validation of Gemini's structured JSON output (quiz/flashcard/study-plan schemas, including malformed-input recovery).

## 16. What's intentionally out of scope

Per the product brief: no database, no Redis, no vector database, no Kafka/RabbitMQ/BullMQ, no Kubernetes, no microservices, no complex auth. This is a single-user, single-process study tool designed to demonstrate real backend engineering fundamentals (async processing, event-driven design, streaming, structured-output validation, cost-aware AI usage) without infrastructure that a lightweight study tool doesn't need yet.
