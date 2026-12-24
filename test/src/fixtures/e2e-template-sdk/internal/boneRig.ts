import type {
  IAutoMovieBone,
  IAutoMovieRigidTransform,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieSkinRig,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";

/** State a tree of bones as a rig: a link for each bone and a joint to each that has a parent. */
export function boneRig(
  bones: readonly Pick<IAutoMovieBone, "bone" | "parent" | "rest">[],
): IAutoMovieSkinRig {
  const root = bones.find(({ parent }): boolean => parent === null);
  assert.ok(root, "No bone is the root.");
  return {
    root: place(root.rest),
    rig: {
      type: "rig",
      id: "rig",
      links: bones.map(({ bone }): IAutoMovieRigLink => ({ id: bone, mass: null, solids: [] })),
      joints: bones.flatMap(({ bone, parent, rest }): IAutoMovieRigJoint[] =>
        parent === null
          ? []
          : [{ id: bone, parent, child: bone, frame: place(rest), motion: { type: "axes", axes: [] } }]),
    },
  };
}

function place({ translation, rotation }: IAutoMovieTransform): IAutoMovieRigidTransform {
  return { position: { ...translation }, rotation: { ...rotation } };
}
