import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";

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

  test("refuses a kind its law does not plan, and a negative tempo span", () => {
    for (const [params, axis] of [
      [{ kind: "lunge" }, "kind"],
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
