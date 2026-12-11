"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import { createClient, DocumentRow, getErrorMessage, UserRow } from "@/lib/supabase";

const ACTIVE_USER_KEY = "collab_docs_active_user";

interface ShareWithDocumentRow {
  document_id: string;
  documents: DocumentRow | DocumentRow[] | null;
}

function extractDocument(
  relation: DocumentRow | DocumentRow[] | null
): DocumentRow | null {
  if (!relation) return null;
  return Array.isArray(relation) ? (relation[0] ?? null) : relation;
}

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function textToTiptapDoc(text: string) {
  const normalized = text.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  const content = lines.map((line) =>
    line.length > 0
      ? { type: "paragraph", content: [{ type: "text", text: line }] }
      : { type: "paragraph" }
  );

  return {
    type: "doc",
    content: content.length > 0 ? content : [{ type: "paragraph" }],
  };
}

export default function DocumentList() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [activeUserId, setActiveUserId] = useState<string>("");
  const [myDocuments, setMyDocuments] = useState<DocumentRow[]>([]);
  const [sharedDocuments, setSharedDocuments] = useState<DocumentRow[]>([]);
  const [loadingUsers, setLoadingUsers] = useState<boolean>(true);
  const [loadingDocs, setLoadingDocs] = useState<boolean>(false);
  const [creatingDoc, setCreatingDoc] = useState<boolean>(false);
  const [uploadingFile, setUploadingFile] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Load the seeded users once on mount and restore the active user from localStorage.
  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      setLoadingUsers(true);
      setError(null);

      try {
        const supabase = createClient();
        const { data, error: usersError } = await supabase
          .from("users")
          .select("id, name")
          .order("id");

        if (usersError) throw usersError;
        if (cancelled) return;

        const loadedUsers = data ?? [];
        setUsers(loadedUsers);

        if (loadedUsers.length === 0) {
          setError("No users found in the database.");
          return;
        }

        const savedUserId = window.localStorage.getItem(ACTIVE_USER_KEY);
        const validSaved = loadedUsers.find((u) => u.id === savedUserId);
        const initialUser = validSaved ?? loadedUsers[0];

        if (initialUser) {
          setActiveUserId(initialUser.id);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load users."));
        }
      } finally {
        if (!cancelled) {
          setLoadingUsers(false);
        }
      }
    }

    loadUsers();
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch "My Documents" and "Shared with Me" whenever the active user changes.
  useEffect(() => {
    if (!activeUserId) return;
    let cancelled = false;

    window.localStorage.setItem(ACTIVE_USER_KEY, activeUserId);

    async function loadDocuments() {
      setLoadingDocs(true);
      setError(null);

      try {
        const supabase = createClient();

        const [ownedRes, sharedRes] = await Promise.all([
          supabase
            .from("documents")
            .select("id, title, content, owner_id, created_at, updated_at")
            .eq("owner_id", activeUserId)
            .order("updated_at", { ascending: false }),
          supabase
            .from("shares")
            .select(
              "document_id, documents(id, title, content, owner_id, created_at, updated_at)"
            )
            .eq("shared_with_user", activeUserId),
        ]);

        if (ownedRes.error) throw ownedRes.error;
        if (sharedRes.error) throw sharedRes.error;
        if (cancelled) return;

        setMyDocuments(ownedRes.data ?? []);

        const uniqueSharedMap = new Map<string, DocumentRow>();
        for (const row of (sharedRes.data ?? []) as ShareWithDocumentRow[]) {
          const doc = extractDocument(row.documents);
          if (doc && !uniqueSharedMap.has(doc.id)) {
            uniqueSharedMap.set(doc.id, doc);
          }
        }

        const sharedDocs = Array.from(uniqueSharedMap.values()).sort(
          (a, b) =>
            new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
        );

        setSharedDocuments(sharedDocs);
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load documents."));
        }
      } finally {
        if (!cancelled) {
          setLoadingDocs(false);
        }
      }
    }

    loadDocuments();
    return () => {
      cancelled = true;
    };
  }, [activeUserId]);

  async function handleCreateDocument() {
    if (!activeUserId || creatingDoc) return;
    setCreatingDoc(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("documents")
        .insert({
          title: "Untitled Document",
          content: { type: "doc", content: [{ type: "paragraph" }] },
          owner_id: activeUserId,
        })
        .select("id")
        .single();

      if (insertError) throw insertError;
      if (!data?.id) throw new Error("Document was created without an ID.");

      router.push(`/docs/${data.id}`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create document."));
      setCreatingDoc(false);
    }
  }

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !activeUserId || uploadingFile) return;

    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith(".txt") && !lowerName.endsWith(".md")) {
      setError("Only .txt and .md files are supported.");
      return;
    }

    setUploadingFile(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const text = typeof reader.result === "string" ? reader.result : "";
        const title =
          file.name.replace(/\.(txt|md)$/i, "").trim() || "Untitled Document";

        const supabase = createClient();
        const { data, error: insertError } = await supabase
          .from("documents")
          .insert({
            title,
            content: textToTiptapDoc(text),
            owner_id: activeUserId,
          })
          .select("id")
          .single();

        if (insertError) throw insertError;
        if (!data?.id) throw new Error("Document was created without an ID.");

        router.push(`/docs/${data.id}`);
      } catch (err) {
        setError(getErrorMessage(err, "Failed to upload file."));
        setUploadingFile(false);
      }
    };

    reader.onerror = () => {
      setError("Failed to read the selected file.");
      setUploadingFile(false);
    };

    reader.onabort = () => {
      setError("File reading was cancelled.");
      setUploadingFile(false);
    };

    reader.readAsText(file);
  }

  const userNameById = Object.fromEntries(users.map((u) => [u.id, u.name]));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Collab Docs
          </h1>

          <div className="flex items-center gap-2">
            <label
              htmlFor="user-switcher"
              className="text-sm font-medium text-slate-600"
            >
              Logged in as:
            </label>
            <select
              id="user-switcher"
              value={activeUserId}
              onChange={(e) => setActiveUserId(e.target.value)}
              disabled={loadingUsers || users.length === 0}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
            >
              {users.length === 0 ? (
                <option value="">Loading users...</option>
              ) : (
                users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.id})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-8 px-6 py-8">
        {error && (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              My Documents
            </h2>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,text/plain,text/markdown"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={!activeUserId || uploadingFile || creatingDoc}
                className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploadingFile ? "Uploading..." : "Upload file"}
              </button>
              <button
                type="button"
                onClick={handleCreateDocument}
                disabled={!activeUserId || creatingDoc || uploadingFile}
                className="rounded-md bg-blue-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creatingDoc ? "Creating..." : "+ New Document"}
              </button>
            </div>
          </div>

          {loadingUsers || loadingDocs ? (
            <p className="text-sm text-slate-500">Loading documents...</p>
          ) : myDocuments.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              No documents yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
              {myDocuments.map((doc) => (
                <li key={doc.id}>
                  <Link
                    href={`/docs/${doc.id}`}
                    className="flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-slate-50"
                  >
                    <span className="font-medium text-slate-900">
                      {doc.title || "Untitled Document"}
                    </span>
                    <span className="text-xs text-slate-500">
                      Updated {formatDate(doc.updated_at)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
            Shared with Me
          </h2>

          {loadingUsers || loadingDocs ? (
            <p className="text-sm text-slate-500">Loading shared documents...</p>
          ) : sharedDocuments.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              No documents have been shared with you yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
              {sharedDocuments.map((doc) => (
                <li key={doc.id}>
                  <Link
                    href={`/docs/${doc.id}`}
                    className="flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-slate-50"
                  >
                    <div>
                      <p className="font-medium text-slate-900">
                        {doc.title || "Untitled Document"}
                      </p>
                      <p className="text-xs text-slate-500">
                        Owner: {userNameById[doc.owner_id] ?? doc.owner_id}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500">
                      Updated {formatDate(doc.updated_at)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
