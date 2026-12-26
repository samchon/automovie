import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertMirrored } from "../../../internal/test/staging/assertMirrored";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { standsOn } from "../../../internal/whole-body/standsOn";
import { underFeet } from "../../../internal/whole-body/underFeet";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionFight } from "./AutoMovieMotionFight";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

/** How often the compiler has done each kind of work, by the entry that it was done for. */
const work: Map<string, Map<string, number>> = new Map();

useStageCompiler({
  observe: ({ type, name, entry }) => {
    const entries: Map<string, number> = work.get(`${type} ${name}`) ?? new Map();
    work.set(`${type} ${name}`, entries.set(entry, (entries.get(entry) ?? 0) + 1));
  },
});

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
    const floor = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
    const ground = onPart("ground", "top");
    const stood = { ...STAGE_START, offset: 0.1 };
    const { footing } = standsOn({ body: "a", stood: STAGE_START });
    const [firstFoot, ...otherFeet] = SIDES.flatMap((side) => FOOT_PARTS.map((part): IAutoMovieMotionJoin => {
      const { from: _f, to: _t, sets: _s, ...join } = footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null });
      return join;
    }));
    const played = playActs({
      seconds: 2, bodies: [floor, body], declarations: [declaration],
      statements: [
        AutoMovieMotionContact.bear({ id: "waits", from: STAGE_START, lasts: 0.1, balanced: ["a"], pose: UNSTATED, ends: [firstFoot!, ...otherFeet] }),
        AutoMovieMotionFight.guard({ id: "guards", from: stood, body: "a", lead: "left", ground, stood, stance: STANCE }),
      ],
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
    const bag = placeBox({ id: "bag", half: { x: 0.12, y: 0.3, z: 0.12 }, mass: null, at: { x: 0, y: jawY, z: 0.84 } });
    work.clear();
    const { played, errors } = drawActs({
      seconds: 3, bodies: [body, bag], declarations: [declaration],
      statements: [AutoMovieMotionFight.strike({
        ...START, id: "jabs", lead: "left", blow: AutoMovieMotionFight.BLOWS.jab, timing: TIMING,
        against: { body: "bag", on: shifted(onPart("bag", "middle"), { z: -0.12 }) },
        speed: { value: 2.5, tolerance: 0.4 },
      })],
    });
    // A failure tells what the play has cost, beside what is wrong with it.
    assert.deepEqual(errors, [], JSON.stringify({
      errors: errors.map(({ reason }) => reason),
      work: [...work].map(([name, entries]) => ({ name, times: [...entries.values()].reduce((sum, times) => sum + times, 0), distinct: entries.size })),
      masses: [...work.get("execute stagingCompilation.mass") ?? []],
      rounds: played.report.rounds,
    }));
    const contact: number = played.second("jabs/contact");
    assert.ok(played.second("jabs/guard") < played.second("jabs/turn") && played.second("jabs/turn") < contact, "guard -> turn -> contact order");
    assertNear(distanceOf(played.frame("a", "leftKnuckles", contact).position, { x: 0, y: jawY, z: 0.72 }), 0, "jab meets bag face", 0.02);
  });
});
