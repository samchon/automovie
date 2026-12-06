import type {
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanPropReferenceConditions } from "../reference-frames/readHumanPropReferenceConditions";
import { portableHumanPropSphere } from "./portableHumanPropSphere";

const FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const COLLIDER: IAutoMoviePhysicalShapeSphere = {
  id: "ball",
  kind: "sphere",
  material: "rubber",
  radius: 0.12,
  transform: FRAME,
};
const BALL: IAutoMovieMotionHumanProp = {
  subject: "ball",
  frame: FRAME,
  points: {},
  shapes: [COLLIDER],
};

test("uses the one rigid sphere of a portable prop as its flight shape", () => {
  assert.equal(portableHumanPropSphere(BALL), COLLIDER);
});

test("refuses a compound sphere or a prop bound to a fixture, body or path", () => {
  const anchored: readonly IAutoMovieMotionHumanProp[] = [
    { ...BALL, shapes: [COLLIDER, { ...COLLIDER, id: "extra" }] },
    { ...BALL, fixed: true },
    { ...BALL, worn: { subject: "player", bone: "head", offset: FRAME } },
    { ...BALL, motion: () => FRAME },
  ];
  for (const prop of anchored) assert.equal(portableHumanPropSphere(prop), undefined);
});

test("ball possession does not admit a fixed sphere with entry custody", () => {
  const context: Parameters<typeof readHumanPropReferenceConditions>[0] = {
    offset: 4,
    subject: "player",
    entry: { holds: { right: "ball" } },
    prop: () => ({ prop: { ...BALL, fixed: true }, frame: () => FRAME }),
  };
  assert.equal(
    readHumanPropReferenceConditions(context, {
      prop: "ball",
      time: 0,
      ball: true,
    }),
    false,
  );
});
