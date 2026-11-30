import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanPostureMemo } from "../../../../../packages/motions/src/posture/internal/HumanPostureMemo";
import { resolveHumanPostureSource } from "../../../../../packages/motions/src/posture/internal/resolveHumanPostureSource";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * `HumanPostureMemo.resolve` solves each distinct resolve input once per body:
 * a repeat of an earlier input is answered from that solve's stored copy, every
 * value in the input is part of the key, each result handed out is its own
 * copy, a body keeps at most `CAPACITY` results and drops the least recently
 * used, and a solve that throws stores nothing. The owned resolve routed
 * through it gives the public resolve's pose.
 *
 * The memo is driven through its own `solve` argument, which counts the solves
 * and returns a pose stamped with the solve's number, so a hit and a miss are
 * told apart by the number they return.
 *
 * Scenarios:
 *
 * 1. The same posture twice solves once, and the second result carries the first
 *    solve's number in a record of its own.
 * 2. Writing into a handed-out pose leaves the next hit as stored.
 * 3. A goal point moved by 1e-12 m, a yaw of -0 for 0, a requested bone set, a
 *    continuation seed and another projector each solve again.
 * 4. After `CAPACITY` further distinct postures the first one solves again, while
 *    the earliest of them is still answered.
 * 5. A solve that throws is solved again on the next call.
 * 6. A hit on a result holding -0, a null seed, an `undefined` value and a
 *    nested arc equals `structuredClone` of it member for member (`Object.is`,
 *    the same keys in the same order), and no record of it is the stored
 *    result's.
 * 7. On a second body, the owned resolve of a reaching posture, asked twice,
 *    equals the public resolve's pose joint for joint, to zero tolerance. The
 *    key holds no solve, so the stamped solves above stay on the first body.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the per-body solve-once contract, the copy per hit, the bound and the throwing solve.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the memo with a counting solve on a stored body, and the owned resolve against the public one on the same body.
 * @evidence contracts/development/testing.md#independent-expectations Solve counts follow from the contract alone; each key change flips one value; the owned pose must equal the public resolve's exactly.
 */
