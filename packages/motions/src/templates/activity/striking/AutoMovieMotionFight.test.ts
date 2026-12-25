import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertMirrored } from "../../../internal/test/staging/assertMirrored";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { underFeet } from "../../../internal/whole-body/underFeet";
import { AutoMovieMotionFight } from "./AutoMovieMotionFight";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

/** An act of one person with the one foot ahead and with the other. */
function onBoth(act: (lead: AutoMovieBodySide) => IAutoMovieStagingGroup) {
  const { body, declaration } = placePerson({ id: "a", person: "m-large", at: ORIGIN });
  const plays = (lead: AutoMovieBodySide) => playActs({ bodies: [body], declarations: [declaration], statements: [act(lead)] });
  return { left: plays("left"), right: plays("right") };
}

const STANCE: AutoMovieMotionFight.IStance = {
  still: 0.3, loads: 0.3, passes: 0.12, guard: 0.18, length: 0.342, passLift: 0.053, hipsDrop: 0.064, handArrives: 0.4,
  fist: { arrives: 0.35, out: 0.05, ahead: 0.28 },
};
const TIMING: AutoMovieMotionFight.ITiming = {
  winds: 0.35, finish: 0.3, settles: 0.5, elbowSpread: 3, push: 0.107, sinks: 0.075,
  hopTimes: { hops: 0.12, swapped: 0.14 }, kickTimes: { bears: 0.3, draws: 0.28, lands: 0.3, stands: 0.3, drawLift: 0.321 },
};
const START = { from: STAGE_START, body: "a", ground: underFeet("a", STAGE_START), stance: STANCE } as const;

describe("Blows by their names", (): void => {
  test("a stance needs the foot ahead alone, and both are mirror images", (): void => {
    assertMirrored(onBoth((lead) => AutoMovieMotionFight.guard({ ...START, id: "guards", lead })), [
      ["guards/arrival", "a", (lead) => `${lead}Heel`], ["guards/arrival", "a", (lead) => `${otherOf(lead)}ToePads`],
    ]);
  });

  test("a blow at nobody needs its name and the foot ahead alone, and both are mirror images", (): void => {
    assertMirrored(onBoth((lead) => AutoMovieMotionFight.strike({ ...START, id: "strikes", blow: AutoMovieMotionFight.BLOWS.teep, timing: TIMING, lead, against: null, speed: null })), [
      ["strikes/guard", "a", (lead) => `${lead}Heel`], ["strikes/turn", "a", (lead) => `${otherOf(lead)}ToePads`], ["strikes/contact", "a", (lead) => `${otherOf(lead)}ToePads`],
    ]);
  });

  test("guard observes moments, fist placement, ground, and stood", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "m-average", at: ORIGIN });
    const ground = worldAt(ORIGIN);
    const stood = { ...STAGE_START, offset: 0.1 };
    const played = playActs({
      seconds: 2, bodies: [body], declarations: [declaration],
      statements: [AutoMovieMotionFight.guard({ id: "guards", from: { ...STAGE_START, offset: 0.1 }, body: "a", lead: "left", ground, stood, stance: STANCE })],
    });
    const expectedArrival: number = 0.1 + STANCE.still + STANCE.loads + STANCE.passes + STANCE.guard;
    assertNear(played.second("guards/arrival"), expectedArrival, "guard arrival moment");
    assertNear(played.second("guards/end"), expectedArrival, "guard end equals arrival");
    const headY: number = played.frame("a", "head", expectedArrival).position.y;
    for (const side of ["left", "right"] as const) {
      const palm = played.frame("a", `${side}Palm`, expectedArrival).position;
      assert.ok(palm.y > headY - 0.35 && palm.z > 0.05, `${side} fist raised before jaw`);
    }
  });

  test("strike observes jab against a target with stated speed and contact", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "m-average", at: ORIGIN });
    const rest = playActs({ seconds: 0.1, gravity: 0, bodies: [body], declarations: [declaration], statements: [] });
    const jawY: number = rest.frame("a", "head", 0).position.y - 0.1;
    const bag = placeBox({ id: "bag", half: { x: 0.12, y: 0.3, z: 0.12 }, mass: null, at: { x: 0, y: jawY, z: 0.72 } });
    const played = playActs({
      seconds: 3, bodies: [body, bag], declarations: [declaration],
      statements: [AutoMovieMotionFight.strike({
        ...START, id: "jabs", lead: "left", blow: AutoMovieMotionFight.BLOWS.jab, timing: TIMING,
        against: { body: "bag", on: onPart("bag", "middle") },
        speed: { value: 2.5, tolerance: 0.4 },
      })],
    });
    const contact: number = played.second("jabs/contact");
    assert.ok(played.second("jabs/guard") < played.second("jabs/turn") && played.second("jabs/turn") < contact, "guard -> turn -> contact order");
    assertNear(distanceOf(played.frame("a", "leftKnuckles", contact).position, played.frame("bag", "middle", contact).position), 0, "jab meets bag target", 0.02);
  });
});
