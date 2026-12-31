"use client";

import { mergeAttributes, Node } from "@tiptap/core";
import { ListItem, TaskItem, TaskList } from "@tiptap/extension-list";
import { Placeholder } from "@tiptap/extensions";
import { type Editor, EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Code, Heading1, Heading2, Heading3, Italic, Link as LinkIcon, List, ListOrdered, ListTodo, type LucideIcon, Quote, SquareCode, Strikethrough, Underline } from "lucide-react";
import type { ReactNode } from "react";

// The editor reads and writes the phone editor's HTML, so a note made on one opens on the other.

const FlatItem = ListItem.extend({ content: "paragraph" }); // the phone has no lists inside lists
const Checklist = TaskList.extend({
  parseHTML: () => [{ tag: 'ul[data-type="checkbox"]', priority: 60 }],
  renderHTML: () => ["ul", { "data-type": "checkbox" }, 0],
});
const Check = TaskItem.extend({
  content: "paragraph",
  addAttributes: () => ({ checked: { default: false, keepOnSplit: false, parseHTML: (element: HTMLElement) => element.hasAttribute("checked"), renderHTML: ({ checked }: { checked: boolean }) => (checked ? { checked: "" } : {}) } }),
  parseHTML: () => [{ tag: 'ul[data-type="checkbox"] > li', priority: 60 }],
  renderHTML: ({ HTMLAttributes }) => ["li", mergeAttributes(HTMLAttributes), 0],
});
const CodeBlock = Node.create({
  name: "codeblock",
  group: "block",
  content: "paragraph+",
  marks: "",
  defining: true,
  parseHTML: () => [{ tag: "codeblock" }],
  renderHTML: () => ["codeblock", 0],
});

export function useRichEditor(html: string, placeholder: string) {
  return useEditor({
    immediatelyRender: false,
    autofocus: "end",
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, codeBlock: false, horizontalRule: false, listItem: false, link: { openOnClick: false, defaultProtocol: "https" } }),
      FlatItem,
      Checklist,
      Check,
      CodeBlock,
      Placeholder.configure({ placeholder }),
    ],
    content: html.replace(/<br>/g, "<p></p>"),
    editorProps: { attributes: { class: "rich min-h-32 px-4 py-3 outline-none", "aria-label": "Note" } },
  });
}

/** The writing area with its toolbar, which stays in reach while a long note scrolls. `children` go at the end of the toolbar. */
export function RichEditor({ editor, children }: { editor: Editor | null; children?: ReactNode }) {
  return (
    <div className="rounded-[14px] bg-field has-[.rich:focus]:ring-2 has-[.rich:focus]:ring-accent">
      <EditorContent editor={editor} />
      <div className="sticky bottom-[var(--bottom-nav)] flex items-center gap-0.5 overflow-x-auto rounded-b-[14px] bg-field p-1 md:bottom-0">
        {children}
        {editor && <Tools editor={editor} />}
      </div>
    </div>
  );
}

function Tools({ editor }: { editor: Editor }) {
  const on = useEditorState({
    editor,
    selector: ({ editor }) => Object.fromEntries(TOOLS.map((tool) => [tool.label, tool.on(editor)])),
  });
  return TOOLS.map(({ label, Icon, run }) => (
    <ToolButton key={label} label={label} Icon={Icon} on={on[label]} onClick={() => run(editor)} />
  ));
}

export function ToolButton({ label, Icon, on, onClick }: { label: string; Icon: LucideIcon; on?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={on}
      onMouseDown={(event) => event.preventDefault()} // keeps the place in the text
      onClick={onClick}
      className={`flex size-10 flex-none cursor-pointer items-center justify-center rounded-[10px] ${on ? "bg-tint text-accent" : "text-soft hover:bg-chip"}`}
    >
      <Icon aria-hidden="true" size={18} />
    </button>
  );
}

function setLink(editor: Editor) {
  const url = prompt("Link to", editor.getAttributes("link").href ?? "https://")?.trim();
  if (url === undefined) return;
  const chain = editor.chain().focus().extendMarkRange("link");
  if (!url || url === "https://") chain.unsetLink().run();
  else if (editor.state.selection.empty && !editor.isActive("link")) chain.insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] }).run();
  else chain.setLink({ href: url }).run();
}

/** Lists can't hold quotes or code blocks, so a list line becomes a plain one first. */
function wrap(editor: Editor, name: "blockquote" | "codeblock") {
  if (editor.isActive(name)) editor.chain().focus().lift(name).run();
  else editor.chain().focus().clearNodes().wrapIn(name).run();
}

const TOOLS: { label: string; Icon: LucideIcon; on: (editor: Editor) => boolean; run: (editor: Editor) => void }[] = [
  { label: "Heading 1", Icon: Heading1, on: (e) => e.isActive("heading", { level: 1 }), run: (e) => e.chain().focus().toggleHeading({ level: 1 }).run() },
  { label: "Heading 2", Icon: Heading2, on: (e) => e.isActive("heading", { level: 2 }), run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  { label: "Heading 3", Icon: Heading3, on: (e) => e.isActive("heading", { level: 3 }), run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
  { label: "Bold", Icon: Bold, on: (e) => e.isActive("bold"), run: (e) => e.chain().focus().toggleBold().run() },
  { label: "Italic", Icon: Italic, on: (e) => e.isActive("italic"), run: (e) => e.chain().focus().toggleItalic().run() },
  { label: "Underline", Icon: Underline, on: (e) => e.isActive("underline"), run: (e) => e.chain().focus().toggleUnderline().run() },
  { label: "Strikethrough", Icon: Strikethrough, on: (e) => e.isActive("strike"), run: (e) => e.chain().focus().toggleStrike().run() },
  { label: "Checklist", Icon: ListTodo, on: (e) => e.isActive("taskList"), run: (e) => e.chain().focus().toggleTaskList().run() },
  { label: "Bulleted list", Icon: List, on: (e) => e.isActive("bulletList"), run: (e) => e.chain().focus().toggleBulletList().run() },
  { label: "Numbered list", Icon: ListOrdered, on: (e) => e.isActive("orderedList"), run: (e) => e.chain().focus().toggleOrderedList().run() },
  { label: "Quote", Icon: Quote, on: (e) => e.isActive("blockquote"), run: (e) => wrap(e, "blockquote") },
  { label: "Code", Icon: Code, on: (e) => e.isActive("code"), run: (e) => e.chain().focus().toggleCode().run() },
  { label: "Code block", Icon: SquareCode, on: (e) => e.isActive("codeblock"), run: (e) => wrap(e, "codeblock") },
  { label: "Link", Icon: LinkIcon, on: (e) => e.isActive("link"), run: setLink },
];
