"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import DocumentEditor from "@/components/DocumentEditor";

function DocumentPageContent() {
  const params = useParams<{ id: string }>();

  if (!params?.id) {
    return null;
  }

  return <DocumentEditor documentId={params.id} />;
}

export default function DocumentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 p-8 text-sm text-slate-500">
          Loading document...
        </div>
      }
    >
      <DocumentPageContent />
    </Suspense>
  );
}
