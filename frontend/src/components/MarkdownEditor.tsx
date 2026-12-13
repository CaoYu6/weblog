"use client";

import { useState, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { uploadFile } from "@/lib/api";

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function MarkdownEditor({
  value,
  onChange,
  placeholder = "Write your content in Markdown...",
}: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function insertText(before: string, after: string = "") {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = value.substring(start, end);
    const newText =
      value.substring(0, start) + before + selected + after + value.substring(end);
    onChange(newText);
    // Restore cursor position
    setTimeout(() => {
      ta.focus();
      ta.selectionStart = start + before.length;
      ta.selectionEnd = start + before.length + selected.length;
    }, 0);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadFile(file);
      insertText(`![${file.name}](${url})`);
    } catch {
      alert("Image upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const toolbarButtons = [
    { label: "B", title: "Bold", action: () => insertText("**", "**") },
    { label: "I", title: "Italic", action: () => insertText("*", "*") },
    {
      label: "H2",
      title: "Heading",
      action: () => insertText("\n## ", "\n"),
    },
    {
      label: "🔗",
      title: "Link",
      action: () => insertText("[", "](url)"),
    },
    {
      label: "```",
      title: "Code block",
      action: () => insertText("\n```\n", "\n```\n"),
    },
    {
      label: "> ",
      title: "Quote",
      action: () => insertText("\n> ", "\n"),
    },
    {
      label: "- ",
      title: "List",
      action: () => insertText("\n- ", "\n"),
    },
  ];

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-1 px-3 py-2 bg-gray-50 border-b border-gray-200 flex-wrap">
        {toolbarButtons.map((btn) => (
          <button
            key={btn.title}
            type="button"
            onClick={btn.action}
            title={btn.title}
            className="px-2.5 py-1 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          >
            {btn.label}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-2.5 py-1 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "📷 Image"}
          </button>
        </div>
      </div>

      {/* Split pane */}
      <div className="grid grid-cols-1 md:grid-cols-2 min-h-[400px]">
        {/* Editor */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full h-full min-h-[400px] p-4 text-sm font-mono resize-none outline-none border-r border-gray-200 focus:bg-blue-50/30 transition-colors"
        />
        {/* Preview */}
        <div className="p-4 prose prose-sm max-w-none overflow-y-auto bg-white min-h-[400px]">
          {value ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown>
          ) : (
            <p className="text-gray-400 italic">Preview will appear here...</p>
          )}
        </div>
      </div>
    </div>
  );
}
