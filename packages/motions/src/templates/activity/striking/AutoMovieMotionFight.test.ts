import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertMirrored } from "../../../internal/test/staging/assertMirrored";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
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
});
