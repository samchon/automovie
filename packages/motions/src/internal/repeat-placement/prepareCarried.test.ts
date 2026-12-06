import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareCarried } from "./prepareCarried";

describe("prepareCarried", () => {
  test("composes a hand-local site onto a limb goal's wrist position and rotation (defaulting unset rotation to identity)", () => {
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const quarterY = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const carry = prepareCarried({
      position: { x: 0, y: 0, z: 0.12 },
      rotation: identity,
    });

    const bend = { x: 0, y: 0, z: 0 };
    const unrotated = carry({ point: { x: 0.2, y: 1.0, z: 0.3 }, bend });
    assert.ok(vclose(unrotated.position, { x: 0.2, y: 1.0, z: 0.42 }, 1e-12));
    assert.ok(qclose(unrotated.rotation, identity, 1e-12));

    const rotated = carry({
      point: { x: 0.2, y: 1.0, z: 0.3 },
      rotation: quarterY,
      bend,
    });
    assert.ok(vclose(rotated.position, { x: 0.32, y: 1.0, z: 0.3 }, 1e-12));
    assert.ok(qclose(rotated.rotation, quarterY, 1e-12));
  });
});
