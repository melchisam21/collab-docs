# Submission Notes — Collab Docs

## What's Included

- **Source Code**: Next.js (App Router), TypeScript, Tailwind CSS, Tiptap (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-underline`), and Supabase (`@supabase/supabase-js`).
- **Setup Guide**: [README.md](./README.md) with prerequisites, `.env.local` configuration, local run/test commands, and Vercel env var instructions.
- **Architecture Note**:
  - **Frontend**: `app/page.tsx` renders `components/DocumentList.tsx` (user switcher persisted in `localStorage`, "My Documents", "Shared with Me", "+ New Document", and `.txt`/`.md` file upload). `app/docs/[id]/page.tsx` wraps `components/DocumentEditor.tsx` and `components/TiptapEditor.tsx` in `<Suspense>` for editing, renaming, saving, and sharing.
  - **Backend (Supabase)**: `lib/supabase.ts` provides `createClient()` and shared error formatting (`getErrorMessage()`), reading and writing directly to `users`, `documents` (`content` stored as `jsonb`), and `shares`.
- **AI Workflow Note**: Built iteratively in small, testable steps (document list -> create/rename -> Tiptap editor & save -> sharing -> file upload -> Vitest test -> error-handling audit), verifying TypeScript, ESLint, and browser behavior after each step.

## What's Working

1. **Create & Rename Documents**: Create new documents from the list page, rename them on `/docs/[id]`, and validate against empty titles with inline UI errors.
2. **Tiptap Rich-Text Editing**: Toolbar with Bold, Italic, Underline, Heading (H2), Bulleted List, and Numbered List, including active button states.
3. **Save & Reload**: Saves `editor.getJSON()` to `documents.content` (`jsonb`) in Supabase and reloads formatting intact when reopened or refreshed.
4. **Document Sharing**: Share a document with the other seeded user (`shares` table), prevent duplicate share rows with an inline message, and display shared documents under **Shared with Me** with owner name and timestamp.
5. **File Upload (`.txt` / `.md`)**: Reads `.txt` or `.md` files in the browser with `FileReader`, creates a new document pre-filled with the text, and shows an inline error for unsupported file types.
6. **Automated Test**: `npm test` runs `__tests__/document.test.ts` (Vitest) to create a document in Supabase, read it back, assert `title` and `owner_id`, and clean up the test row.

## What's Incomplete / Known Issues

- **Vercel Production Deployment (`404 NOT_FOUND`)**: The deployed Vercel URL returned a persistent `404 NOT_FOUND` on the root route despite `npm run build` succeeding cleanly locally, clean Vercel build logs, and `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` configured in Vercel. All features were verified end-to-end locally (`npm run dev`, `npm run build`, `npm run lint`, and `npm test`).

## What I'd Build Next (2–4 Hours)

1. **Resolve the Vercel 404 deployment issue** (e.g., isolating Next.js 16 `cacheComponents` / `partialPrefetching` config behavior on Vercel).
2. **Add real authentication** using Supabase Auth and re-enable Row Level Security (RLS) policies scoped to `auth.uid()` instead of the mocked user switcher.
3. **Expand file format support** (e.g., `.docx` import/export) alongside basic collaboration polish.
