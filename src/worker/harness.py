# Py-TrainR execution harness.
# Loaded once into the Pyodide runtime (the worker, and Node in the content test).
# Every public function takes plain strings and returns a JSON string, so no
# Python proxies leak into JavaScript. Pass/fail of compared values is decided
# on the TypeScript side (src/worker/engine.ts); this file only runs code and
# reports what happened.
import ast
import builtins
import io
import json
import linecache
import math
import sys
import traceback

_FILENAME = "<main>"
_TEST_FILENAME = "<test>"
_MAX_OUTPUT = 64 * 1024  # characters, see docs/spec.md 5.2
_TRUNCATED_NOTE = "\n[Output truncated: more than 64 KB]\n"
_MAX_REPR = 1000


class _CappedWriter(io.TextIOBase):
    """A text stream that keeps at most _MAX_OUTPUT characters."""

    def __init__(self):
        super().__init__()
        self._parts = []
        self._size = 0
        self.truncated = False

    def writable(self):
        return True

    def write(self, text):
        if not isinstance(text, str):
            raise TypeError(f"write() argument must be str, not {type(text).__name__}")
        if self.truncated:
            return len(text)
        room = _MAX_OUTPUT - self._size
        if len(text) > room:
            self._parts.append(text[:room])
            self._size = _MAX_OUTPUT
            self.truncated = True
        else:
            self._parts.append(text)
            self._size += len(text)
        return len(text)

    def getvalue(self):
        text = "".join(self._parts)
        return text + _TRUNCATED_NOTE if self.truncated else text


class _Redirect:
    """Swap sys.stdin/stdout/stderr for the duration of one request."""

    def __init__(self, stdin):
        self.out = _CappedWriter()
        self.err = _CappedWriter()
        self._stdin = io.StringIO(stdin or "")

    def __enter__(self):
        self._saved = (sys.stdin, sys.stdout, sys.stderr)
        sys.stdin, sys.stdout, sys.stderr = self._stdin, self.out, self.err
        return self

    def __exit__(self, *exc):
        sys.stdin, sys.stdout, sys.stderr = self._saved
        return False


def _short_repr(value):
    try:
        text = repr(value)
    except BaseException as error:  # a broken __repr__ must not crash the check
        text = f"<repr failed: {type(error).__name__}>"
    return text if len(text) <= _MAX_REPR else text[:_MAX_REPR] + "..."


def _describe(error):
    message = str(error)
    return f"{type(error).__name__}: {message}" if message else type(error).__name__


def _syntax_error(error):
    return {
        "kind": "syntax",
        "name": type(error).__name__,
        "message": error.msg or str(error),
        "line": error.lineno,
        "traceback": "".join(traceback.format_exception_only(type(error), error)),
    }


def _runtime_error(error):
    # Keep only frames from the user's code; harness frames are noise.
    exc = traceback.TracebackException.from_exception(error)
    exc.stack = traceback.StackSummary.from_list(
        [frame for frame in exc.stack if frame.filename == _FILENAME]
    )
    line = exc.stack[-1].lineno if exc.stack else None
    return {
        "kind": "runtime",
        "name": type(error).__name__,
        "message": str(error),
        "line": line,
        "traceback": "".join(exc.format()),
    }


def _register_source(filename, code):
    # Lets tracebacks show the offending line.
    linecache.cache[filename] = (len(code), None, code.splitlines(True), filename)


def _execute(code):
    """Compile and run code in a fresh namespace. Returns (namespace, error)."""
    _register_source(_FILENAME, code)
    try:
        compiled = compile(code, _FILENAME, "exec")
    except SyntaxError as error:  # includes IndentationError
        return None, _syntax_error(error)

    namespace = {"__name__": "__main__", "__builtins__": builtins}
    try:
        exec(compiled, namespace)
    except SystemExit:
        pass  # exit() just ends the program
    except BaseException as error:
        return namespace, _runtime_error(error)
    return namespace, None


