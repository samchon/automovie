import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { PLANNED_EVENTS_ON_REFUSAL } from "./PLANNED_EVENTS_ON_REFUSAL";
import { prepareHumanAuthoringResult } from "./prepareHumanAuthoringResult";

test("retains the first refused part and its alignment hints but only findings from later outcomes", (): void => {
  const planned: IAutoMovieMotionEvent[] = [{ name: "arrival", time: 1 }];
  const started: IAutoMovieMotionEvent = { name: "start", time: 0 };
  const stopped: IAutoMovieMotionEvent = { name: "stop", time: 0.5 };
  const first: IAutoMovieMotionError = finding("left");
  const later: IAutoMovieMotionError = finding("right");
  const early: IAutoMovieMotionError = finding("entry", "warning");
  const late: IAutoMovieMotionError = finding("exit", "warning");
  let reads: number = 0;
  const result: ReturnType<typeof prepareHumanAuthoringResult> =
    prepareHumanAuthoringResult({ subject: "actor" }, {
      phases: {
        end: 1,
        events: (): IAutoMovieMotionEvent[] => {
          ++reads;
          return planned;
        },
      },
      decisive: "arrival",
      base: {
        success: true,
        value: prepareHumanPart({ events: [started] }),
        warnings: [early],
      },
      parts: [
        {
          success: false,
          value: prepareHumanPart({ events: [stopped] }),
          errors: [first],
        },
        {
          success: false,
          get value(): never {
            throw new Error("The suffix has no playable value.");
          },
          errors: [later],
          warnings: [late],
        },
      ],
    });
  assert.ok(!result.success);
  assert.equal(result.errors.length, 2);
  assert.equal(result.errors[0], first);
  assert.equal(result.errors[1], later);
  assert.equal(result.warnings?.length, 2);
  assert.equal(result.warnings[0], early);
  assert.equal(result.warnings[1], late);
  const motion: IAutoMovieMotionHumanPrepared | null = result.value;
  assert.ok(motion);
  assert.equal(motion.events.length, 2);
  assert.equal(motion.events[0], started);
  assert.equal(motion.events[1], stopped);
  assert.equal(motion.decisive, undefined);
  assert.equal(reads, 1);
  assert.ok(PLANNED_EVENTS_ON_REFUSAL in motion);
  assert.equal(motion[PLANNED_EVENTS_ON_REFUSAL], planned);
  assert.ok(!Object.hasOwn({ ...motion }, PLANNED_EVENTS_ON_REFUSAL));
});

test("a missing base suppresses phase events without suppressing independent part findings", (): void => {
  const result: ReturnType<typeof prepareHumanAuthoringResult> =
    prepareHumanAuthoringResult({ subject: "actor" }, {
      phases: {
        end: 1,
        events: (): never => {
          throw new Error("No motion can use these alignment events.");
        },
      },
      base: { success: false, value: null, errors: [finding("base")] },
      parts: [
        { success: false, value: null, errors: [finding("overlay")] },
      ],
    });
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.deepEqual(result.errors.map(({ axis }: IAutoMovieMotionError): string => axis), ["base", "overlay"]);
});

test("collects live tracks before indexing inputs and binds after the phase callback", (): void => {
  let name: string = "original";
  const reads: string[] = [];
  const first: IAutoMovieMotionHumanPreparedInput = {
    get name(): string {
      reads.push(name);
      return name;
    },
    target: { type: "root", entity: "carrier" },
  };
  const duplicate: IAutoMovieMotionHumanPreparedInput = {
    name: "__proto__",
    target: first.target,
  };
  const phase: IAutoMovieMotionEvent = { name: "touch", time: 0.5 };
  // A later second, so the part's event is its own and not the clock's.
  const added: IAutoMovieMotionEvent = { ...phase, time: 0.75 };
  const trace: string[] = [];
  const part: IAutoMovieMotionHumanPreparedPart = {
    ...prepareHumanPart({ inputs: [duplicate], events: [added] }),
    get tracks(): readonly IAutoMovieMotionHumanPreparedRoot[] {
      trace.push("tracks");
      name = "__proto__";
      return [root("constructor")];
    },
  };
  const result: ReturnType<typeof prepareHumanAuthoringResult> =
    prepareHumanAuthoringResult({ subject: "actor" }, {
      base: prepareHumanPart({ inputs: [first], events: [{ ...phase }] }),
      parts: [part],
      phases: {
        end: 1,
        events: (): IAutoMovieMotionEvent[] => {
          trace.push("phase");
          name = "constructor";
          return [phase];
        },
      },
    });
  assert.ok(result.success);
  assert.deepEqual(trace, ["tracks", "phase"]);
  assert.deepEqual(reads, ["original", "__proto__", "constructor"]);
  assert.equal(result.value.inputs.length, 1);
  assert.equal(result.value.inputs[0], first);
  assert.equal(result.value.tracks[0]?.source, 0);
  assert.equal(result.value.events.length, 2);
  assert.equal(result.value.events[0], phase);
  assert.equal(result.value.events[1], added);
});

test("a throwing track getter stops later parts and the phase callback at the original exception", (): void => {
  const failure: Error = new Error("Track unavailable");
  const trace: string[] = [];
  const part: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({});
  assert.throws(
    (): ReturnType<typeof prepareHumanAuthoringResult> => prepareHumanAuthoringResult({ subject: "actor" }, {
      base: part,
      parts: [
        {
          ...part,
          get tracks(): never {
            trace.push("first");
            throw failure;
          },
        },
        {
          ...part,
          get tracks(): readonly [] {
            trace.push("second");
            return [];
          },
        },
      ],
      phases: {
        end: 1,
        events: (): [] => {
          trace.push("phase");
          return [];
        },
      },
    }),
    (error: unknown): boolean => error === failure,
  );
  assert.deepEqual(trace, ["first"]);
});

function finding(
  axis: string,
  severity: IAutoMovieMotionError["severity"] = "error",
): IAutoMovieMotionError {
  return toHumanMotionError({
    kind: "parameter",
    axis,
    value: -1,
    reason: "The interval ends before it starts.",
    fix: "Move the end after the start.",
  }, 0.5, undefined, severity);
}

function root(input: string): IAutoMovieMotionHumanPreparedRoot {
  return {
    type: "root",
    input,
    start: 0,
    end: 1,
    position: { times: [0, 1], width: 3, degree: 0, coefficients: [0, 0, 0] },
    rotation: {
      times: [0, 1],
      width: 4,
      degree: 0,
      coefficients: [0, 0, 0],
      origins: [0, 0, 0, 1],
    },
  };
}