export async function test_motions_posture_human_posture_memo(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  let solves: number = 0;
  function stamped(): IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
    ++solves;
    return {
      pose: {
        skeleton: "stamped",
        root: null,
        joints: [{ bone: "hips", flexion: solves, abduction: 0, twist: 0 }],
      },
      seeds: {},
      values: {},
    };
  }
  function posture(x: number): IAutoMovieMotionHumanPosture {
    return {
      root: { x, y: body.measure.hipHeight, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: { leftUpperArm: [0, 25, 0] },
      limbs: {
        rightArm: {
          point: { x: 0.3, y: 1.1, z: 0.3 },
          bend: { x: 0, y: -1, z: 0 },
        },
      },
    };
  }
  function resolve(
    value: IAutoMovieMotionHumanPosture,
    near: IAutoMovieMotionHumanResolveHumanPosture.INear = {},
    requested?: ReadonlySet<"leftHand">,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
    return HumanPostureMemo.resolve(
      body,
      value,
      near,
      requested,
      projection,
      stamped,
    );
  }
  function stamp(
    seeded: IAutoMovieMotionHumanResolveHumanPosture.ISeeded,
  ): number {
    return seeded.pose.joints[0]!.flexion!;
  }

  // 1. Solved once; the hit is a copy.
  const first: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = resolve(
    posture(0),
  );
  const again: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = resolve(
    posture(0),
  );
  TestValidator.equals("one solve for a repeat", solves, 1);
  TestValidator.equals("the hit carries the first solve", stamp(again), 1);
  TestValidator.predicate("the hit is a record of its own", again !== first);

  // 2. A caller's write does not reach the stored copy.
  again.pose.joints[0]!.flexion = 99;
  TestValidator.equals(
    "the next hit is as stored",
    stamp(resolve(posture(0))),
    1,
  );

  // 3. Every changed value solves again.
  const moved: IAutoMovieMotionHumanPosture = posture(0);
  moved.limbs.rightArm!.point.x += 1e-12;
  TestValidator.equals("a moved goal point", stamp(resolve(moved)), 2);
  TestValidator.equals(
    "negative zero yaw",
    stamp(resolve({ ...posture(0), yaw: -0 })),
    3,
  );
  TestValidator.equals(
    "a requested bone set",
    stamp(resolve(posture(0), {}, new Set(["leftHand"] as const))),
    4,
  );
  TestValidator.equals(
    "a continuation seed",
    stamp(
      resolve(posture(0), {
        rightArm: { swivel: 10, branch: 0, tolerance: 0.01 },
      }),
    ),
    5,
  );
  TestValidator.equals(
    "another projector",
    stamp(resolve(posture(0), {}, undefined, (p: IAutoMoviePose) => p)),
    6,
  );

  // 4. The least recently used is dropped beyond the bound.
  resolve(posture(0));
  const before: number = solves;
  for (let i: number = 1; i <= HumanPostureMemo.CAPACITY; ++i)
    resolve(posture(i));
  TestValidator.equals(
    "every new posture solved",
    solves,
    before + HumanPostureMemo.CAPACITY,
  );
  TestValidator.equals(
    "the earliest of them is still held",
    stamp(resolve(posture(1))),
    before + 1,
  );
  TestValidator.equals(
    "the oldest is solved again",
    stamp(resolve(posture(0))),
    before + HumanPostureMemo.CAPACITY + 1,
  );

  // 5. A throwing solve stores nothing.
  const thrown: IAutoMovieMotionHumanPosture = posture(-1);
  TestValidator.error("the solve throws", () =>
    HumanPostureMemo.resolve(body, thrown, {}, undefined, undefined, () => {
      throw new Error("refused");
    }),
  );
  const counted: number = solves;
  resolve(thrown);
  TestValidator.equals("solved after the throw", solves, counted + 1);

  // 6. A hit is the stored result value for value, as `structuredClone`
  // copies it: -0, a null seed, an `undefined` value and a nested arc kept,
  // and none of its records the stored one's.
  const rich: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = {
    pose: {
      skeleton: "rich",
      root: {
        translation: { x: -0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      joints: [{ bone: "leftUpperArm", flexion: -0, abduction: null, twist: 3 }],
    },
    seeds: {
      leftArm: {
        swivel: 12.5,
        branch: 1,
        admitted: { from: -0, to: 40 },
      },
      rightArm: null,
    },
    values: { leftArm: undefined },
  };
  const richPosture: IAutoMovieMotionHumanPosture = posture(-2);
  HumanPostureMemo.resolve(
    body,
    richPosture,
    {},
    undefined,
    undefined,
    () => rich,
  );
  const hit: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    HumanPostureMemo.resolve(body, richPosture, {}, undefined, undefined, () => {
      throw new Error("a hit solves nothing");
    });
  function walk(
    path: string,
    a: unknown,
    b: unknown,
    seen: (path: string, a: unknown, b: unknown) => void,
  ): void {
    seen(path, a, b);
    if (typeof a !== "object" || a === null) return;
    if (typeof b !== "object" || b === null) return;
    for (const key of Object.keys(a))
      walk(
        `${path}.${key}`,
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
        seen,
      );
  }
  walk("hit", hit, structuredClone(rich), (path, a, b): void => {
    TestValidator.predicate(
      `${path} as structuredClone copies it`,
      typeof a === "object" && a !== null
        ? typeof b === "object" &&
            b !== null &&
            Array.isArray(a) === Array.isArray(b) &&
            Object.keys(a).join() === Object.keys(b).join()
        : Object.is(a, b),
    );
  });
  walk("hit", hit, rich, (path, a, b): void => {
    if (typeof a === "object" && a !== null)
      TestValidator.predicate(`${path} is a record of its own`, a !== b);
  });

  // 7. The owned resolve equals the public one.
  const other: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const reaching: IAutoMovieMotionHumanPosture = posture(0);
  const owned: IAutoMoviePose[] = [0, 1].map(
    (): IAutoMoviePose =>
      resolveHumanPostureSource.owned(
        other,
        reaching,
        {},
        undefined,
        undefined,
        undefined,
      ).pose,
  );
  const plain: IAutoMoviePose = resolveHumanPostureSource(
    other,
    reaching,
    undefined,
    {},
    undefined,
    undefined,
    undefined,
  ).pose;
  for (const pose of owned) {
    TestValidator.equals(
      "joint count",
      pose.joints.length,
      plain.joints.length,
    );
    pose.joints.forEach((joint, i: number): void => {
      const expected = plain.joints[i]!;
      TestValidator.equals("bone", joint.bone, expected.bone);
      for (const axis of ["flexion", "abduction", "twist"] as const)
        TestValidator.predicate(
          `${joint.bone} ${axis}`,
          nclose(joint[axis] ?? 0, expected[axis] ?? 0, 0) &&
            (joint[axis] === null) === (expected[axis] === null),
        );
    });
  }
  TestValidator.predicate(
    "the hit is a pose of its own",
    owned[0] !== owned[1],
  );
}
