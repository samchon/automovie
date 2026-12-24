import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { actingEvent } from "../../../../executable/cases/feature/actingCase";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { lasts } from "../../../../internal/test/motions/lasts";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanTrunk } from "../pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanDefaults as Defaults } from "./AutoMovieMotionHumanDefaults";

const session = motionSession.file();

/** A turn of the trunk over a phase whose length is a default, replaced or not. */
function played(
  name: string,
  body: string,
  key: IAutoMovieMotionHumanDefault.INumericValue["key"],
  overrides: IAutoMovieMotionHumanDefault.IOverrides["overrides"],
  seconds: number,
): string[] {
  return playHumanOperand({
    name: `defaults-${name}-${body}`,
    performers: [{ subject: "a", body }],
    phases: {
      phases: [
        { name: "change", length: Defaults.number({ key }), fixed: true },
        { name: "rest", length: 0.4, fixed: true },
      ],
    },
    declare: () => [
      Defaults.override({ overrides }),
      AutoMovieMotionHumanTrunk.turn<string>({ by: { type: "yaw", degrees: 10 }, start: "start", end: "end" }),
    ],
    promises: [lasts(actingEvent("start"), actingEvent("rest"), seconds)],
  }, session);
}

test("a phase lasts the value that replaces its default for this act, on any body", () => {
  for (const body of ["m-average", "f-small"])
    for (const [name, key, value] of [["smooth", "cut.smooth", 1.25], ["quick", "cut.quick", 0.3]] as const)
      assert.deepEqual(played(name, body, key, [{ key, value, citation: "measured change of stage" }], value), [], `${name} ${body}`);
});

test("one key replaced twice is refused", () => {
  assert.notDeepEqual(played("twice", "m-average", "cut.smooth", [
    { key: "cut.smooth", value: 1.25, citation: "measured change of stage" },
    { key: "cut.smooth", value: 0.8, citation: "measured change of pace" },
  ], 1.25), []);
});
