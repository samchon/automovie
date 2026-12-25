import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertMirrored } from "../../../internal/test/staging/assertMirrored";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AutoMovieMotionFight } from "./AutoMovieMotionFight";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

/** An act of one person with the one foot ahead and with the other. */
function onBoth(act: (lead: AutoMovieBodySide) => IAutoMovieStagingGroup) {
  const { body, declaration } = placePerson({ id: "a", person: "m-large", at: ORIGIN });
  const plays = (lead: AutoMovieBodySide) => playActs({ bodies: [body], declarations: [declaration], statements: [act(lead)] });
  return { left: plays("left"), right: plays("right") };
}

const START = { from: STAGE_START, body: "a" } as const;

describe("Blows by their names", (): void => {
  test("a stance needs the foot ahead alone, and both are mirror images", (): void => {
    assertMirrored(onBoth((lead) => AutoMovieMotionFight.guard({ ...START, id: "guards", lead })), [
      ["guards/arrival", "a", (lead) => `${lead}Heel`], ["guards/arrival", "a", (lead) => `${otherOf(lead)}ToePads`],
    ]);
  });

  test("a blow at nobody needs its name and the foot ahead alone, and both are mirror images", (): void => {
    assertMirrored(onBoth((lead) => AutoMovieMotionFight.strike({ ...START, id: "strikes", kind: "teep", lead })), [
      ["strikes/guard", "a", (lead) => `${lead}Heel`], ["strikes/turn", "a", (lead) => `${otherOf(lead)}ToePads`], ["strikes/contact", "a", (lead) => `${otherOf(lead)}ToePads`],
    ]);
  });
});
