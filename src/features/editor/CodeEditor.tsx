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
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!host.current) return;
    const view = new EditorView({
      doc: initialCode,
      parent: host.current,
      extensions: [
        basicSetup,
        python(),
        EditorView.contentAttributes.of({ "aria-label": label }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChangeRef.current(update.state.doc.toString());
        }),
      ],
    });
    return () => view.destroy();
  }, [initialCode, label]);

  return <div className="code-editor" ref={host} />;
}
