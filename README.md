# Collab Docs

A lightweight collaborative document editor built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Tiptap**, and **Supabase**.

## Features

- **User Switcher**: Toggle between seeded users (`user1` / `user2`) with persistence in `localStorage`.
- **Document List**: View **My Documents** and **Shared with Me** with owner and last-updated info.
- **Create & Rename**: Create new documents and rename them with empty-title validation.
- **Rich Text Editor (Tiptap)**: Bold, Italic, Underline, Heading (H2), Bulleted List, and Numbered List, stored as `jsonb` in Supabase.
- **Document Sharing**: Share a document with another user (with duplicate-share prevention).
- **File Upload**: Import `.txt` or `.md` files into new documents.

## Prerequisites

- **Node.js** 20+
- A **Supabase** project with the following tables:
  - `users` (`id text primary key`, `name text`) — seeded with `user1` and `user2`
  - `documents` (`id uuid primary key`, `title text`, `content jsonb`, `owner_id text`, `created_at timestamptz`, `updated_at timestamptz`)
  - `shares` (`id uuid primary key`, `document_id uuid references documents`, `shared_with_user text`, `created_at timestamptz`)

> Note: Since authentication is mocked with a user switcher for this prototype, make sure RLS is disabled (or permissive `anon` policies are added) on `users`, `documents`, and `shares`.

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env.local` in the project root with your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

3. Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build for production
- `npm run lint` — Run ESLint
- `npm test` — Run the Vitest integration test (`__tests__/document.test.ts`)

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com).
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` under **Project Settings → Environment Variables**.
4. Deploy.
