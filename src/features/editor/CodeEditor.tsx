import { python } from "@codemirror/lang-python";
import { basicSetup, EditorView } from "codemirror";
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { editorTheme } from "./editorTheme";

/** What the keyboard helper bar needs from the editor. */
export interface EditorHandle {
  /**
   * Replaces the selection with `text`, puts the cursor `cursor` characters into it (default: after
   * it) and keeps the editor focused.
   */
  insert(text: string, cursor?: number): void;
}

interface Props {
  initialCode: string;
  label: string;
  onChange: (code: string) => void;
  onFocusChange?: (focused: boolean) => void;
  handle?: Ref<EditorHandle>;
}

/** CodeMirror 6 editor with Python highlighting. Uncontrolled: it owns its text. */
export function CodeEditor({ initialCode, label, onChange, onFocusChange, handle }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onFocusRef = useRef(onFocusChange);
  const labelRef = useRef(label);

  useEffect(() => {
    onChangeRef.current = onChange;
    onFocusRef.current = onFocusChange;
  }, [onChange, onFocusChange]);

  useImperativeHandle(
    handle,
    () => ({
      insert(text: string, cursor = text.length) {
        const editor = view.current;
        if (!editor) return;
        const { from, to } = editor.state.selection.main;
        editor.dispatch({
          changes: { from, to, insert: text },
          selection: { anchor: from + cursor },
          scrollIntoView: true,
        });
        editor.focus();
      },
    }),
    [],
  );

  // The editor is created once per initialCode. A new label (language switch) must not
  // recreate it, or the learner's text, cursor and undo history would be lost.
  useEffect(() => {
    if (!host.current) return;
    const editor = new EditorView({
      doc: initialCode,
      parent: host.current,
      extensions: [
        basicSetup,
        python(),
        editorTheme,
        // Read on every view update, so an empty dispatch applies a new label.
        EditorView.contentAttributes.of(() => ({ "aria-label": labelRef.current })),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChangeRef.current(update.state.doc.toString());
          if (update.focusChanged) onFocusRef.current?.(update.view.hasFocus);
        }),
      ],
    });
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
  }, [initialCode]);

  useEffect(() => {
    labelRef.current = label;
    view.current?.dispatch({});
  }, [label]);

  return <div className="code-editor" ref={host} />;
}
