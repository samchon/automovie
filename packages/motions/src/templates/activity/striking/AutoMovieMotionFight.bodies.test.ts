import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertMirrored } from "../../../internal/test/staging/assertMirrored";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { initialFrames } from "../../../internal/test/staging/initialFrames";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { traceActFailure } from "../../../internal/test/staging/traceActFailure";
import { traceBearings } from "../../../internal/test/staging/traceBearings";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { standsOn } from "../../../internal/whole-body/standsOn";
import { underFeet } from "../../../internal/whole-body/underFeet";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionFight } from "./AutoMovieMotionFight";

useStageCompiler();

const traceGuard = (played: Parameters<typeof traceBearings>[0]) =>
  traceBearings(played, "a", ["leftHeel", "leftToePads", "rightHeel", "rightToePads", "head"]);

/** An act of one person with the one foot ahead and with the other. */
function onBoth(act: (lead: AutoMovieBodySide) => IAutoMovieStagingGroup) {
  const body = placeAthlete("a", "m-large", "guard");
  const plays = (lead: AutoMovieBodySide) => playActs({ bodies: [body], statements: [act(lead)] }, traceGuard);
  return { left: plays("left"), right: plays("right") };
}

const STANCE: AutoMovieMotionFight.IStance = {
  still: 0.3, loads: 0.3, passes: 0.12, guard: 0.18, length: 0.342, passLift: 0.053, hipsDrop: 0.064, handArrives: 0.4,
  fist: { arrives: 0.35, out: 0.05, ahead: 0.28 },
};
const TIMING: AutoMovieMotionFight.ITiming = {
  winds: 0.35, finish: 0.3, settles: 0.5, elbowSpread: 3, lowers: 0.075,
  hopTimes: { hops: 0.12, swapped: 0.14 }, kickTimes: { bears: 0.3, draws: 0.28, lands: 0.3, stands: 0.3, drawLift: 0.321 },
};
const START = { from: STAGE_START, body: "a", ground: underFeet("a", STAGE_START), stance: STANCE } as const;

/** Read the actual bearing sites, including a sole replacing two patches of the same foot. */
function supportAt(played: ReturnType<typeof playActs>, beat: string, before: string[], after: string[]): void {
  const second = played.second(beat);
  for (const [side, expected] of [["left", before], ["right", after]] as const) {
    const feet = Array.from(played.reader.read({ second, side }).relations, (index) => {
      const { b } = played.motion.relations[index]!;
      assert.equal(b.type, "fixed");
      const body = played.motion.bodies[b.body]!;
      assert.equal(body.id, "a");
      return body.rig.rig.sites?.[b.site]?.id;
    });
    assert.deepEqual(feet.sort(), [...expected].sort(), beat + " from the " + side);
  }
}

/** The palm is offset from its own jaw in the moving head's axes. */
function guarded(played: ReturnType<typeof playActs>, hand: AutoMovieBodySide, second: number, arm: number): void {
  for (const side of ["left", "right"] as const) {
    const pose = played.pose("a", second, side);
    const offset = AutoMovieGeometryQuaternion.rotateVector(pose("head").rotation, {
      x: (hand === "left" ? 1 : -1) * arm * STANCE.fist.out, y: 0, z: arm * STANCE.fist.ahead,
    });
    const expected = AutoMovieGeometryVector3.add(pose(hand + "Jaw").position, offset);
    assertNear(distanceOf(pose(hand + "Palm").position, expected), 0, hand + " guard at " + second + " from the " + side);
  }
}

