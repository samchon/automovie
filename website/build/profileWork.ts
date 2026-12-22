import type { IAutoMovieCompilerExecution } from "@automovie/compiler";
import type { IAutoMoviePreparationHost } from "@automovie/interface";
import { isProxy } from "node:util/types";

import type {
  IProfileOccurrence,
  IProfileResult,
  IProfileStage,
  IProfileWorkCheckpoint,
  IProfileWorkCount,
} from "./profileTypes.mjs";

type Observe = NonNullable<IAutoMoviePreparationHost["__automovieMotionProgress"]>;
type Phase = NonNullable<IAutoMoviePreparationHost["__automovieMotionPhase"]>;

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

interface ICase {
  readonly path: string;
  children: number;
}

/** Hooks injected into one checkout-only `--work` profiling run. */
export interface IProfileWork {
  start(id: string): void;
  stage(value: IProfileStage["stage"]): void;
  listen(observe: Observe): Observe;
  listenPhase(phase: Phase): Phase;
  observe: IAutoMovieCompilerExecution.Observe;
  unobserve(boundary: string): void;
  finish(result: IProfileResult): void;
}

/** Read only own data properties of a known record. Never ask a proxy for its descriptor. */
export function profileField(value: unknown, name: string): unknown {
  if (value === null || typeof value !== "object" || isProxy(value)) return undefined;
  return Object.getOwnPropertyDescriptor(value, name)?.value;
}

/** Keep coordinates and the first diagnosis, excluding arbitrary user data. */
function finding(value: unknown): Record<string, string | number> {
  const result: Record<string, string | number> = {};
  for (const name of ["kind", "act", "performer", "instance", "axis", "fix", "reason"]) {
    const field: unknown = profileField(value, name);
    if (typeof field === "string" || typeof field === "number") result[name] = field;
  }
  // A rounded message can display the threshold even when the error exceeds it.
  const actual: unknown = profileField(value, "value");
  if (typeof actual === "number") result.value = actual;
  const range: unknown = profileField(value, "feasible");
  if (profileField(range, "kind") === "range") {
    for (const name of ["unit", "minimum", "maximum"]) {
      const field: unknown = profileField(range, name);
      if (typeof field === "string" || typeof field === "number") result[name] = field;
    }
  }
  const time: unknown = profileField(profileField(value, "location"), "filmTime");
  if (typeof time === "number") result.filmTime = time;
  return result;
}

/**
 * One serial diagnostic profile run consuming only public instrumentation:
 * `AutoMovieCompiler({ observe })` execution events and
 * `IAutoMoviePreparationHost` action/phase/finding notifications.
 */
