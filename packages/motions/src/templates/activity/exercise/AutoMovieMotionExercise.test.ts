import type { AutoMovieBodySide } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertMirrored } from "../../../internal/test/staging/assertMirrored";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AutoMovieMotionExercise } from "./AutoMovieMotionExercise";

describe("Exercises by their names", (): void => {
  test("a lunge needs a side alone, and both sides are mirror images", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const does = (side: AutoMovieBodySide) => playActs({
      bodies: [body], declarations: [declaration], statements: [AutoMovieMotionExercise.exercise({ id: "set", from: STAGE_START, body: "a", kind: "reverseLunge", side })],
    });
    // Where the foot that works stays, and where the other one has stepped back to.
    assertMirrored({ left: does("left"), right: does("right") }, [
      ["set/low1", "a", (side) => `${side}Heel`], ["set/low1", "a", (side) => `${otherOf(side)}ToePads`], ["set/low2", "a", (side) => `${otherOf(side)}ToePads`],
    ]);
  });
});
