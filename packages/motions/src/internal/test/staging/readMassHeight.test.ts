import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../../statement/ORIGIN";
import { during } from "../../statement/during";
import { STAGE_GRAVITY } from "./STAGE_GRAVITY";
import { STAGE_START } from "./STAGE_START";
import { assertNear } from "./assertNear";
import { placeWalker } from "./placeWalker";
import { playActs } from "./playActs";
import { readMassHeight } from "./readMassHeight";
import { useStageCompiler } from "./useStageCompiler";

useStageCompiler();

test.each([0, STAGE_GRAVITY])("a moving heavy hind leg changes the centre below a fixed root at gravity %s", (gravity) => {
  const body = placeWalker({ id: "carrier", legs: 4, height: 0.52, speed: 0 });
  assert(body.rig.type === "rig");
  const swing = body.start?.values?.find(({ of, axis }) => of === "hip2" && axis === "swing");
  assert(swing);
  const links = body.rig.links.map((link) => link.id === "thigh2" ? {
    ...link,
    mass: {
      mass: 60, centre: { x: 0, y: -0.15, z: 0 },
      products: ORIGIN, moments: { x: 0.45, y: 0.01, z: 0.45 },
    },
  } : link);
  const close = { type: "instant", id: "close" } as const;
  const played = playActs({
    seconds: 1, gravity, bodies: [{ ...body, fixed: true, rig: { ...body.rig, links } }],
    statements: [{
      id: "lower", type: "base", body: body.id, during: during(STAGE_START, close),
      pace: { type: "eased" },
      keys: [{ at: STAGE_START, values: [swing] }, { at: close, values: [{ ...swing, value: 0 }] }],
    }],
  });
  const { rig } = played.motion.bodies[0]!;
  let reads = 0;
  const counted = rig.rig.links.map((link) => ({ ...link, get mass() { ++reads; return link.mass; } }));
  const weigh = readMassHeight({ ...rig, rig: { ...rig.rig, links: counted } });
  assert.equal(reads, links.length);
  const sample = (second: number) => {
    const state = played.reader.read({ second, rates: true }).bodies[0];
    assert(state?.type === "present");
    assertNear(state.frames[1]!, 0.52, "fixed root", 1e-12);
    const mass = weigh(state);
    assert(mass && mass.total === 80);
    return mass;
  };
  // One quarter of the mass stays at 0.52 m. Three quarters move from 0.39 m to 0.37 m.
  assertNear(sample(0).y, 0.4225, "bent leg", 1e-12);
  assertNear(sample(1).y, 0.4075, "vertical leg", 1e-12);
  const middle = sample(0.5);
  assert(middle.vy < 0 && middle.y > 0.4075 && middle.y < 0.4225);
  for (const count of [8, 16]) {
    for (let i = count; i >= 0; --i) sample(i / count);
    assert.deepEqual(sample(0.5), middle);
    assert.equal(reads, links.length, "each mass was resolved once, before reading");
  }
});
