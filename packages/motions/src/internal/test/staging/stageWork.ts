import type { AutoMovieCompiler, IAutoMovieCompilerExecution } from "@automovie/compiler";
import { types } from "node:util";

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
    // Keep both ends of the return gap even after the first six plays.
    const logged = (event.type === "execute" &&
      (event.name === "stagingCompilation.playedContent" || event.name === "stagingCompilation.played")) || checkpoint(n);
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
  return { mark, observe, reader, count, totals: () => Object.fromEntries(counts) };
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

  // A suite session outlives individual cases. Charge each host call to the
  // current case, without retaining the inspected object or timing every call.
  function probe(name: keyof AutoMovieCompiler.IBrands) {
    const label = "brand " + name;
    const check: (item: object) => boolean = types[name];
    return (item: object) => {
      current()?.count(label);
      return check(item);
    };
  }
  const traced: AutoMovieCompiler.IBrands = {
    isMap: probe("isMap"),
    isSet: probe("isSet"),
    isAnyArrayBuffer: probe("isAnyArrayBuffer"),
    isArrayBuffer: probe("isArrayBuffer"),
    isSharedArrayBuffer: probe("isSharedArrayBuffer"),
  };

  /** Keep explicit host choices and both observers under the compiler's single completion callback. */
  export function options(props: AutoMovieCompiler.IProps = {}): AutoMovieCompiler.IProps {
    if (!current()) return { brands: types, ...props };
    return { brands: traced, ...props, observe(event, close) {
      let caller: (() => void) | undefined;
      props.observe?.(event, close && ((done) => { caller = done; }));
      if (!close || !caller) return current()?.observe(event, close);
      let finish: (() => void) | undefined;
      current()?.observe(event, (done) => { finish = done; });
      close(() => {
        try {
          finish?.();
        } finally {
          caller?.();
        }
      });
    } };
  }
}
