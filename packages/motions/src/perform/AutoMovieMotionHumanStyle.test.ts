import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanStyle,
  IAutoMovieProficiency,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanStyle,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";

describe("perform style", () => {
  /**
   * A performer's persistent style and family skill act through the families that
   * honour them and nowhere else.
   *
   * Scenarios:
   *
   * 1. The report names the applied, explicit and unsupported preferences.
   * 2. Two equal-skill actors on the same rig walk the same route with different
   *    arm-swing styles: the wrist's fore-aft travel differs, the duration and
   *    the end root do not. An explicit `armSwing` supersedes the style.
   * 3. The same two actors' waves differ in wrist travel with the same duration.
   * 4. An unset style and a gesture-only style leave the walk unchanged. Under
   *    another take seed the two arm-swing styles keep their difference.
   * 5. A `stand` skill override changes only the stand, so a performer whose
   *    override names another family stands exactly as without it.
   */
  test("A performer's persistent style and family skill act through the families that honour them and nowhere else", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const trained: IAutoMovieProficiency = { type: "level", level: "trained" };
    const loose: IAutoMovieMotionHumanStyle = {
      armSwing: 1.7,
      effort: { flow: -1, weight: 0.5 },
    };
    const bound: IAutoMovieMotionHumanStyle = {
      armSwing: 0.3,
      effort: { flow: 1 },
    };

    // 1. The report.
    assert.deepStrictEqual(AutoMovieMotionHumanStyle.reaches("walk", { armSwing: 0 }, loose), [
        { type: "inactive", preference: "armSwing", reason: "explicit" },
        { type: "inactive", preference: "effort", reason: "unsupported" },
      ], "an explicit gait swing and a gesture effort on a walk do not apply");
    assert.deepStrictEqual(AutoMovieMotionHumanStyle.reaches(
        "gesture",
        { kind: "wave", effort: { time: 0.5 } },
        { effort: { flow: 1 } },
      ), [{ type: "applied", preference: "effort" }], "a gesture setting only time still takes the style's flow");

    function performer(
      style: IAutoMovieMotionHumanStyle | undefined,
      skills?: IAutoMovieMotionHumanPerformer["skills"],
    ): IAutoMovieMotionHumanPerformer {
      return {
        subject: "actor",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: trained,
        ...(style === undefined ? {} : { style }),
        ...(skills === undefined ? {} : { skills }),
      };
    }
    function play(
      actor: IAutoMovieMotionHumanPerformer,
      chain: ReturnType<typeof AutoMovieMotionHumanChain.subject>,
      seed: string = "style",
    ): AutoMovieMotionHumanPerformance {
      return new AutoMovieMotionHumanPerformance({
        seed,
        performers: [actor],
        composition: chain.node,
      });
    }
    // The wrist's travel along an axis over the whole take.
    function travel(
      take: AutoMovieMotionHumanPerformance,
      axis: "x" | "z",
    ): number {
      const bones = take.bones("actor");
      const pose = take.pose("actor");
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let k: number = 0; k <= 60; ++k) {
        const at: number = (take.end * k) / 60;
        const wrist: IAutoMovieVector3 =
          bones(at)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
        const local: number = wrist[axis] - pose(at).root!.translation[axis];
        low = Math.min(low, local);
        high = Math.max(high, local);
      }
      return high - low;
    }
    function same(
      a: AutoMovieMotionHumanPerformance,
      b: AutoMovieMotionHumanPerformance,
    ): boolean {
      const first = a.bones("actor");
      const second = b.bones("actor");
      return (
        nclose(a.end, b.end, 1e-12) &&
        [0.25, 0.5, 0.75, 1].every((share) => {
          const left = first(a.end * share);
          const right = second(b.end * share);
          return (
            left.length === right.length &&
            left.every((bone, index) => {
              const other = right[index];
              return bone === undefined || other === undefined
                ? bone === other
                : vclose(bone.worldPosition, other.worldPosition, 1e-12);
            })
          );
        })
      );
    }

    // 2. Walk.
    const walk = AutoMovieMotionHumanChain.subject("actor").play({
      name: "walk",
      template: AutoMovieMotionHumanGait.walk,
      params: {
        to: { x: 0, y: 0, z: 3 },
      },
    });
    const swinging: AutoMovieMotionHumanPerformance = play(
      performer(loose),
      walk,
    );
    const held: AutoMovieMotionHumanPerformance = play(performer(bound), walk);
    function end(take: AutoMovieMotionHumanPerformance): IAutoMovieVector3 {
      return take.pose("actor")(take.end).root!.translation;
    }
    assert.ok(travel(swinging, "z") > travel(held, "z") + 0.05 &&
        nclose(swinging.end, held.end, 1e-12) &&
        vclose(end(swinging), end(held), 1e-6), "the arm-swing style changes the swing only");
    const explicit = AutoMovieMotionHumanChain.subject("actor").play({
      name: "walk",
      template: AutoMovieMotionHumanGait.walk,
      params: {
        to: { x: 0, y: 0, z: 3 },
        armSwing: 1,
      },
    });
    assert.ok(same(
        play(performer(loose), explicit),
        play(performer(undefined), explicit),
      ), "an explicit armSwing supersedes the style");

    // 3. Wave.
    const wave = AutoMovieMotionHumanChain.subject("actor").play({
      name: "gesture",
      template: AutoMovieMotionHumanEveryday.gesture,
      params: {
        kind: "wave",
      },
    });
    const free: AutoMovieMotionHumanPerformance = play(performer(loose), wave);
    const tight: AutoMovieMotionHumanPerformance = play(performer(bound), wave);
    assert.ok(travel(free, "x") > travel(tight, "x") + 0.005 &&
        nclose(free.end, tight.end, 1e-12), "the effort style changes the wave's travel at the same duration");

    // 4. Inactive and absent styles.
    const plain: AutoMovieMotionHumanPerformance = play(
      performer(undefined),
      walk,
    );
    assert.ok(same(plain, play(performer({}), walk)) &&
        same(plain, play(performer({ effort: { flow: 1 } }), walk)), "an unset style and a gesture-only style leave the walk unchanged");
    assert.ok(travel(play(performer(loose), walk, "other"), "z") >
        travel(play(performer(bound), walk, "other"), "z") + 0.05, "the same style under another seed keeps its preference");

    // 5. Family skill.
    const standing = AutoMovieMotionHumanChain.subject("actor").play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: {
        hold: 2,
      },
    });
    const novice: IAutoMovieProficiency = { type: "level", level: "novice" };
    const elite: IAutoMovieProficiency = { type: "level", level: "elite" };
    function stood(
      proficiency: IAutoMovieProficiency,
      skills?: IAutoMovieMotionHumanPerformer["skills"],
    ): AutoMovieMotionHumanPerformance {
      return play({ ...performer(undefined, skills), proficiency }, standing);
    }
    assert.ok(same(stood(novice, { stand: elite }), stood(elite)) &&
        same(stood(novice, { walk: elite }), stood(novice)) &&
        !same(stood(novice), stood(elite)), "a stand override acts on the stand, another family's override does not");
  });
});