def _encode(value, depth=0):
    """Turn a value into JSON the main thread can compare.

    Tuples and sets are tagged ($tuple, $set) so they never equal a plain
    list unless the lesson asks for that type with expectedType. Dicts with
    string keys are tagged ($dict). Anything JSON cannot represent
    faithfully (objects, NaN, very large ints) becomes {"$opaque": repr}
    and never equals an expected value.
    """
    if depth > 50:
        return {"$opaque": _short_repr(value)}
    if value is None or isinstance(value, (bool, str)):
        return value
    if isinstance(value, int):
        return value if abs(value) <= 2**53 else {"$opaque": _short_repr(value)}
    if isinstance(value, float):
        return value if math.isfinite(value) else {"$opaque": _short_repr(value)}
    if isinstance(value, list):
        return [_encode(item, depth + 1) for item in value]
    if isinstance(value, tuple):
        return {"$tuple": [_encode(item, depth + 1) for item in value]}
    if isinstance(value, (set, frozenset)):
        return {"$set": [_encode(item, depth + 1) for item in value]}
    if isinstance(value, dict) and all(isinstance(key, str) for key in value):
        return {"$dict": {key: _encode(item, depth + 1) for key, item in value.items()}}
    return {"$opaque": _short_repr(value)}


def _expected_repr(expected, expected_type):
    """Show the expected value the way Python would print it."""
    try:
        if expected_type == "tuple":
            return _short_repr(tuple(expected))
        if expected_type == "set":
            return _short_repr(set(expected)) if expected else "set()"
    except TypeError:  # e.g. a set of lists
        pass
    return _short_repr(expected)


def _args_text(args, kwargs):
    parts = [_short_repr(arg) for arg in args]
    parts += [f"{key}={_short_repr(val)}" for key, val in kwargs.items()]
    return ", ".join(parts)


def _value_case(label, spec, call, hidden):
    """Run call() and describe the result for comparison with spec["expected"]."""
    case = {
        "label": label,
        "expected": spec["expected"],
        "expectedRepr": _expected_repr(spec["expected"], spec.get("expectedType")),
        "hidden": hidden,
    }
    if "expectedType" in spec:
        case["expectedType"] = spec["expectedType"]
    try:
        value = call()
    except BaseException as error:
        case.update(raised=True, actualRepr=_describe(error))
    else:
        case.update(raised=False, actual=_encode(value), actualRepr=_short_repr(value))
    return case


def _verdict_case(label, passed, expected_repr, actual_repr, kind, hidden=False):
    """A case whose pass/fail is decided here (no value comparison)."""
    return {
        "label": label,
        "verdict": passed,
        "expectedRepr": expected_repr,
        "actualRepr": actual_repr,
        "raised": False,
        "kind": kind,
        "hidden": hidden,
    }


def _missing(namespace, name, want_class):
    obj = namespace.get(name)
    if obj is None:
        return f"NameError: name '{name}' is not defined"
    if want_class and not isinstance(obj, type):
        return f"TypeError: '{name}' is not a class"
    if not want_class and not callable(obj):
        return f"TypeError: '{name}' is not a function"
    return None


def _check_function(namespace, check):
    name = check["name"]
    problem = _missing(namespace, name, want_class=False)
    function = namespace.get(name)
    cases = []
    for spec in check["cases"]:
        args = spec.get("args", [])
        kwargs = spec.get("kwargs", {})
        label = f"{name}({_args_text(args, kwargs)})"
        hidden = bool(spec.get("hidden", False))
        if problem:
            case = _value_case(label, spec, lambda: None, hidden)
            case.update(raised=True, actualRepr=problem)
            case.pop("actual", None)
        else:
            case = _value_case(label, spec, lambda: function(*args, **kwargs), hidden)
        cases.append(case)
    return cases


