import type { IAutoMovieCompilerExecution } from "@automovie/compiler";
import type { IAutoMoviePreparationHost } from "@automovie/interface";

import { recordProfileDecision } from "./profileExplanation";
import { prepareProfileRequests, profileBypass, profileField } from "./profileRequest";
import type { IProfileExplanation, IProfileOccurrence, IProfileResult, IProfileStage, IProfileWorkCheckpoint, IProfileWorkCount, ProfileMode } from "./profileTypes.mjs";

type Call = (this: unknown, ...args: unknown[]) => unknown;
type Observe = NonNullable<IAutoMoviePreparationHost["__automovieMotionProgress"]>;

interface IFrame {
  operation: string;
  path: string;
  children: number;
  childMs: number;
  evaluated: boolean;
  scope?: IScope;
  pass?: number;
  attempt?: number;
}

interface IScope {
  slot: number;
  intent: unknown;
  occurrence: IProfileOccurrence;
  phase: IProfileWorkCount["phase"];
}

/** Hooks injected into one checkout-only profiling run. */
interface IProfileWork {
  start(id: string, selected?: ProfileMode): void;
  stage(value: IProfileStage["stage"]): void;
  listen(observe: Observe): Observe;
  observe(event: IAutoMovieCompilerExecution): void;
  finish(result: IProfileResult): void;
  invoke(operation: string, call: Call, receiver: unknown, args: unknown[]): unknown;
  playback(call: Call, receiver: unknown, args: unknown[]): unknown;
  diagnose(operation: string, call: Call, receiver: unknown, args: unknown[]): unknown;
}

const readers: ReadonlyMap<string, string> = new Map([
  ["preparePlaceHumanIntent", "placement"],
  ["prepareFitHumanLimb", "fit"],
  ["prepareKeyProjection", "lookup"],
  ["prepareProjectHumanLimb", "projection"],
  ["prepareSolveHumanLimbFit", "candidate"],
  ["prepareAgain", "settlement"],
  ["prepareSupportInterval", "support"],
  ["prepareHumanPlaybackPose", "pose"],
  ["preparePaceHumanMotion", "pace"],
  ["prepareHumanArmTrajectoryEvaluate", "evaluate"],
  ["prepareHumanArmObstacles", "obstacles"],
  ["preparePoseBones", "forwardKinematics"],
  ["prepareHumanArmTrajectoryMaterialSweep", "materialSweep"],
  // Overlap and sweep owners bind a frame reader, which binds a pair reader.
  ["prepareCrossing", "crossingFrame"],
  ["crossingFrame", "crossing"],
  ["prepareEmbedded", "embeddedFrame"],
  ["embeddedFrame", "embedded"],
  ["prepareLinks", "sweepFrame"],
  ["sweepFrame", "sweep"],
]);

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
 * One serial profile run. A case owns the stack and the exact keys.
 *
 * Group calls by stage and immediate consumer, crediting each distinct request
 * to its first consumer. Opaque invocations and keys beyond the retention
 * budget remain unclassified. Row times exclude key encoding, explanation
 * recording and checkpoint delivery. Job totals include all observer work.
 */
