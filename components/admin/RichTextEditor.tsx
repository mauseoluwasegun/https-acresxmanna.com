"use client";

import { useEffect, useRef } from "react";

const BLOCK_ACTIONS = [
  { label: "B", title: "Bold", command: "bold" },
  { label: "I", title: "Italic", command: "italic" },
  { label: "H2", title: "Heading 2", command: "formatBlock", arg: "h2" },
  { label: "H3", title: "Heading 3", command: "formatBlock", arg: "h3" },
  { label: "¶", title: "Paragraph", command: "formatBlock", arg: "p" },
  { label: "• List", title: "Bulleted list", command: "insertUnorderedList" },
  { label: "1. List", title: "Numbered list", command: "insertOrderedList" },
  { label: "❝", title: "Quote", command: "formatBlock", arg: "blockquote" },
];

/**
 * A dependency-free rich-text editor. The value is an HTML string that is
 * sanitised with `sanitizeRichText` before it reaches a public page.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Keep the DOM in sync when the value is replaced from outside (for example
  // when a different record is opened) without resetting the caret mid-typing.
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value;
    }
  }, [value]);

  function run(command: string, arg?: string) {
    ref.current?.focus();
    document.execCommand(command, false, arg);
    onChange(ref.current?.innerHTML ?? "");
  }

  function addLink() {
    const href = window.prompt("Link URL");
    if (!href) return;
    run("createLink", href);
  }

  return (
    <div className="overflow-hidden rounded-soft border border-slate-300 focus-within:border-terracotta-500">
      <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50 p-2">
        {BLOCK_ACTIONS.map((action) => (
          <button
            key={action.label}
            type="button"
            title={action.title}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => run(action.command, action.arg)}
            className="rounded px-2 py-1 text-xs font-bold text-slate-600 hover:bg-white hover:text-slate-900"
          >
            {action.label}
          </button>
        ))}
        <button
          type="button"
          title="Insert link"
          onMouseDown={(event) => event.preventDefault()}
          onClick={addLink}
          className="rounded px-2 py-1 text-xs font-bold text-slate-600 hover:bg-white hover:text-slate-900"
        >
          Link
        </button>
      </div>

      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        data-placeholder={placeholder}
        onInput={(event) => onChange(event.currentTarget.innerHTML)}
        onBlur={(event) => onChange(event.currentTarget.innerHTML)}
        className="min-h-[14rem] px-3 py-3 text-sm leading-relaxed text-slate-900 outline-none [&_a]:text-terracotta-600 [&_a]:underline [&_blockquote]:border-s-4 [&_blockquote]:border-slate-200 [&_blockquote]:ps-4 [&_blockquote]:italic [&_h2]:mt-4 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mt-3 [&_h3]:text-lg [&_h3]:font-bold [&_li]:ms-5 [&_ol]:list-decimal [&_p]:my-2 [&_ul]:list-disc"
      />
    </div>
  );
}