def _check_class(namespace, check):
    name = check["name"]
    problem = _missing(namespace, name, want_class=True)
    cls = namespace.get(name)
    cases = []
    for spec in check["cases"]:
        hidden = bool(spec.get("hidden", False))
        init = spec.get("init", {})
        init_args = init.get("args", [])
        init_kwargs = init.get("kwargs", {})
        history = [f"obj = {name}({_args_text(init_args, init_kwargs)})"]
        if problem:
            cases.append(_verdict_case(history[0], False, "", problem, "statement", hidden))
            continue
        try:
            obj = cls(*init_args, **init_kwargs)
        except BaseException as error:
            cases.append(_verdict_case(history[0], False, "", _describe(error), "statement", hidden))
            continue

        checked = False
        for step in spec["steps"]:
            if "attr" in step:
                attr = step["attr"]
                history.append(f"obj.{attr}")
                call = lambda attr=attr: getattr(obj, attr)
            else:
                method = step["call"]
                step_args = step.get("args", [])
                step_kwargs = step.get("kwargs", {})
                history.append(f"obj.{method}({_args_text(step_args, step_kwargs)})")
                call = lambda m=method, a=step_args, k=step_kwargs: getattr(obj, m)(*a, **k)
            label = "; ".join(history)

            if "expected" in step:
                case = _value_case(label, step, call, hidden)
                cases.append(case)
                checked = True
                if case["raised"]:
                    break
                continue
            # A step without `expected` must simply run without an error.
            try:
                call()
            except BaseException as error:
                cases.append(_verdict_case(label, False, "", _describe(error), "statement", hidden))
                checked = True
                break
        if not checked:
            cases.append(_verdict_case("; ".join(history), True, "", "", "statement", hidden))
    return cases


def _check_custom(namespace, check):
    """Run the test after the user's code, statement by statement.

    Each top-level assert is one case. Other top-level statements (setup such
    as `numbers = [...]`) run in order in the same namespace so later asserts
    can use them; they become a case only if they raise.
    """
    test = check["test"]
    _register_source(_TEST_FILENAME, test)
    tree = ast.parse(test, _TEST_FILENAME)
    cases = []
    for statement in tree.body:
        source = ast.get_source_segment(test, statement) or ast.unparse(statement)
        compiled = compile(ast.Module(body=[statement], type_ignores=[]), _TEST_FILENAME, "exec")
        is_assert = isinstance(statement, ast.Assert)
        if is_assert:
            label = ast.get_source_segment(test, statement.test) or ast.unparse(statement.test)
            message = None
            if statement.msg is not None:
                try:
                    message = str(eval(compile(ast.Expression(statement.msg), _TEST_FILENAME, "eval"), namespace))
                except BaseException:
                    message = ast.unparse(statement.msg)
            expected = message if message is not None else label
        try:
            exec(compiled, namespace)
        except AssertionError:
            if is_assert:
                cases.append(_verdict_case(label, False, expected, "", "assert"))
            else:
                cases.append(_verdict_case(source, False, "", "AssertionError", "statement"))
        except BaseException as error:
            label_or_source = label if is_assert else source
            expected_text = expected if is_assert else ""
            kind = "assert" if is_assert else "statement"
            cases.append(_verdict_case(label_or_source, False, expected_text, _describe(error), kind))
        else:
            if is_assert:
                cases.append(_verdict_case(label, True, expected, expected, "assert"))
    return cases


_CHECKERS = {"function": _check_function, "class": _check_class, "custom": _check_custom}


def ptr_run(code, stdin):
    """Run code once. Returns JSON: {stdout, stderr, error}."""
    with _Redirect(stdin) as streams:
        _, error = _execute(code)
    return json.dumps(
        {"stdout": streams.out.getvalue(), "stderr": streams.err.getvalue(), "error": error}
    )


def ptr_check(code, stdin, check_json):
    """Run code, then evaluate a function, class or custom check.

    Returns JSON: {stdout, stderr, error, cases}. Each case has label,
    expectedRepr, actualRepr, raised, hidden and either a `verdict` (decided
    here) or `expected` / `expectedType` / `actual` for the main thread to
    compare.
    """
    check = json.loads(check_json)
    cases = []
    with _Redirect(stdin) as streams:
        namespace, error = _execute(code)
        if error is None:
            cases = _CHECKERS[check["type"]](namespace, check)
    return json.dumps(
        {
            "stdout": streams.out.getvalue(),
            "stderr": streams.err.getvalue(),
            "error": error,
            "cases": cases,
        }
    )
