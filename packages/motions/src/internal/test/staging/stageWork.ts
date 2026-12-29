import type { AutoMovieCompiler, IAutoMovieCompilerExecution } from "@automovie/compiler";

import type { IPlayedActs } from "./IPlayedActs";

/** One test or suite hook. A repeated request has its own ordinal within the attempt. */
export function stageWork(write: (record: stageWork.IRecord) => void) {
  let request = 0;
  const counts = new Map<string, number>();
  const count = (key: string) => {
    const n = (counts.get(key) ?? 0) + 1;
    counts.set(key, n);
    return n;
  };
  const mark = (phase: string, detail?: unknown) => {
    if (phase === "setup") ++request;
    write({ request, phase, detail });
  };
  // Keep the first six requests, then logarithmic checkpoints. Record exact
  // totals at each return to assertions and at the end of the case.
  const checkpoint = (n: number) => n <= 6 || Number.isInteger(Math.log2(n));
  const active: string[] = [];
  const observe: IAutoMovieCompilerExecution.Observe = (event, close) => {
    if (!event.name.startsWith("stagingCompilation.")) return;
    const n = count(event.type + " " + event.name);
    if (!checkpoint(n)) return;
    mark(event.name, { ...event, n, parent: active.at(-1) });
    if (close) {
      active.push(event.name);
      close(() => {
        active.pop();
        mark("returned", { name: event.name, n, parent: active.at(-1) });
      });
    }
  };
  const reader = (source: Required<IPlayedActs>["reader"]): Required<IPlayedActs>["reader"] => ({
    read(at) {
      const n = count("sample");
      if (checkpoint(n)) mark("sample", { n, second: at.second, side: at.side ?? "right", rates: at.rates ?? false });
      const sample = source.read(at);
      if (checkpoint(n)) mark("sampled", { n });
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
