"use client";

import { useLocale } from "@/providers/locale";
import { useMemo, useState, type ReactNode } from "react";
import { getMarkRange, type Editor, type JSONContent } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { EditorContent, ReactNodeViewRenderer, NodeViewWrapper, useEditor, type ReactNodeViewProps } from "@tiptap/react";
import { Pencil } from "lucide-react";
import { SourceCitation } from "@/components/meetings/detail/source-citation";
import { citationHasCaption } from "@/lib/meeting-detail";
import { isModShortcut } from "@/lib/keyboard-shortcuts";
import { DocumentFormattingToolbar, formattingMenuKey, restoreDocumentFocus, selectionContainsReference } from "./document-formatting-toolbar";
import { DocumentLinkEditor, type LinkSelection } from "./document-link-editor";
import { Button } from "@/components/ui/button";
import { documentTypography } from "./document-content";
import { documentExtensions, isTranscriptReference, ProtectedReference, serializeDocument, type DocumentReference } from "./markdown";
import { citationClipboardPlugin, citationClipboardRule, type CitationContext } from "./citation-clipboard";

function ReferenceView({ node, selected, extension }: ReactNodeViewProps) {
  const reference = node.attrs as DocumentReference;
  const context = extension.options.citationContext as CitationContext;
  const startSeconds = context.timestamp(reference.href);
  return (
    <NodeViewWrapper as="span" contentEditable={false} data-document-reference="">
      {isTranscriptReference(reference.href) ? (
        <>
          {citationHasCaption(reference.label, startSeconds) && <>{reference.label}{" "}</>}
          <SourceCitation
            mode="editing"
            label={reference.label}
            selected={selected}
            startSeconds={startSeconds}
          />
        </>
      ) : <span className="underline underline-offset-4">{reference.label}</span>}
    </NodeViewWrapper>
  );
}

export function DocumentEditor({
  initial,
  beforeContent,
  citationContext,
  onDirtyChange,
  onReady,
  onCancel,
  onSave,
}: {
  initial: JSONContent;
  beforeContent?: ReactNode;
  citationContext: CitationContext;
  onDirtyChange: (dirty: boolean) => void;
  onReady?: () => void;
  onCancel: () => void;
  onSave: (markdown: string) => string | null;
}) {
  const { t } = useLocale();
  const [status, setStatus] = useState({ dirty: false, hasContent: false });
  const [linkSelection, setLinkSelection] = useState<LinkSelection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const extensions = useMemo(() => documentExtensions.map((extension) => (
    extension === ProtectedReference
      ? ProtectedReference.extend({
          addOptions() {
            return { citationContext };
          },
          parseHTML() {
            return [citationClipboardRule(citationContext)];
          },
          addProseMirrorPlugins() {
            return [
              ...(this.parent?.() ?? []),
              citationClipboardPlugin(this.editor.schema, citationContext),
            ];
          },
          addNodeView() {
            return ReactNodeViewRenderer(ReferenceView, { as: "span" });
          },
        })
      : extension
  )), [citationContext]);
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
      handleClickOn(view, _pos, node, nodePos, event, direct) {
        if (!direct || event.shiftKey || event.button !== 0 ||
          node.type.name !== "documentReference" || !isTranscriptReference(node.attrs.href)) {
          return false;
        }
        view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, nodePos)));
        view.focus();
        return true;
      },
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
        "aria-label": t("detail.summaryDocument"),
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
      setError(t("detail.theseEditsCouldNotBeSavedIn"));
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
      <div role="group" aria-label={t("detail.summaryEditingToolbar")} className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-background py-1">
        <span className="flex items-center gap-2 text-sm font-medium group-has-[.tiptap:focus-visible]/summary-draft:underline group-has-[.tiptap:focus-visible]/summary-draft:underline-offset-4">
          <Pencil aria-hidden className="size-4 text-muted-foreground" />
          {t("detail.editingSummary")}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="compact" onClick={onCancel}>{t("common.cancel")}</Button>
          <Button type="button" size="compact" onClick={save} disabled={!editor || !status.dirty || !status.hasContent}>{t("list.save")}</Button>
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
          : <p role="status" className="text-sm text-muted-foreground">{t("detail.loadingSummaryEditor")}</p>}
      </div>
    </div>
  );
}
