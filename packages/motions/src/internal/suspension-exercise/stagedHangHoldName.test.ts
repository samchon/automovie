import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import { stagedHangHoldName } from "./stagedHangHoldName";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const SITE: IAutoMovieMotionHumanBase.IHoldTarget = { type: "site", entity: "bars", site: "low" };

function offset(y: number, axes?: "of" | "world"): IAutoMovieMotionHumanBase.IHoldTarget {
  return {
    type: "offset",
    of: { type: "site", entity: "bars", site: "low" },
    transform: { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    ...(axes === undefined ? {} : { axes }),
  };
}

test("names a hold on the site itself by the site", () => {
  assert.equal(stagedHangHoldName("low", SITE), "low");
});

test("gives distinct offsets distinct names on one site", () => {
  const names: string[] = [offset(0.1), offset(0.2), offset(0.1, "world")].map((t) => stagedHangHoldName("low", t));
  assert.equal(new Set(names).size, 3);
  for (const name of names) assert.ok(name.startsWith("low@"));
});

test("names an offset in the frame's own axes like one stated in them", () => {
  assert.equal(stagedHangHoldName("low", offset(0.1)), stagedHangHoldName("low", offset(0.1, "of")));
});
