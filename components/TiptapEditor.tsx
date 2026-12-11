"use client";

import Underline from "@tiptap/extension-underline";
import { Content, EditorContent, JSONContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

interface TiptapEditorProps {
  initialContent: Content;
  onSave: (content: JSONContent) => Promise<void>;
  saving: boolean;
  savedMessage: string | null;
}

interface ToolbarButtonProps {
  label: string;
  active: boolean;
  onClick: () => void;
  className?: string;
}

function ToolbarButton({
  label,
  active,
  onClick,
  className = "",
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded border px-2.5 py-1 text-sm transition-colors ${
        active
          ? "border-blue-600 bg-blue-50 font-semibold text-blue-700"
          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
      } ${className}`}
    >
      {label}
    </button>
  );
}

export default function TiptapEditor({
  initialContent,
  onSave,
  saving,
  savedMessage,
}: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [
      // StarterKit v3 includes underline by default; disable it so @tiptap/extension-underline registers cleanly.
      StarterKit.configure({ underline: false }),
      Underline,
    ],
    content: initialContent,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "tiptap min-h-[380px] p-5 text-slate-900 focus:outline-none",
      },
    },
  });

  if (!editor) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
        Loading editor...
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <ToolbarButton
            label="B"
            active={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
            className="font-bold"
          />
          <ToolbarButton
            label="I"
            active={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className="italic"
          />
          <ToolbarButton
            label="U"
            active={editor.isActive("underline")}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className="underline"
          />
          <span className="mx-1 h-5 w-px bg-slate-300" aria-hidden="true" />
          <ToolbarButton
            label="H2"
            active={editor.isActive("heading", { level: 2 })}
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 2 }).run()
            }
          />
          <ToolbarButton
            label="• List"
            active={editor.isActive("bulletList")}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          />
          <ToolbarButton
            label="1. List"
            active={editor.isActive("orderedList")}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          />
        </div>

        <div className="flex items-center gap-3">
          {savedMessage && (
            <span className="text-xs font-medium text-emerald-600">
              {savedMessage}
            </span>
          )}
          <button
            type="button"
            onClick={() => onSave(editor.getJSON())}
            disabled={saving}
            className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
