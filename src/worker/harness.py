# Py-TrainR execution harness.
# Loaded once into the Pyodide runtime by the worker. Every public function
# takes plain strings and returns a JSON string, so no Python proxies leak
# into JavaScript.
import builtins
import io
import json
import linecache
import math
import sys
import traceback

_FILENAME = "<main>"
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


def _execute(code):
    """Compile and run code in a fresh namespace. Returns (namespace, error)."""
    # Registering the source lets tracebacks show the offending line.
    linecache.cache[_FILENAME] = (len(code), None, code.splitlines(True), _FILENAME)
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
    """Turn a return value into JSON the main thread can compare.

    Values JSON cannot represent faithfully (tuples, sets, objects, NaN,
    very large ints) become {"$opaque": repr} and never equal a JSON
    expected value. Dicts with string keys are tagged so they are not
    confused with the tags themselves.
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
    if isinstance(value, dict) and all(isinstance(key, str) for key in value):
        return {"$dict": {key: _encode(item, depth + 1) for key, item in value.items()}}
    return {"$opaque": _short_repr(value)}


def _call_label(name, args, kwargs):
    parts = [_short_repr(arg) for arg in args]
    parts += [f"{key}={_short_repr(val)}" for key, val in kwargs.items()]
    return f"{name}({', '.join(parts)})"


def ptr_run(code, stdin):
    """Run code once. Returns JSON: {stdout, stderr, error}."""
    with _Redirect(stdin) as streams:
        _, error = _execute(code)
    return json.dumps(
        {"stdout": streams.out.getvalue(), "stderr": streams.err.getvalue(), "error": error}
    )


def ptr_call_function(code, stdin, check_json):
    """Run code, then call the checked function once per case.

    Returns JSON: {stdout, stderr, error, calls}. Each call has label,
    expectedRepr, actualRepr, raised and, when it returned, the encoded
    actual value. Pass/fail is decided on the main-thread side.
    """
    check = json.loads(check_json)
    name = check["name"]
    calls = []
    with _Redirect(stdin) as streams:
        namespace, error = _execute(code)
        if error is None:
            function = namespace.get(name)
            for case in check["cases"]:
                args = case.get("args", [])
                kwargs = case.get("kwargs", {})
                call = {
                    "label": _call_label(name, args, kwargs),
                    "expectedRepr": _short_repr(case["expected"]),
                }
                if function is None:
                    call.update(raised=True, actualRepr=f"NameError: name '{name}' is not defined")
                elif not callable(function):
                    call.update(raised=True, actualRepr=f"TypeError: '{name}' is not a function")
                else:
                    try:
                        value = function(*args, **kwargs)
                    except BaseException as call_error:
                        call.update(
                            raised=True,
                            actualRepr=f"{type(call_error).__name__}: {call_error}",
                        )
                    else:
                        call.update(
                            raised=False, actual=_encode(value), actualRepr=_short_repr(value)
                        )
                calls.append(call)
    return json.dumps(
        {
            "stdout": streams.out.getvalue(),
            "stderr": streams.err.getvalue(),
            "error": error,
            "calls": calls,
        }
    )
