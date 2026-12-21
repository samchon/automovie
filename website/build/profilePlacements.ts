import type { IAutoMovieCompilerExecution } from "@automovie/compiler";
import type { IAutoMoviePreparationHost } from "@automovie/interface";

import type { IProfileBoundary, IProfileCheckpoint, IProfilePlacement, IProfilePlacements } from "./profileTypes.mjs";

const PHASES: ReadonlySet<string> = new Set<IAutoMoviePreparationHost.Phase>([
  "state",
  "proximity",
  "alignment",
  "alignmentTrial",
  "settlement",
  "replanning",
  "subjectBinding",
  "humanTracks",
  "catchBinding",
  "performanceBinding",
]);

/** A synchronous observer and its running totals for one take. */
export interface IProfileObserver {
  observe(event: IAutoMoviePreparationHost.IEvent): void;
  phase: NonNullable<IAutoMoviePreparationHost["__automovieMotionPhase"]>;
  compilerObserve: IAutoMovieCompilerExecution.Observe;
  completed: IProfilePlacements;
}

/** Track direct child time at each active depth of a synchronous take. */
export function profilePlacements(
  send: (checkpoint: IProfileCheckpoint) => void,
  now: () => number = () => Number(process.hrtime.bigint()) / 1e6,
): IProfileObserver {
  const completed: IProfilePlacements = { count: 0, elapsedMs: 0 };
  const childrenMs: number[] = [];
  const phases: number[] = [];
  let active: IProfileBoundary | undefined;
  let beforeAction: IProfileBoundary | undefined;
  function report(boundary: IProfileBoundary, observedMs: number): void {
    send({ ...boundary, observedMs, completed: { ...completed } });
  }
  const phase: IProfileObserver["phase"] = (name, performer, act) => {
    const outer = active;
    const own: IProfileBoundary = { phase: name, placement: performer + "." + act };
    active = own;
    phases.push(0);
    const start = now();
    report(own, start);
    return () => {
      const end = now();
      const elapsedMs = end - start;
      const exclusiveMs = Math.max(0, elapsedMs - phases.pop()!);
      if (phases.length > 0) phases[phases.length - 1]! += elapsedMs;
      const prior = completed.phases?.[name];
      // Replace the changed total. Earlier checkpoints retain their prefix.
      completed.phases = {
        ...completed.phases,
        [name]: {
          count: (prior?.count ?? 0) + 1,
          elapsedMs: (prior?.elapsedMs ?? 0) + elapsedMs,
          exclusiveMs: (prior?.exclusiveMs ?? 0) + exclusiveMs,
        },
      };
      active = outer;
      report(outer ?? { ...own, finished: true }, end);
    };
  };
  function observe(event: IAutoMoviePreparationHost.IEvent): void {
    if (event.type !== "action") return;
    if (event.milliseconds === undefined) {
      if (childrenMs.push(0) !== 1) return;
      beforeAction = active;
      active = { placement: event.performer + "." + event.act };
      report(active, now());
      return;
    }
    const elapsedMs: number = event.milliseconds;
    // Observer events cross IPC/JSONL boundaries; ignore non-finite or negative durations.
    if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return;
    const childMs: number = childrenMs.pop() ?? 0;
    const exclusiveMs: number = Math.max(0, elapsedMs - childMs);
    const outer: boolean = childrenMs.length === 0;
    if (outer) {
      ++completed.count;
      completed.elapsedMs += elapsedMs;
    } else {
      // The child's elapsed time already includes all of its descendants.
      childrenMs[childrenMs.length - 1]! += elapsedMs;
    }
    const longest: boolean = outer && (!completed.longest || completed.longest.elapsedMs < elapsedMs);
    const longestExclusive: boolean = !completed.longestExclusive || completed.longestExclusive.exclusiveMs < exclusiveMs;
    if (longest || longestExclusive) {
      const placement: IProfilePlacement = { performer: event.performer, act: event.act, elapsedMs, exclusiveMs };
      if (longest) completed.longest = placement;
      if (longestExclusive) completed.longestExclusive = placement;
    }
    if (outer) {
      active = beforeAction;
      if (active !== undefined) report(active, now());
    }
  }
  const compilerObserve: IAutoMovieCompilerExecution.Observe = (event, onComplete): void => {
    if (event.type !== "service") return;
    if (event.name.startsWith("motion.action.")) {
      const rest: string = event.name.slice("motion.action.".length);
      const dot: number = rest.indexOf(".");
      const performer: string = dot === -1 ? rest : rest.slice(0, dot);
      const act: string = dot === -1 ? "" : rest.slice(dot + 1);
      const started: number = now();
      observe({ type: "action", performer, act });
      onComplete?.((): void => {
        observe({ type: "action", performer, act, milliseconds: Math.max(0, now() - started) });
      });
      return;
    }
    if (!event.name.startsWith("motion.")) return;
    const suffix: string = event.name.slice("motion.".length);
    if (!PHASES.has(suffix)) return;
    const close: () => void = phase(suffix as IAutoMoviePreparationHost.Phase, "", "");
    onComplete?.(close);
  };
  return { observe, phase, compilerObserve, completed };
}
