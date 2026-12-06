import type {
  IAutoMovieHumanForceSiteBonePoint,
  IAutoMovieHumanForceSiteRegion,
} from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { sameSite } from "./sameSite";

const STERNUM: IAutoMovieHumanForceSiteRegion = {
  type: "region",
  region: "sternum",
};
const UPPER_BACK: IAutoMovieHumanForceSiteRegion = {
  type: "region",
  region: "upperBack",
};

function bonePoint(
  bone: IAutoMovieHumanForceSiteBonePoint["bone"],
  y: number,
): IAutoMovieHumanForceSiteBonePoint {
  return { type: "bone", bone, point: { x: 0, y, z: 0 } };
}

test("matches regions by name and bone points by bone and point", () => {
  assert.equal(sameSite(STERNUM, { ...STERNUM }), true);
  assert.equal(sameSite(STERNUM, UPPER_BACK), false);
  assert.equal(sameSite(bonePoint("leftHand", 0.05), bonePoint("leftHand", 0.05)), true);
  assert.equal(sameSite(bonePoint("leftHand", 0.05), bonePoint("rightHand", 0.05)), false);
  assert.equal(sameSite(bonePoint("leftHand", 0.05), bonePoint("leftHand", 0.06)), false);
});

test("never matches a region with a bone point, either way", () => {
  assert.equal(sameSite(STERNUM, bonePoint("leftHand", 0)), false);
  assert.equal(sameSite(bonePoint("leftHand", 0), STERNUM), false);
});
