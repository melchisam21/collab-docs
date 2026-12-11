# AI Workflow

## Tooling & Process

I used **Antigravity** for implementation, working step by step from a prioritized plan while I reviewed the code and tested every milestone myself. Rather than generating the entire application in one pass, each feature (document list, create/rename, Tiptap editor, sharing, file upload, tests, and error-handling audit) was scoped, implemented, and verified before moving on.

## Where AI Sped Things Up

AI accelerated the repetitive and integration-heavy parts of the build—setting up the Supabase CRUD queries, wiring the Tiptap v3 editor (`StarterKit` + `Underline` with Tailwind typography resets in `globals.css`), adding Next.js 16 `<Suspense>` boundaries for `useParams()`, and configuring Vitest to run an integration test against Supabase.

## Catching & Fixing a Subtle Bug

During the error-handling pass, we caught a silent edge case in `loadUsers()` (`components/DocumentList.tsx`): if Supabase returned `0` rows without throwing an error, `loadingUsers` finished and left the user-switcher dropdown stuck on `"Loading users..."` with disabled buttons and no explanation. Updating `loadUsers()` to check `loadedUsers.length === 0` and display `"No users found in the database."` in the inline alert banner made the failure visible immediately.

## Verification

I did not rely solely on `npx tsc --noEmit` or `npm run lint` passing. After each step, I ran the app locally (`npm run dev`) and manually tested the feature in the browser—verifying user switching, document creation/renaming, empty-title validation, Tiptap formatting and reload persistence, duplicate-share prevention, `.txt`/`.md` upload and invalid-file rejection—and verified the final state with `npm test` and `npm run build`.
