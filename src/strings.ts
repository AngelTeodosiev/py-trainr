// All interface text for Phase 1, in English only.
// Phase 3 moves these keys to content/i18n/<lang>/ui.json and i18next.
export const strings = {
  appName: "Py-TrainR",
  status: {
    loading: "Preparing Python…",
    restarting: "Restarting Python…",
    ready: "Python ready",
    readyIn: (seconds: string) => `Python ready (loaded in ${seconds} s)`,
    failed: "Python could not start. Check your connection and try again.",
  },
  lesson: {
    taskHeading: "Task",
  },
  editor: {
    label: "Python code editor",
    run: "Run",
    check: "Check",
    running: "Running…",
    stdinLabel: "Input for input() (one line per call)",
  },
  results: {
    heading: "Output",
    empty: "Run your code to see its output here.",
    waitingForPython: "Preparing Python… your code will run as soon as it is ready.",
    noOutput: "(no output)",
    stderr: "Errors written to stderr",
    syntaxError: (line?: number) => (line ? `Syntax error on line ${line}` : "Syntax error"),
    runtimeError: (name: string, line?: number) =>
      line ? `Runtime error on line ${line}: ${name}` : `Runtime error: ${name}`,
    technicalDetails: "Technical details",
    timeout:
      "Your code ran too long (maybe an endless loop?). Python was restarted; your code is kept.",
    codeTooLarge: "Your code is larger than 20 KB. Please make it shorter.",
    failed: (message: string) => `Something went wrong: ${message}`,
    duration: (ms: number) => `Finished in ${Math.round(ms)} ms`,
    testsHeading: "Tests",
    allPassed: "All tests passed.",
    someFailed: (failed: number, total: number) => `${failed} of ${total} tests failed.`,
    notChecked: "The tests could not run because of the error above.",
    columnTest: "Test",
    columnExpected: "Expected",
    columnActual: "Actual",
    columnResult: "Result",
    passed: "Passed",
    failedCase: "Failed",
    hiddenTest: (index: number) => `Hidden test ${index}`,
    hiddenValue: "(hidden)",
  },
} as const;
