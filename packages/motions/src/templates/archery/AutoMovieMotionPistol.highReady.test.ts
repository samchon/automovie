import { describe, test } from "vitest";

import { START, onBoth } from "../../internal/test/staging/armedPistol";
import { assertMirrored } from "../../internal/test/staging/assertMirrored";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionPistol } from "./AutoMovieMotionPistol";

useStageCompiler();

describe("A pistol in both hands of a person", (): void => {
  test("is carried in highReady by either hand, one the mirror image of the other", (): void => {
    const how = AutoMovieMotionPistol.READY_CARRIAGES.highReady;
    assertMirrored(onBoth((side) => AutoMovieMotionPistol.carry({ ...START, id: "raises", side, how })), [["raises/shown", "gun", () => "sight"]]);
  });
});
