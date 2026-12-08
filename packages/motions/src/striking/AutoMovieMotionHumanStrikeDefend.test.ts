import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStrike,
} from "../index";
import { strikingScenarios } from "../executable/cases/strikingScenarios";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";

describe("AutoMovieMotionHumanStrike.defend", () => {
  /**
   * A cover answers a jab at the face.
   *
   * Scenarios:
   *
   * 1. The defender reads the jab after its launch and publishes `read`,
   *    `set`, `release` and `recovered` in order, with `contact` at the jab's
   *    planned impact.
   * 2. Between `read` and `set` both gloves come nearer the face, which a jab
   *    at the face (a central region) is covered with.
   * 3. A defence against a strike at a point, not at the defender, refuses
   *    `participant` on `against`.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the event order, the contact, the gloves and the refusal axis.
   * @evidence contracts/development/testing.md#behavioral-verification The public jab and cover play in a two-person performance and the defender's displayed bones are read by film second.
   * @evidence contracts/development/testing.md#independent-expectations The contact is the attacker's own impact event, and the face is the defender's own head bone.
   */
  test("covers a jab at the face on the jab's clock and refuses a strike at no one", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const scenario: strikingScenarios.IScenario =
      strikingScenarios(body, body)["striking-observed-cover"]!();
    const play = (a: AutoMovieMotionHumanChain, b: AutoMovieMotionHumanChain) =>
      new AutoMovieMotionHumanPerformance({
        seed: "defend",
        performers: [
          { subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } },
          { subject: "b", body, at: { x: 0, y: 0, z: scenario.gap }, yaw: 180, proficiency: { type: "level", level: "trained" } },
        ],
        composition: a.with(b).node,
      });
    const take = play(scenario.a, scenario.b!);
    const jab: IAutoMovieMotionHumanSegment = take.segments("a").find((s) => s.name === "punch")!;
    const defence: IAutoMovieMotionHumanSegment = take.segments("b").find((s) => s.name === "defend")!;
    const film = (segment: IAutoMovieMotionHumanSegment, name: string): number =>
      segment.offset + segment.motion.events.find((e) => e.name === name)!.time;

    // 1. The clock.
    const read: number = film(defence, "read");
    const set: number = film(defence, "set");
    assert.equal(defence.motion.decisive, "set");
    assert.ok(read > film(jab, "launch"), `read at ${read} s after the launch at ${film(jab, "launch")} s`);
    assert.ok(
      read < set && set <= film(defence, "release") && film(defence, "release") < film(defence, "recovered"),
      `read ${read}, set ${set}, release ${film(defence, "release")}, recovered ${film(defence, "recovered")}`,
    );
    assert.ok(
      Math.abs(film(defence, "contact") - film(jab, "impact")) < 1e-9,
      `contact at ${film(defence, "contact")} s against the jab's impact at ${film(jab, "impact")} s`,
    );

    // 2. The gloves rise to the face.
    const bones: (t: number) => IAutoMovieResolvedBones = take.bones("b");
    const gap = (t: number, hand: "leftHand" | "rightHand"): number => {
      const at: IAutoMovieResolvedBones = bones(t);
      return AutoMovieEngineVector3.distance(
        at[AutoMovieEngineBoneIndex[hand]]!.worldPosition,
        at[AutoMovieEngineBoneIndex.head]!.worldPosition,
      );
    };
    for (const hand of ["leftHand", "rightHand"] as const)
      assert.ok(gap(set, hand) < gap(read, hand), `${hand}: ${gap(read, hand)} m from the head at read, ${gap(set, hand)} m at set`);

    // 3. A strike at no one.
    const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      play(
        AutoMovieMotionHumanChain.subject("a").play({
          name: "punch",
          template: AutoMovieMotionHumanStrike.punch,
          params: { technique: "straight", at: { kind: "point", at: { x: 0, y: 1.6, z: 0.6 }, frame: "world" } },
          anchor: "jab",
        }),
        AutoMovieMotionHumanChain.subject("b").play({
          name: "defend",
          template: AutoMovieMotionHumanStrike.defend,
          params: { kind: "cover", against: "jab" },
        }),
      ).end,
    );
    assert.deepStrictEqual([refused?.kind, refused?.axis], ["participant", "against"]);
  });
});