export function createProfileWork(
  send: (event: IProfileWorkCheckpoint) => void,
): IProfileWork {
  const rows: Map<string, IProfileWorkCount> = new Map();
  const unobserved: Set<string> = new Set();
  const actions: IProfileOccurrence[] = [];
  const phases: IAutoMoviePreparationHost.Phase[] = [];
  let root: ICase | undefined;
  let currentStage: IProfileStage["stage"] = "preparation";
  let first: IProfileWorkCheckpoint["noticed"];
  let observedEvents: number = 0;
  let active: { children: number } | undefined;

  function inTrial(): boolean {
    return phases.includes("alignmentTrial");
  }

  function inSettlement(): boolean {
    return phases.includes("settlement");
  }

  function start(id: string): void {
    rows.clear();
    unobserved.clear();
    actions.length = 0;
    phases.length = 0;
    first = undefined;
    observedEvents = 0;
    active = undefined;
    currentStage = "preparation";
    root = { path: id, children: 0 };
  }

  function checkpoint(): void {
    send({
      workCheckpoint: [...rows.values()],
      ...(unobserved.size > 0 && { unobserved: [...unobserved] }),
      ...(first && { noticed: first }),
    });
  }

  function stage(value: IProfileStage["stage"]): void {
    currentStage = value;
    checkpoint();
  }

  function notice(errors: unknown): void {
    if (first) return;
    const error: unknown = profileField(errors, "0");
    if (error === undefined || profileField(error, "severity") === "warning") return;
    const fields: Record<string, string | number> = finding(error);
    if (Object.keys(fields).length === 0) return;
    first = fields;
    checkpoint();
  }

  function listen(next: Observe): Observe {
    const owner: ICase | undefined = root;
    return (event: IAutoMoviePreparationHost.IEvent): void => {
      if (!owner || root !== owner) return;
      next(event);
      if (root !== owner) return;
      if (event.type === "action") {
        if (event.milliseconds === undefined) {
          actions.push({ performer: event.performer, act: event.act });
        } else if (actions.length > 0) {
          actions.pop();
          if (actions.length === 0) checkpoint();
        }
        return;
      }
      if (!inTrial() && profileField(event, "type") === "findings")
        notice(profileField(event, "errors"));
    };
  }

  function listenPhase(next: Phase): Phase {
    const owner: ICase | undefined = root;
    return (
      name: IAutoMoviePreparationHost.Phase,
      performer: string,
      act: string,
    ): (() => void) => {
      if (!owner || root !== owner) return (): void => {};
      const close: () => void = next(name, performer, act);
      phases.push(name);
      let closed: boolean = false;
      return (): void => {
        if (closed) return;
        closed = true;
        if (root === owner) {
          const index: number = phases.lastIndexOf(name);
          if (index >= 0) phases.splice(index, 1);
        }
        close();
      };
    };
  }

  const observe: IAutoMovieCompilerExecution.Observe = (event, onComplete) => {
    const owner: ICase | undefined = root;
    if (!owner) return;
    let pushedAction: boolean = false;
    let pushedPhase: IAutoMoviePreparationHost.Phase | undefined;
    if (event.type === "service") {
      if (event.name.startsWith("motion.action.")) {
        const rest: string = event.name.slice("motion.action.".length);
        const dot: number = rest.indexOf(".");
        actions.push({
          performer: dot === -1 ? rest : rest.slice(0, dot),
          act: dot === -1 ? "" : rest.slice(dot + 1),
        });
        pushedAction = true;
      } else if (event.name.startsWith("motion.")) {
        const suffix: string = event.name.slice("motion.".length);
        if (PHASES.has(suffix)) {
          pushedPhase = suffix as IAutoMoviePreparationHost.Phase;
          phases.push(pushedPhase);
        }
      }
    }
    const activeAction: IProfileOccurrence | undefined = actions.at(-1);
    const step: IProfileWorkCount["phase"] = inTrial()
      ? "trial"
      : inSettlement()
        ? "settlement"
        : activeAction !== undefined
          ? "placement"
          : currentStage === "recording"
            ? "sampling"
            : "setup";
    const occurrenceKey: string = event.occurrence === undefined
      ? ""
      : [
          event.occurrence.owners.map((o) => `${o.type}:${o.id}`).join(","),
          event.occurrence.calls.join(","),
          event.occurrence.iterations.join(","),
        ].join(":");
    const actionKey: string = activeAction === undefined
      ? ""
      : `${activeAction.performer}.${activeAction.act}`;
    const key: string = [currentStage, step, "compiler", event.entry, event.name, occurrenceKey, actionKey].join("/");
    let row: IProfileWorkCount | undefined = rows.get(key);
    if (!row) {
      row = {
        operation: event.name,
        stage: currentStage,
        consumer: "compiler",
        firstPath: owner.path + "/" + owner.children++,
        ...(activeAction !== undefined && { occurrence: { ...activeAction } }),
        phase: step,
        calls: 0,
        unique: 0,
        unclassified: 0,
        overflow: 0,
        candidates: 0,
        hits: 0,
        verifies: 0,
        bypasses: 0,
        unknownEligibility: 0,
        invalidations: 0,
        throws: 0,
        inclusiveMs: 0,
        exclusiveMs: 0,
      };
      rows.set(key, row);
    }
    if (event.type === "evict") {
      ++row.invalidations;
    } else {
      ++row.calls;
      if (event.type === "execute") ++row.unique;
      else if (event.type === "reuse") ++row.hits;
      else if (event.type === "verify") row.verifies = (row.verifies ?? 0) + 1;
      else if (event.type === "service") {
        // Service dispatches bypass query memoization and carry no memo key.
        ++row.bypasses;
        ++row.unclassified;
      }
    }
    if (++observedEvents % 1024 === 0) checkpoint();
    if (onComplete) {
      const parent = active;
      const span = { children: 0 };
      active = span;
      const started = performance.now();
      onComplete(() => {
        if (root !== owner) return;
        const elapsed = performance.now() - started;
        row.inclusiveMs += elapsed;
        row.exclusiveMs += elapsed - span.children;
        if (parent) parent.children += elapsed;
        active = parent;
        if (pushedPhase !== undefined) {
          const index: number = phases.lastIndexOf(pushedPhase);
          if (index >= 0) phases.splice(index, 1);
        }
        if (pushedAction && actions.length > 0) {
          actions.pop();
          if (actions.length === 0) checkpoint();
        }
      });
    } else {
      if (pushedPhase !== undefined) {
        const index: number = phases.lastIndexOf(pushedPhase);
        if (index >= 0) phases.splice(index, 1);
      }
      if (pushedAction && actions.length > 0) actions.pop();
    }
  };

  function unobserve(boundary: string): void {
    if (!root) return;
    unobserved.add(boundary);
  }

  function finish(result: IProfileResult): void {
    result.work = [...rows.values()];
    if (unobserved.size > 0) result.unobserved = [...unobserved];
    if (result.status === "refused" || result.status === "error" || result.status === "timeout") {
      if (first) result.firstFinding = first;
      else if (result.refusal) result.firstFinding = finding(result.refusal);
    }
    root = undefined;
    rows.clear();
    unobserved.clear();
    actions.length = 0;
    phases.length = 0;
    first = undefined;
    observedEvents = 0;
    active = undefined;
  }

  return { start, stage, listen, listenPhase, observe, unobserve, finish };
}

/** Injected only into the diagnostic esbuild graph. */
export const PROFILE_WORK: IProfileWork = createProfileWork(
  (event: IProfileWorkCheckpoint): void => {
    process.send!(event);
  },
);
