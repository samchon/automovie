import type { IAutoMovieHumanForceSite } from "@automovie/interface";

import { assert, test } from "../../../../../../../test/src/support/unit";

import { sameSite } from "./sameSite";

test("matches regions by name and bone points by bone and point", () => {
  const chest = { type: "region", region: "chest" } as IAutoMovieHumanForceSite;
  const back = { type: "region", region: "back" } as IAutoMovieHumanForceSite;
  const hand = { type: "bone", bone: "leftHand", point: { x: 0, y: 0.05, z: 0 } } as IAutoMovieHumanForceSite;
  assert.equal(sameSite(chest, { ...chest } as IAutoMovieHumanForceSite), true);
  assert.equal(sameSite(chest, back), false);
  assert.equal(sameSite(hand, { type: "bone", bone: "leftHand", point: { x: 0, y: 0.05, z: 0 } } as IAutoMovieHumanForceSite), true);
  assert.equal(sameSite(hand, { type: "bone", bone: "rightHand", point: { x: 0, y: 0.05, z: 0 } } as IAutoMovieHumanForceSite), false);
  assert.equal(sameSite(hand, { type: "bone", bone: "leftHand", point: { x: 0, y: 0.06, z: 0 } } as IAutoMovieHumanForceSite), false);
});

test("never matches a region with a bone point, either way", () => {
  const chest = { type: "region", region: "chest" } as IAutoMovieHumanForceSite;
  const hand = { type: "bone", bone: "leftHand", point: { x: 0, y: 0, z: 0 } } as IAutoMovieHumanForceSite;
  assert.equal(sameSite(chest, hand), false);
  assert.equal(sameSite(hand, chest), false);
});
