import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RunResult, WorkerRequest, WorkerResponse } from "./protocol";
import { MAX_CODE_BYTES, PythonRunner, RunnerError, type WorkerLike } from "./runner";

class FakeWorker implements WorkerLike {
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  sent: WorkerRequest[] = [];
  terminated = false;

  postMessage(message: WorkerRequest): void {
    this.sent.push(message);
  }
  terminate(): void {
    this.terminated = true;
  }
  reply(message: WorkerResponse): void {
    this.onmessage?.({ data: message } as MessageEvent<WorkerResponse>);
  }
  ready(): void {
    const init = this.sent.find((m) => m.type === "INIT");
    if (!init) throw new Error("no INIT sent");
    this.reply({ type: "READY", requestId: init.requestId });
  }
  lastRequest(): WorkerRequest {
    const last = this.sent[this.sent.length - 1];
    if (!last) throw new Error("nothing sent");
    return last;
  }
}

const okResult: RunResult = { stdout: "hi\n", stderr: "", durationMs: 1 };

describe("PythonRunner", () => {
  let workers: FakeWorker[];
  let runner: PythonRunner;

  beforeEach(() => {
    vi.useFakeTimers();
    workers = [];
    runner = new PythonRunner(() => {
      const worker = new FakeWorker();
      workers.push(worker);
      return worker;
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sends INIT on start and reports loading then ready", () => {
    const statuses: string[] = [];
    runner.onStatus((info) => statuses.push(info.status));
    runner.start();
    expect(workers[0]?.sent[0]?.type).toBe("INIT");
    workers[0]?.ready();
    expect(statuses).toEqual(["loading", "ready"]);
    expect(runner.status.loadMs).toBeTypeOf("number");
  });

  it("queues a run made before READY and sends it when ready", async () => {
    runner.start();
    const worker = workers[0]!;
    const promise = runner.run('print("hi")', "");
    expect(worker.sent.map((m) => m.type)).toEqual(["INIT"]);

    worker.ready();
    const request = worker.lastRequest();
    expect(request).toMatchObject({ type: "RUN", code: 'print("hi")' });
    worker.reply({ type: "RESULT", requestId: request.requestId, result: okResult });
    await expect(promise).resolves.toEqual(okResult);
  });

  it("runs one request at a time", async () => {
    runner.start();
    const worker = workers[0]!;
    worker.ready();
    const first = runner.run("a");
    const second = runner.run("b");
    expect(worker.sent.filter((m) => m.type === "RUN")).toHaveLength(1);

    worker.reply({ type: "RESULT", requestId: worker.lastRequest().requestId, result: okResult });
    await first;
    expect(worker.lastRequest()).toMatchObject({ type: "RUN", code: "b" });
    worker.reply({ type: "RESULT", requestId: worker.lastRequest().requestId, result: okResult });
    await expect(second).resolves.toEqual(okResult);
  });

  it("on timeout terminates the worker, rejects, and starts a fresh worker", async () => {
    runner.start();
    workers[0]!.ready();
    const statuses: string[] = [];
    runner.onStatus((info) => statuses.push(info.status));

    const promise = runner.run("while True: pass", "", 2000);
    vi.advanceTimersByTime(1999);
    expect(workers[0]!.terminated).toBe(false);
    vi.advanceTimersByTime(1);

    await expect(promise).rejects.toMatchObject({ code: "timeout" });
    expect(workers[0]!.terminated).toBe(true);
    expect(workers).toHaveLength(2);
    expect(statuses).toEqual(["restarting"]);

    // The next run waits for the new worker and works there.
    const next = runner.run('print("hi")');
    workers[1]!.ready();
    const request = workers[1]!.lastRequest();
    expect(request.type).toBe("RUN");
    workers[1]!.reply({ type: "RESULT", requestId: request.requestId, result: okResult });
    await expect(next).resolves.toEqual(okResult);
  });

  it("ignores late messages from a terminated worker", async () => {
    runner.start();
    const old = workers[0]!;
    old.ready();
    const promise = runner.run("loop");
    const requestId = old.lastRequest().requestId;
    vi.advanceTimersByTime(2000);
    await expect(promise).rejects.toBeInstanceOf(RunnerError);

    old.reply({ type: "RESULT", requestId, result: okResult });
    expect(runner.status.status).toBe("restarting");
  });

  it("rejects code larger than 20 KB without sending it", async () => {
    runner.start();
    workers[0]!.ready();
    await expect(runner.run("x".repeat(MAX_CODE_BYTES + 1))).rejects.toMatchObject({
      code: "code_too_large",
    });
    expect(workers[0]!.sent.filter((m) => m.type === "RUN")).toHaveLength(0);
  });

  it("rejects queued requests when Python fails to load", async () => {
    runner.start();
    const worker = workers[0]!;
    const promise = runner.run("x");
    worker.reply({ type: "ERROR", requestId: worker.sent[0]!.requestId, message: "offline" });
    await expect(promise).rejects.toMatchObject({ code: "python_failed" });
    expect(runner.status.status).toBe("failed");
  });
});
