# Architecture

## Stack & Rationale

This application is built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Tiptap**, and **Supabase** (`@supabase/supabase-js`). I chose this stack to reuse patterns I was already familiar with from a prior project, allowing me to move quickly within a tight 4–6 hour window without spending time learning new frameworks. Next.js handles routing (`/` for the document list and `/docs/[id]` for the editor), Tiptap provides a clean rich-text editor whose state serializes directly to `jsonb` (`editor.getJSON()`), and Supabase backs the `users`, `documents`, and `shares` tables directly from the client.

## Priorities & Tradeoffs

I prioritized the core end-to-end document workflow: user switching, creating and renaming documents, rich-text formatting (bold, italic, underline, H2 headings, bulleted/numbered lists), saving and reloading `jsonb` content, sharing documents between users, `.txt`/`.md` file import, inline error handling, and one automated integration test. To keep scope tight and maintainable, I explicitly deprioritized real authentication (using a `localStorage`-persisted user switcher instead), real-time collaboration/live cursors, version history, comments, and `.docx` parsing.

## Supabase Permission Issues & Diagnosis

Early in development, the document list page failed to load users with a generic error banner because Supabase returns plain `PostgrestError` objects rather than `Error` instances. Adding a `getErrorMessage()` helper to surface the actual error message, code, and hint exposed two Supabase permission issues: default Row Level Security (RLS) blocking `anon` reads/writes, and missing table grants for the prototype role. Disabling RLS (and ensuring grants were in place for the mocked-user scope) resolved both issues, and keeping `getErrorMessage()` wired into every Supabase call ensured any future failures surface directly in the UI.
