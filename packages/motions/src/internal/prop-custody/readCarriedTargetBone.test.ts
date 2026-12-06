import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readCarriedTargetBone } from "./readCarriedTargetBone";

const LOCAL_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const OWN_WEAR: IAutoMovieMotionHumanProp.IWorn = {
  subject: "performer",
  bone: "hips",
  offset: LOCAL_FRAME,
};

test("uses the wearing performer's bone for a worn target", (): void => {
  assert.equal(
    readCarriedTargetBone(
      {
        subject: "performer",
        prop: (name) => {
          assert.equal(name, "case");
          return { prop: { worn: OWN_WEAR } };
        },
      },
      "case",
    ),
    "hips",
  );
});

test("uses the worn carrier's bone for a target mounted on its socket", (): void => {
  const reads: string[] = [];
  const mounted: IAutoMovieMotionHumanProp.IMounted = {
    prop: "case",
    point: "socket",
    offset: LOCAL_FRAME,
  };
  assert.equal(
    readCarriedTargetBone(
      {
        subject: "performer",
        prop: (name) => {
          reads.push(name);
          return { prop: name === "target" ? { mounted } : { worn: OWN_WEAR } };
        },
      },
      "target",
    ),
    "hips",
  );
  assert.deepEqual(reads, ["target", "case"]);
});

test("keeps targets on another performer or in the world in the world frame", (): void => {
  for (const prop of [{}, { worn: { ...OWN_WEAR, subject: "partner" } }]) {
    assert.equal(
      readCarriedTargetBone({ subject: "performer", prop: () => ({ prop }) }, "target"),
      undefined,
    );
  }
});
