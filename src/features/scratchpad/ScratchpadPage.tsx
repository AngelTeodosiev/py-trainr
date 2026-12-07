import { useCallback, useEffect, useId, useRef, useState } from "react";
import { strings } from "../../strings";
import { CodeEditor } from "../editor/CodeEditor";
import { useDebounced } from "../editor/useDebounced";
import { appStore, type Scratchpad } from "../progress/store";
import { pythonRunner } from "../python/pythonRunner";
import { useRunAction } from "../python/useRunAction";
import { ResultsPanel } from "../results/ResultsPanel";

const SAVE_DELAY_MS = 500;

/** Free practice: editor + stdin + Run, no tests. Code and stdin persist. */
export function ScratchpadPage() {
  const [saved, setSaved] = useState<Scratchpad | null>(null);

  useEffect(() => {
    void appStore.getScratchpad().then((value) => setSaved(value ?? { code: "", stdin: "" }));
  }, []);

  if (!saved) return null;
  return <ScratchpadView initial={saved} />;
}

function ScratchpadView({ initial }: { initial: Scratchpad }) {
  const code = useRef(initial.code);
  const [stdin, setStdin] = useState(initial.stdin);
  const stdinRef = useRef(initial.stdin);
  const { outcome, busy, execute } = useRunAction();
  const stdinId = useId();

  const save = useDebounced(
    () => void appStore.saveScratchpad({ code: code.current, stdin: stdinRef.current }),
    SAVE_DELAY_MS,
  );
  const scheduleSave = save.call;

  const onCodeChange = useCallback(
    (value: string) => {
      code.current = value;
      scheduleSave();
    },
    [scheduleSave],
  );

  function onStdinChange(value: string) {
    stdinRef.current = value;
    setStdin(value);
    scheduleSave();
  }

  return (
    <main className="page scratchpad">
      <h1>{strings.scratchpad.title}</h1>
      <p className="muted">{strings.scratchpad.intro}</p>
      <CodeEditor initialCode={initial.code} label={strings.editor.label} onChange={onCodeChange} />
      <div className="actions">
        <button
          type="button"
          className="primary"
          onClick={() => void execute(() => pythonRunner.run(code.current, stdin))}
          disabled={busy}
        >
          ▶ {strings.editor.run}
        </button>
      </div>
      <label htmlFor={stdinId}>{strings.editor.stdinLabel}</label>
      <textarea
        id={stdinId}
        className="stdin"
        rows={3}
        value={stdin}
        onChange={(event) => onStdinChange(event.target.value)}
        spellCheck={false}
      />
      <ResultsPanel outcome={outcome} />
    </main>
  );
}
