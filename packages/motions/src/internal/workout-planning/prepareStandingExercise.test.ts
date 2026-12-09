import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareStandingExercise } from "./prepareStandingExercise";

let body: IAutoMovieMotionHumanBody;
beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

function squat(
  params: Omit<IAutoMovieMotionHumanExercise.IParams, "kind">,
  seed: string = "unit",
): IAutoMovieMotionHumanPrepared {
  return prepareStandingExercise(
    motionActionContext<IAutoMovieMotionHumanExercise.IParams>(
      body,
      { kind: "squat", ...params },
      { seed },
    ),
  );
}

function at(prepared: IAutoMovieMotionHumanPrepared, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = prepared.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  assert.ok(event !== undefined, `event ${name}`);
  return event.time;
}

describe("prepareStandingExercise", () => {
  test("counts each squat's lowering, bottom, rise and top in order", () => {
    const prepared: IAutoMovieMotionHumanPrepared = squat({ count: 3 });
    assert.equal(prepared.family, "exercise");
    let previous: number = -Infinity;
    for (const n of [1, 2, 3])
      for (const cue of ["eccentricStart", "bottom", "concentricStart", "top"]) {
        const time: number = at(prepared, `${cue}${n}`);
        assert.ok(time >= previous, `${cue}${n} at ${time} after ${previous}`);
        previous = time;
      }
    assert.ok(!prepared.events.some((e) => e.name === "bottom4"));
  });

  test("lowers the thighs to the declared depth and keeps the feet where they stand", () => {
    const context = motionActionContext<IAutoMovieMotionHumanExercise.IParams>(
      body,
      { kind: "squat", depth: "parallel", count: 2 },
      { seed: "unit" },
    );
    const prepared: IAutoMovieMotionHumanPrepared = prepareStandingExercise(context);
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, prepared);
    const resolve = prepareResolveHumanPosture(body);
    const bones = preparePoseBones(body);
    const boneAt = (t: number) =>
      bones(resolve(read(t, [], undefined, context.entry.posture)).pose);
    const start = boneAt(0);
    for (let t: number = 0; t <= prepared.end; t += 1 / 30)
      for (const side of ["left", "right"] as const) {
        const foot: number = AutoMovieEngineBoneIndex[`${side}Foot`];
        const slip: number = AutoMovieEngineVector3.distance(
          boneAt(t)[foot]!.worldPosition,
          start[foot]!.worldPosition,
        );
        assert.ok(slip <= 0.001, `${side} foot slips ${(slip * 1000).toFixed(1)} mm at ${t.toFixed(2)} s`);
      }
    // The parallel depth sets the thighs level at each bottom.
    for (const n of [1, 2]) {
      const placed = boneAt(at(prepared, `bottom${n}`));
      for (const side of ["left", "right"] as const) {
        const hip = placed[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!.worldPosition;
        const knee = placed[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition;
        const angle: number =
          (Math.atan2(knee.y - hip.y, Math.hypot(knee.x - hip.x, knee.z - hip.z)) * 180) / Math.PI;
        assert.ok(Math.abs(angle) <= 1, `bottom${n} ${side} thigh ${angle.toFixed(1)} degrees off level`);
      }
    }
  });

  test("keeps both feet planted from start to end", () => {
    const prepared: IAutoMovieMotionHumanPrepared = squat({});
    const feet = prepared.contacts.filter((c) => c.part.endsWith("Foot"));
    assert.deepEqual(feet.map((c) => c.part).sort(), ["leftFoot", "rightFoot"]);
    for (const contact of feet) {
      assert.equal(contact.start, 0);
      assert.equal(contact.end, 1);
    }
  });

  test("times the 2-0-1 tempo around each repetition's own trial", () => {
    // The default eccentric 2 s and concentric 1 s, within two 10 % spreads.
    const prepared: IAutoMovieMotionHumanPrepared = squat({ count: 2 });
    for (const n of [1, 2]) {
      const down: number = at(prepared, `bottom${n}`) - at(prepared, `eccentricStart${n}`);
      const up: number = at(prepared, `top${n}`) - at(prepared, `concentricStart${n}`);
      assert.ok(down > 1.6 && down < 2.4, `lowering ${down} s`);
      assert.ok(up > 0.8 && up < 1.2, `rising ${up} s`);
    }
    assert.notEqual(
      at(squat({}, "s1"), "bottom1"),
      at(squat({}, "s2"), "bottom1"),
    );
    assert.equal(at(squat({}, "s1"), "bottom1"), at(squat({}, "s1"), "bottom1"));
  });

  test("refuses a count that is not a positive whole number, and a negative tempo span", () => {
    for (const [params, axis] of [
      [{ kind: "lunge", count: 1.5 }, "count"],
      [{ kind: "highKnees", count: 0 }, "count"],
      [
        {
          kind: "squat",
          tempo: { eccentricDuration: -1, bottomPauseDuration: 0, concentricDuration: 1 },
        },
        "tempo.eccentricDuration",
      ],
    ] as const)
      assert.throws(
        () =>
          prepareStandingExercise(
            motionActionContext<IAutoMovieMotionHumanExercise.IParams>(body, params),
          ),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === axis,
      );
  });
});

/**
 * Pin the lunge's, high knees' and the jumping jack's plans through the public
 * exercise template.
 *
 * Scenarios:
 *
 * 1. Each kind publishes its repetition's cues in order, the lunge with its
 *    `plant`, `lower`, `push` and `recover` and the jumping jack with its
 *    flights' `apexOut` and `apexIn`.
 * 2. The lunge's lead foot leaves and lands twice a repetition while the
 *    trailing foot bears throughout; high knees lift alternate feet, the
 *    first on `side`; the jumping jack's feet both leave twice a repetition.
 *    A foot that leaves its place as the act opens has no support there.
 * 3. Each kind keeps its own pace when no tempo is given.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names each kind's cues, the feet's support windows and the default paces.
 * @evidence contracts/development/testing.md#behavioral-verification Calls AutoMovieMotionHumanWorkout.exercise from a standing entry and reads only the published cues and contact windows.
 * @evidence contracts/development/testing.md#independent-expectations The window counts follow from the feet each kind lifts per repetition, and the paces from the kinds' documented spans within two 10 % spreads of the performer's timing.
 */
describe("AutoMovieMotionHumanWorkout.exercise kinds", () => {
  function plan(
    params: IAutoMovieMotionHumanExercise.IParams,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanWorkout.exercise(
      motionActionContext<IAutoMovieMotionHumanExercise.IParams>(body, params, { seed: "unit" }),
    );
  }
  function windows(prepared: IAutoMovieMotionHumanPrepared, part: string): number {
    return prepared.contacts.filter((contact) => contact.part === part).length;
  }

  test("publishes each kind's repetition cues in order", () => {
    const orders: readonly [IAutoMovieMotionHumanExercise.Kind, readonly string[]][] = [
      ["lunge", ["eccentricStart", "plant", "lower", "bottom", "concentricStart", "push", "recover", "top"]],
      ["highKnees", ["eccentricStart", "bottom", "concentricStart", "top"]],
      ["jumpingJack", ["eccentricStart", "apexOut", "bottom", "concentricStart", "apexIn", "top"]],
    ];
    for (const [kind, cues] of orders) {
      const prepared: IAutoMovieMotionHumanPrepared = plan({ kind, count: 2 });
      let previous: number = -Infinity;
      for (const n of [1, 2])
        for (const cue of cues) {
          const time: number = at(prepared, `${cue}${n}`);
          assert.ok(time >= previous, `${kind} ${cue}${n} at ${time} after ${previous}`);
          previous = time;
        }
    }
  });

  test("lifts each kind's feet in its own pattern", () => {
    // The lunge's lead foot leaves as the act opens, bears on its footprint
    // during each outing and on its entry place over each top pause; the
    // trailing foot bears throughout.
    const lunge: IAutoMovieMotionHumanPrepared = plan({ kind: "lunge", count: 2, side: "left" });
    assert.equal(windows(lunge, "rightFoot"), 1);
    assert.equal(windows(lunge, "leftFoot"), 4);
    // High knees lift the right knee as the act opens and on repetition 3,
    // the left on 2 and 4: the right foot bears between its lifts and after
    // them, the left before, between and after its lifts, through the settle
    // on both feet that ends the act.
    const knees: IAutoMovieMotionHumanPrepared = plan({ kind: "highKnees", count: 4 });
    assert.equal(windows(knees, "rightFoot"), 2);
    assert.equal(windows(knees, "leftFoot"), 3);
    for (const foot of ["leftFoot", "rightFoot"])
      assert.ok(knees.contacts.some((c) => c.part === foot && Math.abs(c.end - 1) < 1e-9), `${foot} bears at the end`);
    assert.ok(
      knees.contacts.some((c) => c.part === "leftFoot" && c.start === 0) &&
        !knees.contacts.some((c) => c.part === "rightFoot" && c.start === 0),
      "the right knee rises first while the left foot bears",
    );
    // A jumping jack's feet leave together as the act opens, then stand
    // apart and together in turn.
    const jacks: IAutoMovieMotionHumanPrepared = plan({ kind: "jumpingJack", count: 2 });
    for (const foot of ["leftFoot", "rightFoot"])
      assert.equal(windows(jacks, foot), 4, foot);
  });

  test("keeps each kind's own pace when no tempo is given", () => {
    const paces: readonly [IAutoMovieMotionHumanExercise.Kind, number][] = [
      ["highKnees", 0.35],
      ["jumpingJack", 0.18],
    ];
    for (const [kind, seconds] of paces) {
      const prepared: IAutoMovieMotionHumanPrepared = plan({ kind, count: 1 });
      const span: number = at(prepared, "bottom1") - at(prepared, "eccentricStart1");
      assert.ok(Math.abs(span - seconds) <= 0.2 * seconds + 1e-9, `${kind} rises in ${span} s`);
    }
  });
});
