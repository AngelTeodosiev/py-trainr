import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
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
      <h1>{t("scratchpad.title")}</h1>
      <p className="muted">{t("scratchpad.intro")}</p>
      <CodeEditor initialCode={initial.code} label={t("editor.label")} onChange={onCodeChange} />
      <div className="actions">
        <button
          type="button"
          className="primary"
          onClick={() => void execute(() => pythonRunner.run(code.current, stdin))}
          disabled={busy}
          data-testid="run"
        >
          ▶ {t("editor.run")}
        </button>
      </div>
      <label htmlFor={stdinId}>{t("editor.stdinLabel")}</label>
      <textarea
        id={stdinId}
        className="stdin"
        rows={3}
        value={stdin}
        onChange={(event) => onStdinChange(event.target.value)}
        spellCheck={false}
        data-testid="stdin"
      />
      <ResultsPanel outcome={outcome} />
    </main>
  );
}
