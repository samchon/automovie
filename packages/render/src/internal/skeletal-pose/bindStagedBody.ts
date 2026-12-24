import type { IAutoMovieResolvedRig, IAutoMovieRestFrame } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IStagedBodyBinding } from "./IStagedBodyBinding";
import type { IStagedJoint } from "./IStagedJoint";
import { invalidateSkinnedPose } from "./invalidateSkinnedPose";
import { prepareStagedNodes } from "./prepareStagedNodes";
import { prepareStagedOutputs } from "./prepareStagedOutputs";

/**
 * Bind a drawn model to the rig of its body, so that each sample of a motion is
 * written by numbers.
 *
 * A joint of a skeleton and a helper are the node of the link with their id. A joint
 * without a node of its own moves the parts that it carries. The model has to be at
 * rest now, and nothing of it is measured again.
 *
 * @param joints The joints of the model, for the parts that ride them and for the
 *   shapes that follow them.
 * @param rests What the rest of a joint is in clinical angles, by its id. A joint
 *   that is not listed rests at 0.
 */
export function bindStagedBody(
  target: Pick<IAutoMovieRenderModelObject, "object" | "bones" | "helpers" | "parts" | "expressionTargets">,
  rig: IAutoMovieResolvedRig,
  joints: readonly IStagedJoint[] = [],
  rests: Readonly<Record<string, IAutoMovieRestFrame | undefined>> = {},
): IStagedBodyBinding {
  const nodes: Map<string, readonly THREE.Object3D[]> = new Map();
  for (const list of [target.bones, target.helpers ?? []]) for (const [id, node] of list) nodes.set(id, [node]);
  // The parts of the root lie at their places in the model, and the object carries them.
  for (const { id, parts } of joints) if (!nodes.has(id) && id !== rig.links[0]!.id)
    nodes.set(id, parts.flatMap((part): readonly THREE.Object3D[] => {
      const node: THREE.Object3D | undefined = target.parts.get(part);
      return node ? [node] : [];
    }));
  const write: ReturnType<typeof prepareStagedNodes> = prepareStagedNodes(target.object, nodes, rig);
  const outputs: ReturnType<typeof prepareStagedOutputs> = prepareStagedOutputs(target, rig, joints, rests);
  return {
    bare: rig.links.slice(1).filter(({ id }): boolean => !nodes.get(id)?.length).map(({ id }): string => id),
    silent: outputs.silent,
    write: (sample): void => {
      target.object.visible = sample.type === "present";
      if (sample.type !== "present") return;
      write(sample.frames);
      outputs.write(sample);
      // Culling, shadows and picking follow the new pose.
      invalidateSkinnedPose(target.object);
    },
  };
}
