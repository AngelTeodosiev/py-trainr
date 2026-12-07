// Main-thread service that owns the Pyodide worker.
// - Promise API: run(code, stdin?) and check(code, check, stdin?).
// - Requests made before Python is ready are queued and sent when READY arrives.
// - One request runs at a time. A watchdog terminates the worker after
//   `timeoutMs`, rejects with a timeout error and starts a fresh worker.
import type { CheckConfig } from "../content/types";
import type { CheckResult, RunResult, WorkerRequest, WorkerResponse } from "./protocol";

export const DEFAULT_TIMEOUT_MS = 2000;
export const MAX_CODE_BYTES = 20 * 1024;

export type PythonStatus = "loading" | "ready" | "restarting" | "failed";

export type RunnerErrorCode = "timeout" | "code_too_large" | "python_failed" | "disposed";

export class RunnerError extends Error {
  readonly code: RunnerErrorCode;
  constructor(code: RunnerErrorCode, message: string) {
    super(message);
    this.name = "RunnerError";
    this.code = code;
  }
}

/** The subset of the Worker API the runner needs (lets tests use a fake). */
export interface WorkerLike {
  postMessage(message: WorkerRequest): void;
  terminate(): void;
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

export interface StatusInfo {
  status: PythonStatus;
  /** Time from starting the worker to READY, for the latest worker. */
  loadMs?: number;
}

type Payload =
  | { type: "RUN"; code: string; stdin?: string }
  | { type: "CHECK"; code: string; check: CheckConfig; stdin?: string };

interface Job {
  payload: Payload;
  timeoutMs: number;
  resolve: (result: RunResult | CheckResult) => void;
  reject: (error: Error) => void;
}

interface ActiveJob {
  job: Job;
  requestId: string;
  timer: ReturnType<typeof setTimeout>;
}

export function createPyodideWorker(): WorkerLike {
  return new Worker(new URL("./pyodide.worker.ts", import.meta.url), {
    type: "module",
  }) as unknown as WorkerLike;
}

export class PythonRunner {
  private worker: WorkerLike | undefined;
  private info: StatusInfo = { status: "loading" };
  private readonly queue: Job[] = [];
  private active: ActiveJob | undefined;
  private readonly listeners = new Set<(info: StatusInfo) => void>();
  private nextId = 0;
  private workerStartedAt = 0;
  private initRequestId = "";

  constructor(
    private readonly createWorker: () => WorkerLike = createPyodideWorker,
    private readonly now: () => number = () => performance.now(),
  ) {}

  /** Create the worker and start loading Python. Safe to call once. */
  start(): void {
    if (!this.worker) this.spawn("loading");
  }

  get status(): StatusInfo {
    return this.info;
  }

  /** Subscribe to status changes; returns an unsubscribe function. */
  onStatus(listener: (info: StatusInfo) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  run(code: string, stdin?: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<RunResult> {
    return this.enqueue({ type: "RUN", code, stdin }, timeoutMs) as Promise<RunResult>;
  }

  check(
    code: string,
    check: CheckConfig,
    stdin?: string,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  ): Promise<CheckResult> {
    return this.enqueue({ type: "CHECK", code, check, stdin }, timeoutMs) as Promise<CheckResult>;
  }

  dispose(): void {
    this.worker?.terminate();
    this.worker = undefined;
    const error = new RunnerError("disposed", "The Python runner was stopped.");
    if (this.active) {
      clearTimeout(this.active.timer);
      this.active.job.reject(error);
      this.active = undefined;
    }
    this.rejectQueued(error);
    this.listeners.clear();
  }

  private enqueue(payload: Payload, timeoutMs: number): Promise<RunResult | CheckResult> {
    if (new TextEncoder().encode(payload.code).length > MAX_CODE_BYTES) {
      return Promise.reject(
        new RunnerError("code_too_large", "The code is larger than the 20 KB limit."),
      );
    }
    return new Promise((resolve, reject) => {
      this.queue.push({ payload, timeoutMs, resolve, reject });
      this.start();
      this.pump();
    });
  }

  private newRequestId(): string {
    this.nextId += 1;
    return `req-${this.nextId}`;
  }

  private setStatus(info: StatusInfo): void {
    this.info = info;
    for (const listener of this.listeners) listener(info);
  }

  private spawn(status: "loading" | "restarting"): void {
    const worker = this.createWorker();
    this.worker = worker;
    this.workerStartedAt = this.now();
    this.initRequestId = this.newRequestId();
    worker.onmessage = (event) => this.onMessage(worker, event.data);
    worker.onerror = (event) => {
      if (worker === this.worker) this.fail(event.message || "The Python worker crashed.");
    };
    this.setStatus({ status });
    worker.postMessage({ type: "INIT", requestId: this.initRequestId });
  }

  private onMessage(worker: WorkerLike, message: WorkerResponse): void {
    if (worker !== this.worker) return; // a message from a terminated worker

    if (message.requestId === this.initRequestId) {
      if (message.type === "READY") {
        this.setStatus({ status: "ready", loadMs: this.now() - this.workerStartedAt });
        this.pump();
      } else if (message.type === "ERROR") {
        this.fail(message.message);
      }
      return;
    }

    const active = this.active;
    if (!active || message.requestId !== active.requestId) return;
    if (message.type === "RESULT") {
      this.finishActive();
      active.job.resolve(message.result);
    } else if (message.type === "ERROR") {
      this.finishActive();
      active.job.reject(new RunnerError("python_failed", message.message));
    }
    this.pump();
  }

  private pump(): void {
    if (this.info.status !== "ready" || this.active || !this.worker) return;
    const job = this.queue.shift();
    if (!job) return;
    const requestId = this.newRequestId();
    const timer = setTimeout(() => this.onTimeout(), job.timeoutMs);
    this.active = { job, requestId, timer };
    this.worker.postMessage({ ...job.payload, requestId } as WorkerRequest);
  }

  private finishActive(): void {
    if (this.active) clearTimeout(this.active.timer);
    this.active = undefined;
  }

  private onTimeout(): void {
    const active = this.active;
    if (!active) return;
    this.active = undefined;
    this.worker?.terminate();
    active.job.reject(
      new RunnerError("timeout", `The code ran longer than ${active.job.timeoutMs} ms.`),
    );
    // Queued requests stay queued and run on the fresh worker.
    this.spawn("restarting");
  }

  /** The worker died or Python failed to load. The next request starts a new worker. */
  private fail(message: string): void {
    const active = this.active;
    this.finishActive();
    this.worker?.terminate();
    this.worker = undefined;
    this.setStatus({ status: "failed" });
    const error = new RunnerError("python_failed", `Python could not start: ${message}`);
    active?.job.reject(error);
    this.rejectQueued(error);
  }

  private rejectQueued(error: Error): void {
    for (const job of this.queue.splice(0)) job.reject(error);
  }
}