export function createProfileWork(now: () => number, send: (event: IProfileWorkCheckpoint) => void): IProfileWork {
  const rows: Map<string, IProfileWorkCount> = new Map();
  const requests: Set<string> = new Set();
  let root: IFrame | undefined;
  let frame: IFrame | undefined;
  let phase: IProfileStage["stage"] = "preparation";
  let first: IProfileWorkCheckpoint["noticed"];
  let identities: ReturnType<typeof prepareProfileRequests> | undefined;
  let next: number = 0;
  let candidates: number = 0;
  let mode: ProfileMode = "work";
  let explanation: IProfileExplanation | undefined;
  let reportedRefusal: boolean = false;
  let observerMs: number = 0;
  let trial: boolean = false;

  function start(id: string, selected: ProfileMode = "work"): void {
    mode = selected;
    reportedRefusal = false;
    observerMs = 0;
    trial = false;
    explanation = mode === "work" ? undefined : { roots: 0, events: [], omitted: 0, occupied: 0 };
    rows.clear();
    requests.clear();
    first = undefined;
    next = candidates = 0;
    identities = mode === "explain" ? undefined : prepareProfileRequests();
    phase = "preparation";
    root = frame = { operation: "case", path: id, children: 0, childMs: 0, evaluated: false };
  }

  function stage(value: IProfileStage["stage"]): void {
    phase = value;
    checkpoint();
  }

  function checkpoint(): void {
    const start: number = now();
    send({ workCheckpoint: [...rows.values()], mode, ...(explanation && { explanation }), ...(first && { noticed: first }) });
    observerMs += now() - start;
  }

  /** In explanation-only mode keep the same early refusal boundary, without work rows. */
  function diagnose(operation: string, call: Call, receiver: unknown, args: unknown[]): unknown {
    const owner: IFrame | undefined = root;
    const inherited: boolean = trial || (operation === "preparePlaceHumanIntent" && args[3] === true);
    const reader: Call = Reflect.apply(call, receiver, args) as Call;
    if (!owner) return reader;
    return function (this: unknown, ...input: unknown[]): unknown {
      const previous: boolean = trial;
      trial = previous || inherited || owner !== root;
      try {
        const result: unknown = Reflect.apply(reader, this, input);
        if (!trial && owner === root && profileField(result, "success") === false)
          notice(profileField(result, "errors"));
        return result;
      } finally {
        trial = previous;
      }
    };
  }

  function playback(call: Call, receiver: unknown, args: unknown[]): unknown {
    const report: IProfileExplanation | undefined = explanation;
    if (report === undefined) return Reflect.apply(call, receiver, args);
    if (args[1] !== undefined) {
      ++report.occupied;
      return Reflect.apply(call, receiver, args);
    }
    const ordinal: number = report.roots++;
    args[1] = {
      root: ordinal, generation: 0,
      trace(event: unknown): void {
        if (explanation !== report) return;
        const before: number = now();
        recordProfileDecision(report, event);
        const reportNow: boolean = !reportedRefusal &&
          (profileField(event, "type") === "refused" || profileField(event, "severity") === "error");
        observerMs += now() - before;
        if (reportNow) {
          reportedRefusal = true;
          checkpoint();
        }
      },
    };
    return Reflect.apply(call, receiver, args);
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

  function listen(observe: Observe): Observe {
    const owner: IFrame | undefined = root;
    return (event: IAutoMoviePreparationHost.IEvent): void => {
      if (!owner || root !== owner) return;
      observe(event);
      if (root === owner && !trial && frame?.scope?.phase !== "trial" && profileField(event, "type") === "findings")
        notice(profileField(event, "errors"));
    };
  }

  function observe(event: IAutoMovieCompilerExecution): void {
    const owner: IFrame | undefined = root;
    if (!owner || mode === "explain") return;
    const step: IProfileWorkCount["phase"] = phase === "recording" ? "sampling" : "setup";
    const occurrenceKey: string = event.occurrence === undefined
      ? ""
      : [
          event.occurrence.owners.map((o) => `${o.type}:${o.id}`).join(","),
          event.occurrence.calls.join(","),
          event.occurrence.iterations.join(","),
        ].join(":");
    const key: string = [phase, "compiler", event.entry, event.name, occurrenceKey].join("/");
    let row: IProfileWorkCount | undefined = rows.get(key);
    if (!row) {
      row = {
        operation: event.name,
        stage: phase,
        consumer: "compiler",
        firstPath: owner.path + "/" + owner.children++,
        phase: step,
        calls: 0,
        unique: 0,
        unclassified: 0,
        overflow: 0,
        candidates: 0,
        hits: 0,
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
      return;
    }
    ++row.calls;
    if (event.type === "execute") ++row.unique;
    else if (event.type === "reuse" || event.type === "verify") ++row.hits;
    else if (event.type === "service") ++row.bypasses;
  }

  function finish(result: IProfileResult): void {
    if (mode !== "explain") result.work = [...rows.values()];
    if (explanation) result.explanation = explanation;
    explanation = undefined;
    if (result.status === "refused" || result.status === "error" || result.status === "timeout") {
      if (first) result.firstFinding = first;
      else if (result.refusal) result.firstFinding = finding(result.refusal);
    }
    root = frame = undefined;
    identities = undefined;
    requests.clear();
    rows.clear();
  }

  function count(row: IProfileWorkCount, key: string | null | undefined): void {
    if (key === undefined) ++row.unclassified;
    else if (key === null || (requests.size >= 65536 && !requests.has(key))) {
      ++row.unclassified;
      ++row.overflow;
    } else if (!requests.has(key)) {
      requests.add(key);
      ++row.unique;
    }
  }

  function invoke(operation: string, call: Call, receiver: unknown, args: unknown[], bound?: IScope, projector?: object): unknown {
    const parent: IFrame | undefined = frame;
    if (parent === undefined) return Reflect.apply(call, receiver, args);
    const start: number = now();
    const path: string = parent.path + "/" + parent.children++;
    let scope: IScope | undefined = bound ?? parent.scope;
    // A previously prepared reader can also be invoked from a lead trial.
    if (bound && parent.scope?.phase === "trial" && bound.phase !== "trial")
      scope = { ...bound, phase: "trial" };
    if (operation === "preparePlaceHumanIntent") {
      const intent: unknown = args[1];
      const performer: unknown = profileField(intent, "subject");
      const act: unknown = profileField(intent, "capability");
      const anchor: unknown = profileField(intent, "anchor");
      if (typeof performer === "string" && typeof act === "string") {
        scope = {
          slot: next++, intent,
          phase: args[3] === true || parent.scope?.phase === "trial" ? "trial" : "placement",
          occurrence: { performer, act, ...(typeof anchor === "string" && { anchor }) },
        };
      }
    }
    const current: IFrame = { operation, path, children: 0, childMs: 0, evaluated: false, scope };
    if (operation === "pace") {
      parent.pass = (parent.pass ?? 0) + 1;
      current.pass = parent.pass;
    } else if (scope === parent.scope) {
      current.pass = parent.pass;
      if (operation === "readAuthoredHumanMotion" && parent.operation === "pace")
        parent.attempt = (parent.attempt ?? 0) + 1;
      current.attempt = parent.attempt;
    }
    const step: IProfileWorkCount["phase"] = scope?.phase ?? (phase === "recording" ? "sampling" : "setup");
    const group: string = [phase, step, scope?.slot, current.pass, current.attempt, parent.operation, operation].join("/");
    let row: IProfileWorkCount | undefined = rows.get(group);
    if (!row) {
      row = {
        operation, stage: phase, consumer: parent.operation, firstPath: path, phase: step,
        occurrence: scope?.occurrence, pass: current.pass, attempt: current.attempt,
        calls: 0, unique: 0, unclassified: 0, overflow: 0, candidates: 0, hits: 0, bypasses: 0,
        unknownEligibility: 0, invalidations: 0, throws: 0, inclusiveMs: 0, exclusiveMs: 0,
      };
      rows.set(group, row);
    }
    ++row.calls;
    if (operation === "candidate") ++row.candidates;
    if (operation === "projection" || operation === "readAuthoredHumanMotion") parent.evaluated = true;
    frame = current;
    let returned: number | undefined;
    let prior: number = observerMs;
    let elapsed: number = 0;
    try {
      if (operation === "lookup") {
        const bypass: boolean | undefined = profileBypass(args);
        if (bypass === undefined) ++row.unknownEligibility;
        else if (bypass) ++row.bypasses;
      }
      count(row, identities!.key(operation, args, projector));
      let reconsidered: boolean = false;
      if (operation === "prepareFixedHumanPlan") {
        if (args[1] === undefined || profileField(args[0], "carrier") !== undefined ||
          profileField(args[0], "stops") !== undefined) ++row.bypasses;
        else reconsidered = profileField(args[0], "settled") === true &&
          profileField(profileField(args[0], "handover"), "placing") !== true &&
          profileField(args[1], "placed") !== undefined;
        const solve: Call = args[3] as Call;
        args[3] = function (this: unknown, ...values: unknown[]): unknown {
          current.evaluated = true;
          return Reflect.apply(solve, this, values);
        };
      }
      // Exclude our setup, including key encoding, from every open ancestor.
      // Measure only the wrapped call, less diagnostics delivered within it.
      const entered: number = now();
      observerMs += entered - start;
      const before: number = observerMs;
      let value: unknown;
      try {
        value = Reflect.apply(call, receiver, args);
      } finally {
        returned = now();
        elapsed = returned - entered - (observerMs - before);
        prior = observerMs;
      }
      if (reconsidered && current.evaluated) ++row.invalidations;
      if (operation === "readHumanPerformanceWhere" && scope && scope.intent === args[1]) {
        const instance: unknown = profileField(value, "instance");
        if (typeof instance === "number") scope.occurrence = { ...scope.occurrence, instance };
      }
      if (((operation === "placement" && step === "placement") ||
        (operation === "settlement" && step !== "trial")) &&
        profileField(value, "success") === false)
        notice(profileField(value, "errors"));
      if (operation === "sameHumanEntryRates") {
        if (value) ++row.hits;
        else ++row.invalidations;
      }
      if ((operation === "lookup" || operation === "settlement" ||
        operation === "prepareFixedHumanPlan") && !current.evaluated) ++row.hits;
      const reader: string | undefined = readers.get(operation);
      // An owner may decline to bind a reader, as the material sweep does.
      if (reader === undefined || typeof value !== "function") return value;
      const owner: IFrame | undefined = root;
      const captured: IScope | undefined = reader === "settlement" && scope
        ? { ...scope, phase: "settlement" }
        : reader === "placement" ? scope : undefined;
      const project: object | undefined = reader === "lookup" ? args[0] as object : undefined;
      function sampled(this: unknown, ...input: unknown[]): unknown {
        if (owner !== root) {
          // An old reader may still close over wrapped children.
          // Suppress the entire old subtree without changing the new stack.
          const current: IFrame | undefined = frame;
          frame = undefined;
          try {
            return Reflect.apply(value as Call, this, input);
          } finally {
            frame = current;
          }
        }
        return invoke(reader!, value as Call, this, input, captured, project);
      }
      if (reader === "projection") identities!.project(sampled, args);
      return sampled;
    } catch (error: unknown) {
      ++row.throws;
      throw error;
    } finally {
      frame = parent;
      if (operation === "placement" && scope) row.occurrence = scope.occurrence;
      parent.childMs += elapsed;
      row.inclusiveMs += elapsed;
      row.exclusiveMs += elapsed - current.childMs;
      // A refusal checkpoint can be sent after the law returns. Its cost
      // lies inside this whole exit interval and must only be deducted once.
      observerMs = prior + (now() - (returned ?? start));
      if (operation === "placement" || (operation === "candidate" && ++candidates % 1024 === 0))
        checkpoint();
    }
  }

  return { start, stage, listen, observe, finish, invoke, playback, diagnose };
}

/** Injected only into the diagnostic esbuild graph. */
export const PROFILE_WORK: IProfileWork = createProfileWork(
  (): number => performance.now(),
  (event: IProfileWorkCheckpoint): void => {
    process.send!(event);
  },
);