describe("Blows of a person", (): void => {
  test("a stance needs the foot ahead alone, and both are mirror images", (): void => {
    const guards = onBoth((lead) => AutoMovieMotionFight.guard({ ...START, id: "guards", lead }));
    for (const played of [guards.left, guards.right]) {
      assertNear(played.second("guards/arrival"), 0.9, "the four approach beats", 0.001);
      assertNear(played.second("guards/end"), played.second("guards/arrival"), "guard stays", 0.001);
      assertJoined(played, "a", [null, "leftPalm", "rightPalm", "leftHeel", "rightHeel"], ["guards/arrival"]);
    }
    assertMirrored(guards, [
      ["guards/arrival", "a", (lead) => `${lead}Heel`], ["guards/arrival", "a", (lead) => `${otherOf(lead)}ToePads`],
    ]);
  });

  test("a blow at nobody needs its name and the foot ahead alone, and both are mirror images", (): void => {
    const kicks = onBoth((lead) => AutoMovieMotionFight.strike({ ...START, id: "strikes", blow: AutoMovieMotionFight.BLOWS.teep, timing: TIMING, lead, against: null, speed: null }));
    for (const lead of SIDES) {
      const played = kicks[lead], rear = otherOf(lead);
      const guard = [lead + "Sole", rear + "ToePads"], pivot = [lead + "ToePads"];
      const landed = [lead + "ToePads", rear + "Sole"];
      assertActJoins(played, "a", [null, "chest", "leftSole", "rightSole", "leftPalm", "rightPalm"],
        ["strikes/guard", "strikes/goes/bears", "strikes/turn", "strikes/contact", "strikes/goes/draws", "strikes/goes/lands"]);
      supportAt(played, "strikes/guard", [rear + "Heel", rear + "ToePads"], guard);
      supportAt(played, "strikes/goes/bears", guard, pivot);
      for (const beat of ["turn", "contact", "goes/draws"]) {
        supportAt(played, "strikes/" + beat, pivot, pivot);
        for (const hand of SIDES) guarded(played, hand, played.second("strikes/" + beat), 0.63 * 1911.2 / 1695);
      }
      supportAt(played, "strikes/goes/lands", pivot, landed);
      assert.equal(played.second("strikes/blow/begin"), played.second("strikes/goes/bears"));
      assert.equal(played.second("strikes/end"), played.second("strikes/goes/stands"));
      assert.ok(played.second("strikes/contact") < played.second("strikes/end"));
    }
    assertMirrored(kicks, [
      ["strikes/guard", "a", (lead) => `${lead}Heel`], ["strikes/turn", "a", (lead) => `${otherOf(lead)}ToePads`], ["strikes/contact", "a", (lead) => `${otherOf(lead)}ToePads`],
    ]);
  });

  test("a guard that goes on from another stand raises both fists before the jaw", (): void => {
    const body = placeAthlete("a", "m-average", "guard");
    const floor = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
    const ground = onPart("ground", "top");
    const stood = { ...STAGE_START, offset: 0.1 };
    const { footing } = standsOn({ body: "a", stood: STAGE_START });
    const [firstFoot, ...otherFeet] = SIDES.flatMap((side) => FOOT_PARTS.map((part): IAutoMovieMotionJoin => {
      const { from: _f, to: _t, sets: _s, ...join } = footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null });
      return join;
    }));
    const played = playActs({
      seconds: 2, bodies: [floor, body],
      statements: [
        AutoMovieMotionContact.bear({ id: "waits", from: STAGE_START, lasts: 0.1, balanced: ["a"], pose: UNSTATED, ends: [firstFoot!, ...otherFeet] }),
        AutoMovieMotionFight.guard({ id: "guards", from: stood, body: "a", lead: "left", ground, stood, stance: STANCE }),
      ],
    }, traceGuard);
    // The stand of 0.1 s, and then the still, the load, the pass and the guard of the stance.
    const expectedArrival: number = 1;
    assertNear(played.second("guards/arrival"), expectedArrival, "guard arrival moment");
    assertNear(played.second("guards/end"), expectedArrival, "guard end equals arrival");
    assertActJoins(played, "a", [null, "leftHeel", "rightToePads", "leftPalm", "rightPalm"],
      ["guards/begin", "guards/way/goes/still", "guards/way/goes/loads", "guards/way/goes/passes", "guards/arrival"]);
    const feet = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];
    const rear = ["rightHeel", "rightToePads"];
    assert.equal(played.second("waits/end"), played.second("guards/begin"));
    supportAt(played, "guards/begin", feet, feet);
    supportAt(played, "guards/way/goes/loads", feet, rear);
    supportAt(played, "guards/way/goes/passes", rear, rear);
    supportAt(played, "guards/arrival", rear, ["leftSole", "rightToePads"]);
    const headY: number = played.frame("a", "head", expectedArrival).position.y;
    for (const side of SIDES) {
      guarded(played, side, expectedArrival, 0.63 * 1755.8 / 1695);
      const palm = played.frame("a", `${side}Palm`, expectedArrival).position;
      const jaw = played.frame("a", `${side}Jaw`, expectedArrival).position;
      assert.ok(palm.z > jaw.z, `${side} fist ahead of its jaw`);
      assert.ok(palm.y > headY - 0.35 && palm.z > 0.05, `${side} fist raised before jaw`);
    }
  });

  test("a jab meets the face of a bag behind its guard and its turn", (): void => {
    const body = placeAthlete("a", "m-average", "guard");
    const jawY: number = initialFrames(body)("head").position.y - 0.1;
    const bag = placeBox({ id: "bag", half: { x: 0.12, y: 0.3, z: 0.12 }, mass: null, at: { x: 0, y: jawY, z: 0.84 } });
    const { played, errors } = drawActs({
      seconds: 3, bodies: [body, bag],
      statements: [AutoMovieMotionFight.strike({
        ...START, id: "jabs", lead: "left", blow: AutoMovieMotionFight.BLOWS.jab, timing: TIMING,
        against: { body: "bag", on: shifted(onPart("bag", "middle"), { z: -0.12 }) },
        speed: { value: 2.5, tolerance: 0.4 },
      })],
    });
    if (errors.length > 0) {
      const impacts = played.motion.events.filter(({ kind }) => kind === "impact");
      const times = new Set(impacts.map(({ second }) => second));
      for (const { second, statement: { path } } of played.motion.instants)
        if (second !== null && path[0] === "jabs" && ["contact", "settles", "finish"].includes(path.at(-1)!)) times.add(second);
      const axes = played.motion.bodies[0]!.rig.coordinates;
      const legs = Array.from(times, (second) => (["left", "right"] as const).map((side) => {
        const a = played.reader.read({ second, side, rates: true }).bodies[0];
        if (a?.type !== "present") return { second, side, absent: true };
        return {
          second, side, root: a.velocities?.slice(0, 6),
          rates: axes.flatMap(({ of, axis }, i) => of.startsWith("left") && /Leg|Foot|Toes/.test(of)
            ? [{ of, axis, value: a.values[i], rate: a.rates?.[i] }] : []),
        };
      }));
      assert.fail(JSON.stringify({ errors, rounds: played.report.rounds, axes: traceActFailure(played), bearings: traceGuard(played), impacts, legs }));
    }
    const contact: number = played.second("jabs/contact");
    const beats = ["jabs/guard", "jabs/turn", "jabs/contact", "jabs/blow/finish", "jabs/goes/settles", "jabs/end"];
    assertActJoins(played, "a", [null, "chest", "leftKnuckles", "leftMiddleProximal", "leftPalm", "rightPalm", "leftHeel", "leftSole", "rightToePads"], beats);
    const stance = ["leftSole", "rightToePads"];
    supportAt(played, "jabs/guard", ["rightHeel", "rightToePads"], stance);
    for (const beat of beats.slice(1)) supportAt(played, beat, stance, stance);
    for (const [outer, inner] of [
      ["guard", "way/leftFist/way/raises0/arrival"], ["guard", "way/rightFist/way/raises0/arrival"],
      ["guard", "way/leftFist/way/raises0/end"], ["guard", "blow/begin"], ["turn", "goes/winds"], ["turn", "blow/hits/turn"],
      ["contact", "goes/drives"], ["contact", "blow/hits/contact"], ["blow/finish", "blow/hits/end"],
      ["blow/finish", "blow/way/returns0/begin"], ["end", "blow/way/returns0/arrival"],
    ] as const) assert.equal(played.second("jabs/" + outer), played.second("jabs/" + inner), inner);
    assertNear(played.second("jabs/blow/finish") - contact, 0.3, "finish after impact");
    assertNear(played.second("jabs/end") - contact, 0.65, "fist arrives after the feet settle");
    // The 300 mm upper arm, 260 mm forearm and 70 mm palm offset scale with stature.
    const arm = 0.63 * 1755.8 / 1695;
    for (const beat of beats) guarded(played, "right", played.second(beat), arm);
    for (const beat of ["jabs/guard", "jabs/end"]) guarded(played, "left", played.second(beat), arm);
    for (const side of ["left", "right"] as const)
      assertNear(distanceOf(played.frame("a", "leftMiddleProximal", contact, side).position, { x: 0, y: jawY, z: 0.72 }), 0, "striking joint from the " + side);
    const incoming = velocityAt(played, "a", "leftMiddleProximal", contact, "left");
    assertNear((incoming.z + 0.05 * incoming.y) / Math.sqrt(1 + 0.05 * 0.05), 2.5, "jab along the stated approach", 0.4);
    assert.ok(played.second("jabs/guard") < played.second("jabs/turn") && played.second("jabs/turn") < contact, "guard -> turn -> contact order");
    assertNear(distanceOf(played.frame("a", "leftKnuckles", contact).position, { x: 0, y: jawY, z: 0.72 }), 0, "jab meets bag face", 0.02);
  });
});
