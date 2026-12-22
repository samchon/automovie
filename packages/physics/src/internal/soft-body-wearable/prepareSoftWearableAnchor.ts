import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftAnchorBindingActorBone,
  IAutoMovieSoftAnchorBindingNode,
  IAutoMovieSoftBodyResolvedAnchor,
  IAutoMovieSoftNodeTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISoftWearableActor } from "./ISoftWearableActor";
import type { ISoftWearableFrame } from "./ISoftWearableFrame";
import { prepareSoftWearableLocalPoint } from "./prepareSoftWearableLocalPoint";
import {
  prepareSoftWearableResolvedBone,
} from "./prepareSoftWearableResolvedBone";

/**
 * Prepare a moving anchor's world target, read from a frame's node or from the
 * bone of its actor.
 */
export function prepareSoftWearableAnchor(
  anchor: IAutoMovieSoftAnchor & {
    binding: IAutoMovieSoftAnchorBindingNode | IAutoMovieSoftAnchorBindingActorBone;
  },
  place: number,
): (
  frame: ISoftWearableFrame,
  step: number,
) => IAutoMovieSoftBodyResolvedAnchor {
  const { binding, particle }: typeof anchor = anchor;
  const resolveLocalPoint: (
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieVector3 = prepareSoftWearableLocalPoint(binding.offset);
  if (binding.kind === "node")
    return (
      frame: ISoftWearableFrame,
      step: number,
    ): IAutoMovieSoftBodyResolvedAnchor => {
    const node: IAutoMovieSoftNodeTransform | undefined = frame.nodes[place];
    if (node === undefined)
        throw new Error(
          `wearable soft frame[${step}] is missing node "${binding.node}"`,
        );
    return {
      particle,
      position: resolveLocalPoint(node.worldPosition, node.worldRotation),
    };
  };
  const resolvedBone: (
    actor: ISoftWearableActor,
    step: number,
  ) => IAutoMovieResolvedBone = prepareSoftWearableResolvedBone(binding.bone);
  return (
    frame: ISoftWearableFrame,
    step: number,
  ): IAutoMovieSoftBodyResolvedAnchor => {
    const actor: ISoftWearableActor | undefined = frame.actors[place];
    if (actor === undefined)
      throw new Error(
        `wearable soft frame[${step}] is missing actor "${binding.actor}"`,
      );
    const bone: IAutoMovieResolvedBone = resolvedBone(actor, step);
    return {
      particle,
      position: resolveLocalPoint(bone.worldPosition, bone.worldRotation),
    };
  };
}
