"use client";

import { useMemo, useState, type ReactNode } from "react";
import { EditorContent, ReactNodeViewRenderer, NodeViewWrapper, useEditor, type ReactNodeViewProps } from "@tiptap/react";
import { Pencil } from "lucide-react";
import { getMarkRange, type Editor, type JSONContent } from "@tiptap/core";
import { isModShortcut } from "@/lib/keyboard-shortcuts";
import { DocumentFormattingToolbar, formattingMenuKey, restoreDocumentFocus, selectionContainsReference } from "./document-formatting-toolbar";
import { DocumentLinkEditor, type LinkSelection } from "./document-link-editor";
import { Button } from "@/components/ui/button";
import { documentTypography } from "./document-content";
import { documentExtensions, ProtectedReference, serializeDocument, type DocumentReference } from "./markdown";

export function DocumentEditor({
  initial,
  beforeContent,
  renderReference,
  onDirtyChange,
  onReady,
  onCancel,
  onSave,
}: {
  initial: JSONContent;
  beforeContent?: ReactNode;
  renderReference: (reference: DocumentReference) => ReactNode;
  onDirtyChange: (dirty: boolean) => void;
  onReady?: () => void;
  onCancel: () => void;
  onSave: (markdown: string) => string | null;
}) {
  const [status, setStatus] = useState({ dirty: false, hasContent: false });
  const [linkSelection, setLinkSelection] = useState<LinkSelection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const extensions = useMemo(() => documentExtensions.map((extension) => (
    extension === ProtectedReference
      ? ProtectedReference.extend({
          addNodeView() {
            return ReactNodeViewRenderer(function ReferenceView({ node }: ReactNodeViewProps) {
              return (
                <NodeViewWrapper as="span" contentEditable={false} data-document-reference="">
                  {renderReference(node.attrs as DocumentReference)}
                </NodeViewWrapper>
              );
            }, { as: "span" });
          },
        })
      : extension
  )), [renderReference]);
  function openLink(active: Editor) {
    if (active.view.composing || selectionContainsReference(active)) return;
    const selection = active.state.selection;
    const range = getMarkRange(selection.$from, active.schema.marks.link);
    const selectedLink = range && range.to >= selection.to;
    setLinkSelection({
      from: selectedLink ? range.from : selection.from,
      to: selectedLink ? range.to : selection.to,
      href: selectedLink ? active.getAttributes("link").href ?? "" : "",
    });
    active.commands.setMeta(formattingMenuKey, "hide");
  }

  const editor = useEditor({
    extensions,
    content: initial,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    editorProps: {
      handleKeyDown(view, event) {
        if (!editor || event.defaultPrevented) return false;
        if (event.isComposing || view.composing || event.keyCode === 229) {
          return (event.metaKey || event.ctrlKey) && /^[biksyz]$/i.test(event.key);
        }
        if (isModShortcut(event, "k")) {
          if (!event.repeat) openLink(editor);
          return true;
        }
        if (event.altKey && event.key === "F10") {
          const toolbar = document.querySelector<HTMLElement>("[data-formatting-toolbar]");
          const first = toolbar?.querySelector<HTMLButtonElement>("button");
          if (!first || !toolbar?.isConnected) return false;
          first.focus({ preventScroll: true });
          return true;
        }
        if (event.key === "Escape" && document.querySelector("[data-formatting-toolbar]")) {
          editor.commands.setMeta(formattingMenuKey, "hide");
          return true;
        }
        return false;
      },
      handleDOMEvents: {
        compositionstart() {
          editor?.commands.setMeta(formattingMenuKey, "hide");
          return false;
        },
      },
      attributes: {
        class: documentTypography + " outline-none caret-foreground",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Summary document",
      },
    },
    onCreate({ editor }) {
      editor.commands.focus(undefined, { scrollIntoView: false });
      onReady?.();
    },
    onUpdate({ editor }) {
      const dirty = !editor.state.doc.eq(editor.schema.nodeFromJSON(initial));
      setStatus({ dirty, hasContent: !editor.isEmpty });
      onDirtyChange(dirty);
      setError(null);
    },
  }, []);

  function save() {
    if (!editor || !status.dirty || !status.hasContent) return;
    const markdown = serializeDocument(editor.state.doc);
    if (!markdown?.trim()) {
      setError("These edits could not be saved in the existing Markdown format. Your draft is still open.");
      return;
    }
    setError(onSave(markdown));
  }

  return (
    <div
      data-editor-shortcuts=""
      className="group/summary-draft space-y-6"
      onKeyDown={(event) => {
        if (!event.defaultPrevented && !event.nativeEvent.isComposing && event.nativeEvent.keyCode !== 229 &&
          !editor?.view.composing && isModShortcut(event.nativeEvent, "s")) {
          event.preventDefault();
          if (!event.repeat && !linkSelection) save();
        }
      }}
    >
      <div role="group" aria-label="Summary editing toolbar" className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-background py-1">
        <span className="flex items-center gap-2 text-sm font-medium group-has-[.tiptap:focus-visible]/summary-draft:underline group-has-[.tiptap:focus-visible]/summary-draft:underline-offset-4">
          <Pencil aria-hidden className="size-4 text-muted-foreground" />
          Editing summary
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="compact" onClick={onCancel}>Cancel</Button>
          <Button type="button" size="compact" onClick={save} disabled={!editor || !status.dirty || !status.hasContent}>Save changes</Button>
        </div>
      </div>
      <div className="space-y-5">
        {beforeContent}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {editor
          ? (
            <>
              <EditorContent editor={editor} />
              <DocumentFormattingToolbar editor={editor} linkOpen={!!linkSelection} onLink={() => openLink(editor)} />
              {linkSelection && (
                <DocumentLinkEditor
                  editor={editor}
                  selection={linkSelection}
                  onClose={() => {
                    setLinkSelection(null);
                    restoreDocumentFocus(editor);
                  }}
                />
              )}
            </>
          )
          : <p role="status" className="text-sm text-muted-foreground">Loading summary editor…</p>}
      </div>
    </div>
  );
}
