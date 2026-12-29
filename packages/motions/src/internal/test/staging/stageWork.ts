import type { AutoMovieCompiler, IAutoMovieCompilerExecution } from "@automovie/compiler";

import type { IPlayedActs } from "./IPlayedActs";

/** One test or suite hook. A repeated request has its own ordinal within the attempt. */
export function stageWork(write: (record: stageWork.IRecord) => void, now = () => performance.now()) {
  let request = 0;
  const counts = new Map<string, number>();
  const count = (key: string) => {
    const n = (counts.get(key) ?? 0) + 1;
    counts.set(key, n);
    return n;
  };
  const active: string[] = [];
  let last = now();
  const mark = (phase: string, detail?: unknown) => {
    if (phase === "setup") ++request;
    last = now();
    write({ request, phase, detail, counts: Object.fromEntries(counts), active: active.slice() });
  };
  // A synchronous solve can block timers. Keep a sparse trace of fast repeats
  // and the next observed operation after a second without a checkpoint.
  const checkpoint = (n: number) => n <= 6 || Number.isInteger(Math.log2(n)) || now() - last >= 1000;
  const observe: IAutoMovieCompilerExecution.Observe = (event, close) => {
    if (!event.name.startsWith("stagingCompilation.")) return;
    const n = count(event.type + " " + event.name);
    const logged = checkpoint(n);
    if (logged) mark(event.name, { ...event, n, parent: active.at(-1) });
    if (close) {
      active.push(event.name);
      close(() => {
        active.pop();
        if (logged || now() - last >= 1000) mark("returned", { name: event.name, n, parent: active.at(-1) });
      });
    }
  };
  const reader = (source: Required<IPlayedActs>["reader"]): Required<IPlayedActs>["reader"] => ({
    read(at) {
      const n = count("sample");
      const logged = checkpoint(n);
      if (logged) mark("sample", { n, second: at.second, side: at.side ?? "right", rates: at.rates ?? false });
      const sample = source.read(at);
      if (logged || now() - last >= 1000) mark("sampled", { n });
      return sample;
    },
    batch(at) {
      mark("batch", { n: count("batch"), size: at.length });
      const batch = source.batch(at);
      mark("sampled", { size: batch.length });
      return batch;
    },
  });
  return { mark, observe, reader, totals: () => Object.fromEntries(counts) };
}

/** Share the CI setup with separately bundled test modules in this worker. */
export namespace stageWork {
  /** A synchronous checkpoint, relative to its case. */
  export interface IRecord {
    readonly counts: Readonly<Record<string, number>>;
    readonly active: readonly string[];
    readonly phase: string;
    readonly request: number;
    readonly detail?: unknown;
  }

  const key = Symbol.for("automovie.motions.stageWork");
  const worker = globalThis as typeof globalThis & { [key]?: ReturnType<typeof stageWork> };

  /** Bind only for the lifetime of the test file. */
  export function bind(work?: ReturnType<typeof stageWork>): void {
    if (work) worker[key] = work;
    else delete worker[key];
  }

  /** No observer is installed outside the profiled unit lane. */
  export function current() {
    return worker[key];
  }

  /** Preserve a caller's observer, including its completion callbacks. */
  export function options(props: AutoMovieCompiler.IProps = {}): AutoMovieCompiler.IProps {
    if (!current()) return props;
    return { ...props, observe(event, close) {
      props.observe?.(event, close);
      current()?.observe(event, close);
    } };
  }
}
