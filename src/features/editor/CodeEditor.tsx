import { python } from "@codemirror/lang-python";
import { basicSetup, EditorView } from "codemirror";
import { useEffect, useRef } from "react";

interface Props {
  initialCode: string;
  label: string;
  onChange: (code: string) => void;
}

/** CodeMirror 6 editor with Python highlighting. Uncontrolled: it owns its text. */
export function CodeEditor({ initialCode, label, onChange }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const labelRef = useRef(label);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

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
        // Read on every view update, so an empty dispatch applies a new label.
        EditorView.contentAttributes.of(() => ({ "aria-label": labelRef.current })),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChangeRef.current(update.state.doc.toString());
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
