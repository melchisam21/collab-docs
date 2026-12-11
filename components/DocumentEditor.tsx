"use client";

import { Content, JSONContent } from "@tiptap/react";
import Link from "next/link";
import { FormEvent, useEffect, useState, useSyncExternalStore } from "react";
import TiptapEditor from "@/components/TiptapEditor";
import {
  createClient,
  DocumentRow,
  getErrorMessage,
  ShareRow,
  UserRow,
} from "@/lib/supabase";

const ACTIVE_USER_KEY = "collab_docs_active_user";

const emptySubscribe = () => () => {};

function useActiveUserId(): string {
  return useSyncExternalStore(
    emptySubscribe,
    () => window.localStorage.getItem(ACTIVE_USER_KEY) ?? "",
    () => ""
  );
}

interface DocumentEditorProps {
  documentId: string;
}

export default function DocumentEditor({ documentId }: DocumentEditorProps) {
  const activeUserId = useActiveUserId();
  const [doc, setDoc] = useState<DocumentRow | null>(null);
  const [title, setTitle] = useState<string>("");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [shares, setShares] = useState<ShareRow[]>([]);
  const [selectedShareUserId, setSelectedShareUserId] = useState<string>("");
  const [sharing, setSharing] = useState<boolean>(false);
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [savingTitle, setSavingTitle] = useState<boolean>(false);
  const [savingContent, setSavingContent] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [contentStatus, setContentStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDocument() {
      setLoading(true);
      setError(null);

      try {
        const supabase = createClient();
        const [docRes, usersRes, sharesRes] = await Promise.all([
          supabase
            .from("documents")
            .select("id, title, content, owner_id, created_at, updated_at")
            .eq("id", documentId)
            .single(),
          supabase.from("users").select("id, name").order("id"),
          supabase
            .from("shares")
            .select("id, document_id, shared_with_user, created_at")
            .eq("document_id", documentId)
            .order("created_at", { ascending: true }),
        ]);

        if (docRes.error) throw docRes.error;
        if (usersRes.error) throw usersRes.error;
        if (sharesRes.error) throw sharesRes.error;
        if (cancelled) return;

        setDoc(docRes.data);
        setTitle(docRes.data.title);
        setUsers(usersRes.data ?? []);
        setShares(sharesRes.data ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load document."));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDocument();
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  async function handleRename(e?: FormEvent) {
    if (e) e.preventDefault();
    if (!doc || savingTitle) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Document title cannot be empty.");
      return;
    }

    setSavingTitle(true);
    setError(null);
    setStatusMessage(null);

    try {
      const supabase = createClient();
      const updatedAt = new Date().toISOString();

      const { data, error: updateError } = await supabase
        .from("documents")
        .update({ title: trimmedTitle, updated_at: updatedAt })
        .eq("id", doc.id)
        .select("id, title, content, owner_id, created_at, updated_at")
        .single();

      if (updateError) throw updateError;

      setDoc(data);
      setTitle(data.title);
      setStatusMessage("Title saved");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to rename document."));
    } finally {
      setSavingTitle(false);
    }
  }

  async function handleSaveContent(content: JSONContent) {
    if (!doc || savingContent) return;

    setSavingContent(true);
    setError(null);
    setContentStatus(null);

    try {
      const supabase = createClient();
      const updatedAt = new Date().toISOString();

      const { data, error: updateError } = await supabase
        .from("documents")
        .update({ content, updated_at: updatedAt })
        .eq("id", doc.id)
        .select("id, title, content, owner_id, created_at, updated_at")
        .single();

      if (updateError) throw updateError;

      setDoc(data);
      setContentStatus("Saved");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save document."));
    } finally {
      setSavingContent(false);
    }
  }

  const currentActorId = activeUserId || doc?.owner_id || "";
  const shareableUsers = users.filter((u) => u.id !== currentActorId);
  const effectiveShareTargetId =
    shareableUsers.find((u) => u.id === selectedShareUserId)?.id ??
    shareableUsers[0]?.id ??
    "";
  const userNameById = Object.fromEntries(users.map((u) => [u.id, u.name]));

  async function handleShare() {
    if (!doc || !effectiveShareTargetId || sharing) return;

    const targetName =
      userNameById[effectiveShareTargetId] ?? effectiveShareTargetId;

    const alreadyShared = shares.some(
      (s) => s.shared_with_user === effectiveShareTargetId
    );
    if (alreadyShared) {
      setShareMessage(`Already shared with ${targetName}`);
      return;
    }

    setSharing(true);
    setError(null);
    setShareMessage(null);

    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("shares")
        .insert({
          document_id: doc.id,
          shared_with_user: effectiveShareTargetId,
        })
        .select("id, document_id, shared_with_user, created_at")
        .single();

      if (insertError) throw insertError;

      setShares((prev) => [...prev, data]);
      setShareMessage(`Shared with ${targetName}`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to share document."));
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-3.5">
          <Link
            href="/"
            className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            &larr; Back to Documents
          </Link>

          {activeUserId && (
            <span className="text-xs font-medium text-slate-500">
              Logged in as <span className="text-slate-800">{activeUserId}</span>
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Loading document...</p>
        ) : !doc ? (
          <div className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
            Document not found.
          </div>
        ) : (
          <div className="space-y-6">
            <form
              onSubmit={handleRename}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
            >
              <label htmlFor="doc-title" className="sr-only">
                Document title
              </label>
              <input
                id="doc-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setStatusMessage(null);
                }}
                placeholder="Untitled Document"
                className="min-w-[220px] flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-lg font-semibold text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={savingTitle}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingTitle ? "Saving..." : "Save Title"}
              </button>
              {statusMessage && (
                <span className="text-xs font-medium text-emerald-600">
                  {statusMessage}
                </span>
              )}
            </form>

            <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="share-user"
                    className="text-sm font-medium text-slate-700"
                  >
                    Share with:
                  </label>
                  <select
                    id="share-user"
                    value={effectiveShareTargetId}
                    onChange={(e) => {
                      setSelectedShareUserId(e.target.value);
                      setShareMessage(null);
                    }}
                    disabled={shareableUsers.length === 0 || sharing}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                  >
                    {shareableUsers.length === 0 ? (
                      <option value="">No other users</option>
                    ) : (
                      shareableUsers.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.name} ({user.id})
                        </option>
                      ))
                    )}
                  </select>
                  <button
                    type="button"
                    onClick={handleShare}
                    disabled={!effectiveShareTargetId || sharing}
                    className="rounded-md border border-slate-300 bg-slate-800 px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sharing ? "Sharing..." : "Share"}
                  </button>
                  {shareMessage && (
                    <span className="text-xs font-medium text-slate-600">
                      {shareMessage}
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-500">
                  {shares.length === 0 ? (
                    <span>Not shared with anyone yet.</span>
                  ) : (
                    <span>
                      Shared with:{" "}
                      <span className="font-medium text-slate-800">
                        {shares
                          .map(
                            (s) =>
                              userNameById[s.shared_with_user] ??
                              s.shared_with_user
                          )
                          .join(", ")}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <TiptapEditor
              key={doc.id}
              initialContent={(doc.content as Content) ?? ""}
              onSave={handleSaveContent}
              saving={savingContent}
              savedMessage={contentStatus}
            />
          </div>
        )}
      </main>
    </div>
  );
}
