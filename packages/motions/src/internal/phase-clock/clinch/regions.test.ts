import type { AutoMovieHumanSide } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { regions } from "./regions";

test("lays both plum palms on the nape, mirrored across its middle", () => {
  for (const collar of ["left", "right"] as const satisfies readonly AutoMovieHumanSide[]) {
    const { left, right } = regions("plum", collar);
    assert.equal(left.region, "nape");
    assert.equal(right.region, "nape");
    // The two-handed neck tie is symmetric: each palm lies the same share
    // across the nape on its own side, the left hand toward the partner's
    // right (negative) and the right hand toward the partner's left.
    assert.equal(left.across, -right.across);
    assert.ok(right.across > 0);
  }
});

test("closes the collar hand on the facing partner's opposite collar and the other on the opposite sleeve", () => {
  // Kumikata: a right-handed grip takes the partner's left lapel with the
  // right hand and the partner's right sleeve at the elbow with the left.
  assert.deepEqual(regions("collarSleeve", "right"), {
    right: { region: "neckLeft", across: 0 },
    left: { region: "elbowRight", across: 0 },
  });
  assert.deepEqual(regions("collarSleeve", "left"), {
    left: { region: "neckRight", across: 0 },
    right: { region: "elbowLeft", across: 0 },
  });
});
