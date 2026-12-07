// All interface text, in English until Phase 3 moves these keys to content/i18n/<lang>/ui.json
// and i18next. Lesson texts are content (content/i18n/bg/...), not interface strings.
export const strings = {
  appName: "Py-TrainR",
  status: {
    loading: "Preparing Python…",
    restarting: "Restarting Python…",
    ready: "Python ready",
    readyIn: (seconds: string) => `Python ready (loaded in ${seconds} s)`,
    failed: "Python could not start. Check your connection and try again.",
  },
  modules: {
    firstSteps: "First steps",
    variables: "Variables and types",
  } as Record<string, string>,
  nav: {
    openMenu: "Open the course menu",
    closeMenu: "Close the course menu",
    menuTitle: "Course",
    scratchpad: "Scratchpad",
    home: "Home",
    moduleHeading: (number: number, title: string) => `Module ${number}: ${title}`,
    moduleProgress: (solved: number, total: number) => `${solved} / ${total}`,
    lessonPosition: (module: number, moduleTitle: string, lesson: number, total: number) =>
      `Module ${module}: ${moduleTitle} · Lesson ${lesson} of ${total}`,
    previous: "Previous",
    next: "Next lesson",
    nextShortcut: "Ctrl/Cmd + Enter",
  },
  lessonStatus: {
    not_started: "Not started",
    in_progress: "In progress",
    solved: "Solved",
  },
  home: {
    title: "Learn Python step by step",
    intro:
      "Short lessons, small exercises, instant checks. Everything runs in your browser; your progress stays on this device.",
    start: "Start with lesson 1",
    continue: (title: string) => `Continue: ${title}`,
    openCourse: "See all lessons",
  },
  lesson: {
    loading: "Loading the lesson…",
    notFound: "This lesson does not exist.",
    analogyHeading: "Think of it like this",
    exampleHeading: "Example",
    taskHeading: "Task",
    whyItMattersHeading: "Why it matters",
    fixtureTitle: (id: string) => `Test fixture: ${id}`,
  },
  editor: {
    label: "Python code editor",
    run: "Run",
    check: "Check",
    reset: "Reset",
    resetConfirm:
      "Reset the code to the starting version? Your changes in this lesson will be lost.",
    running: "Running…",
    stdinLabel: "Input for input() (one line per call)",
  },
  hints: {
    button: (next: number, total: number) => `Hint ${next}/${total}`,
    allShown: "Both hints shown",
    locked: "Hints unlock after 2 failed checks.",
    stuck: "Stuck? See a hint.",
    showHint: "Show hint",
    hintHeading: (number: number) => `Hint ${number}`,
    showSolution: "Show solution",
    solutionHeading: "Solution",
    solutionNote: "Try typing it yourself rather than copying: that is how it sticks.",
  },
  scratchpad: {
    title: "Scratchpad",
    intro: "Free practice: write any Python, run it, no tests. Your code and input are kept.",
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
    assertNotMet: "Not true",
    runsWithoutError: "Runs without an error",
    ranWithoutError: "No error",
  },
  /** Plain-language explanations for the most common Python errors. */
  errors: {
    SyntaxError:
      "Python could not understand this line. Look for a missing bracket, quote or colon, or a typo, on this line or the one before it.",
    IndentationError:
      "The spaces at the start of a line are wrong. Lines inside a block (after a line ending in `:`) need the same indentation, usually 4 spaces.",
    NameError:
      "Python does not know this name. Check the spelling (Python cares about upper and lower case) and that the variable or function was created before this line.",
    TypeError:
      "A value of the wrong type was used, for example adding text and a number, or calling something that is not a function. Check the types of the values on this line.",
    ValueError:
      'The type is right but the value is not, for example `int("abc")`. Check the value you pass in.',
    ZeroDivisionError: "Your code divides by zero, which is not possible. Check the divisor.",
    IndexError:
      "You asked for a position that does not exist. Positions start at 0 and the last one is length − 1.",
    KeyError: "This key is not in the dictionary. Check its spelling, or that you added it first.",
    AttributeError:
      "This value has no attribute or method with that name. Check the spelling and the type of the value.",
  } as Record<string, string>,
} as const;

/** Title of a module from its course.json titleKey, e.g. "modules.firstSteps". */
export function moduleTitle(titleKey: string): string {
  return strings.modules[titleKey.replace(/^modules\./, "")] ?? titleKey;
}
