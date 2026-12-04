import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { composeMotionHumanAction } from "./composeMotionHumanAction";
import { motionClock } from "./motionClock";
import { nclose } from "../../../../../test/src/features/internal/nclose";

export function test_motions_compose_composition_operator(): void {
  const failures: string[] = [];
  const reads: Map<number, number> = new Map();
  const writes: Map<number, number> = new Map();
  const retained: IRetainedReaders = {};
  const sentinel: Error = new Error("owned composer failure");
  const t: number = 0.25;
  const nearby: number = t + Number.EPSILON;
  let mode: QueryMode = "plain";
  let depth: number = 0;
  function check(label: string, condition: boolean): void {
    if (!condition) failures.push(label);
  }
  function count(map: Map<number, number>, seconds: number): void {
    map.set(seconds, (map.get(seconds) ?? 0) + 1);
  }
  function reset(): void {
    reads.clear();
    writes.clear();
  }
  const base: IAutoMovieMotionHumanActionPlan = {
    end: 1,
    contacts: [],
    events: [],
    posture: (seconds: number): IAutoMovieMotionHumanPosture => {
      count(reads, seconds);
      return {
        root: { x: seconds, y: 0, z: 0 },
        yaw: 0,
        pitch: 10 * seconds,
        roll: 0,
        joints: {},
        limbs: {},
      };
    },
  };
  const trunk: IAutoMovieMotionHumanPrimitive = {
    channels: ["trunk"],
    start: 0,
    end: 1,
    prepare: (before: Reader): IAutoMovieMotionHumanPrimitive => {
      retained.base = before;
      check("base prefix during prepare", nclose(before(t).pitch, 2.5, 0));
      before(t);
      before(nearby);
      return trunk;
    },
    write: (
      under: IAutoMovieMotionHumanPosture,
      seconds: number,
      before?: Reader,
    ): IAutoMovieMotionHumanPosture => {
      count(writes, seconds);
      if (before === undefined)
        throw new Error("The composed trunk has no base reader");
      check(
        "nested base prefix first read",
        nclose(before(seconds).pitch, 10 * seconds, 0),
      );
      check(
        "nested base prefix second read",
        nclose(before(seconds).pitch, 10 * seconds, 0),
      );
      return { ...under, pitch: under.pitch + 1 };
    },
  };
  const head: IAutoMovieMotionHumanPrimitive = {
    channels: ["head"],
    start: 0,
    end: 1,
    prepare: (before: Reader): IAutoMovieMotionHumanPrimitive => {
      retained.trunk = before;
      check("trunk prefix during prepare", nclose(before(t).pitch, 3.5, 0));
      before(t);
      return head;
    },
    write: (
      under: IAutoMovieMotionHumanPosture,
      seconds: number,
      before?: Reader,
    ): IAutoMovieMotionHumanPosture => {
      const first: IAutoMovieMotionHumanPosture = before!(seconds);
      if (depth === 1 && mode === "inner-failure") throw sentinel;
      if (depth === 0 && (mode === "nested" || mode === "inner-failure")) {
        depth++;
        try {
          const nested: IAutoMovieMotionHumanPosture = plan!.posture(0.75);
          check("nested numeric result", nclose(nested.joints.head![0], 17, 0));
        } catch (error) {
          if (mode !== "inner-failure" || error !== sentinel) throw error;
        } finally {
          depth--;
        }
      }
      const second: IAutoMovieMotionHumanPosture = retained.trunk!(seconds);
      if (mode === "outer-failure" && depth === 0) throw sentinel;
      return {
        ...under,
        joints: { ...under.joints, head: [first.pitch + second.pitch, 0, 0] },
      };
    },
  };
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base,
    clock: motionClock(1, []),
    primitives: [head, trunk],
  });
  check("prepare queries own separate exact-time work", reads.get(t) === 4);
  check(
    "prepare preserves adjacent exact time",
    reads.get(nearby) === 1 && reads.size === 2,
  );
  check(
    "prepare shares nested work only inside each requested trunk prefix",
    writes.get(t) === 2 && !writes.has(nearby),
  );
  for (const scenario of ["plain", "nested", "inner-failure"] as const) {
    mode = scenario;
    reset();
    const shown: IAutoMovieMotionHumanPosture = plan.posture(t);
    check(`${scenario}: root arithmetic`, nclose(shown.root.x, t, 0));
    check(`${scenario}: head arithmetic`, nclose(shown.joints.head![0], 7, 0));
    check(
      `${scenario}: outer scope restored`,
      reads.get(t) === 1 && writes.get(t) === 1,
    );
    check(
      `${scenario}: inner work scope`,
      scenario === "plain"
        ? reads.size === 1
        : reads.get(0.75) === 1 && writes.get(0.75) === 1,
    );
  }
  mode = "plain";
  reset();
  plan.posture(t);
  plan.posture(t);
  check(
    "two public queries own fresh scopes",
    reads.get(t) === 2 && writes.get(t) === 2,
  );
  reset();
  retained.trunk!(t);
  retained.trunk!(t);
  check(
    "retained reader outside evaluation owns fresh scopes",
    reads.get(t) === 2 && writes.get(t) === 2,
  );

  mode = "outer-failure";
  reset();
  let caught: unknown;
  try {
    plan.posture(t);
  } catch (error) {
    caught = error;
  }
  check("outer write preserves its actual exception", caught === sentinel);
  mode = "plain";
  const recovered: IAutoMovieMotionHumanPosture = plan.posture(t);
  check(
    "outer throw releases partial prefixes",
    reads.get(t) === 2 && writes.get(t) === 2,
  );
  check(
    "outer throw leaves correct next value",
    nclose(recovered.joints.head![0], 7, 0),
  );

  reset();
  caught = undefined;
  try {
    composeMotionHumanAction({
      base,
      clock: motionClock(1, []),
      primitives: [
        {
          channels: ["head"],
          start: 0,
          end: 1,
          write: (
            under: IAutoMovieMotionHumanPosture,
          ): IAutoMovieMotionHumanPosture => under,
          prepare: (before: Reader): IAutoMovieMotionHumanPrimitive => {
            retained.failed = before;
            before(t);
            throw sentinel;
          },
        },
      ],
    });
  } catch (error) {
    caught = error;
  }
  check("prepare preserves its actual exception", caught === sentinel);
  retained.failed!(t);
  retained.failed!(t);
  check(
    "throwing prepare releases its retained reader scope",
    reads.get(t) === 3,
  );
  assert.deepEqual(failures, [], "composer evaluation scopes");
}

/**
 * A prior primitive's completed contribution at the requested action-local
 * second.
 */
type Reader = (seconds: number) => IAutoMovieMotionHumanPosture;

/** Readers retained by callbacks during preparation or a failing evaluation. */
interface IRetainedReaders {
  base?: Reader;
  trunk?: Reader;
  failed?: Reader;
}

/** The reentrant evaluation behavior exercised on the next query. */
type QueryMode = "plain" | "nested" | "inner-failure" | "outer-failure";
