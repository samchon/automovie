import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetSurface,
} from "@automovie/interface";

import { readHangHoldAnchor } from "./readHangHoldAnchor";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const SITE: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "bars", site: "low" };
const SURFACE: IAutoMovieMotionFrameTargetSurface = { type: "surface", under: { x: 1, y: 0, z: 2 } };

test("anchors a site or a surface target on itself", () => {
  assert.equal(readHangHoldAnchor(SITE), SITE);
  assert.equal(readHangHoldAnchor(SURFACE), SURFACE);
});

test("anchors an offset on the frame it is taken from", () => {
  const transform = { position: { x: 0, y: 0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  assert.equal(readHangHoldAnchor({ type: "offset", of: SITE, transform }), SITE);
  assert.equal(readHangHoldAnchor({ type: "offset", of: SURFACE, transform }), SURFACE);
});
