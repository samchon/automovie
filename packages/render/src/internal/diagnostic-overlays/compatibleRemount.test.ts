import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compatibleRemount } from "./compatibleRemount";
import type { IInspectionTrailRead } from "./IInspectionTrailRead";

function read(overrides: object = {}): IInspectionTrailRead {
  return {
    compatibleRemount: "walk",
    route: "route",
    supportFrame: 3,
    supportAnchor: { x: 1, y: 2, z: 3 },
    sample: { support: { success: true, path: "foot", gap: 0, slip: 0, local: { x: 0, y: 0, z: 0 } } },
    ...overrides,
  } as unknown as IInspectionTrailRead;
}

describe("compatibleRemount", (): void => {
  const origin: THREE.Vector3 = new THREE.Vector3(1, 2, 3);
  const positions: number[] = [9, 9, 9, 1, 2, 3];

  test("accepts two equal supported reads whose last point is the new origin", (): void => {
    assert.equal(compatibleRemount(positions, origin, read(), read()), true);
  });

  test("refuses a missing read or one without a remount tag", (): void => {
    assert.equal(compatibleRemount(positions, origin, undefined, read()), false);
    assert.equal(compatibleRemount(positions, origin, read(), undefined), false);
    assert.equal(compatibleRemount(positions, origin, read({ compatibleRemount: undefined }), read({ compatibleRemount: undefined })), false);
  });

  test("refuses a changed tag, route or support frame", (): void => {
    assert.equal(compatibleRemount(positions, origin, read(), read({ compatibleRemount: "run" })), false);
    assert.equal(compatibleRemount(positions, origin, read(), read({ route: "other" })), false);
    assert.equal(compatibleRemount(positions, origin, read(), read({ supportFrame: 4 })), false);
  });

  test("refuses a support that slips, floats or changes path", (): void => {
    const support = (patch: object): object => ({ sample: { support: { success: true, path: "foot", gap: 0, slip: 0, local: { x: 0, y: 0, z: 0 }, ...patch } } });
    assert.equal(compatibleRemount(positions, origin, read(), read(support({ slip: 0.1 }))), false);
    assert.equal(compatibleRemount(positions, origin, read(), read(support({ gap: 0.1 }))), false);
    assert.equal(compatibleRemount(positions, origin, read(), read(support({ path: "hand" }))), false);
    assert.equal(compatibleRemount(positions, origin, read(), read(support({ success: false }))), false);
  });

  test("refuses a last point that is not the origin", (): void => {
    assert.equal(compatibleRemount([9, 9, 9, 1, 2, 4], origin, read(), read()), false);
  });
});
