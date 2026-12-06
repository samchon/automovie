import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHeading } from "./prepareHeading";

describe("prepareHeading", () => {
  // The palm lies on a level surface; the arm's line points along +Z and the
  // left hand's lateral side is +X.
  const normal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const reach: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const lateral: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const range = AutoMovieEngineDefaultHumanoidRom.leftHand!.abduction!;
  const ulnar: number = Math.max(Math.abs(range.min), Math.abs(range.max));
  const radial: number = Math.min(Math.abs(range.min), Math.abs(range.max));
  function along(degrees: number): IAutoMovieVector3 {
    const radians: number = (degrees * Math.PI) / 180;
    return { x: Math.sin(radians), y: 0, z: Math.cos(radians) };
  }
  function signedFromReach(v: IAutoMovieVector3): number {
    return (Math.atan2(v.x, v.z) * 180) / Math.PI;
  }

  test("returns the surface's own direction when the arm has no line or the direction lies along the normal", () => {
    const heading = prepareHeading("left");
    const a: IAutoMovieVector3 = along(60);
    assert.equal(heading(a, { x: 0, y: 0, z: 0 }, normal, lateral), a);
    const vertical: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    assert.equal(heading(vertical, reach, normal, lateral), vertical);
  });

  test("keeps the surface's direction within the wrist's deviation of the arm's line", () => {
    const heading = prepareHeading("left");
    for (const degrees of [0, ulnar - 1, -(radial - 1)]) {
      const a: IAutoMovieVector3 = along(degrees);
      assert.equal(heading(a, reach, normal, lateral), a, `${degrees}`);
    }
  });

  test("turns the arm's line by the ulnar limit toward a direction beyond it, away from the midline", () => {
    const turned: IAutoMovieVector3 = prepareHeading("left")(along(60), reach, normal, lateral);
    assert.ok(Math.abs(signedFromReach(turned) - ulnar) <= 1e-9, `${signedFromReach(turned)}`);
    assert.ok(Math.abs(turned.y) <= 1e-12);
    assert.ok(Math.abs(Math.hypot(turned.x, turned.y, turned.z) - 1) <= 1e-12);
  });

  test("turns by the narrower radial limit toward the midline, so the same angle is kept on one side only", () => {
    const heading = prepareHeading("left");
    const between: number = (ulnar + radial) / 2;
    const away: IAutoMovieVector3 = along(between);
    assert.equal(heading(away, reach, normal, lateral), away);
    const toward: IAutoMovieVector3 = heading(along(-between), reach, normal, lateral);
    assert.ok(Math.abs(signedFromReach(toward) + radial) <= 1e-9, `${signedFromReach(toward)}`);
  });

  test("projects a tipped surface direction into the surface before measuring its turn", () => {
    const heading = prepareHeading("left");
    const tipped: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.6 };
    // Laid into the level surface it is within the ulnar limit, so it is kept.
    assert.equal(heading(tipped, reach, normal, lateral), tipped);
  });
});
