import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { Object3D } from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";

/**
 * Group flat drawing nodes by their declared rigid carrier, and index its
 * bind frames in the order of the staged links. The inverse bind keeps
 * the offset of each node even when the carrier has no node of its own.
 * One parent-first pass, linear in links, joints and nodes, at any scale in
 * metres. A missing assignment leaves the node on the object with a fault.
 *
 * @reference [glTF 2.0 skins](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#skins)
 *   Joint transform times inverse bind, with one joint per rigid group.
 */
export function bindRigidGroups(
  object: Object3D,
  bind: {
    readonly bones: readonly IAutoMovieCompilerModelProvider.IBone[];
    readonly joints: readonly { readonly bone: string; readonly carrier: string }[];
  },
  nodes: Map<string, readonly Object3D[]>,
  { links }: IAutoMovieResolvedRig,
): Float64Array {
  clearDrawFaults(object, "carrier-unbound");
  const frames: Map<string, IAutoMovieRigidTransform> = new Map();
  for (const { bone, parent, rest } of bind.bones) {
    const above: IAutoMovieRigidTransform | undefined =
      parent === null ? undefined : frames.get(parent);
    if (parent !== null && !above) continue;
    const { translation: position, rotation, scale } = rest;
    if (scale.x !== 1 || scale.y !== 1 || scale.z !== 1) continue;
    const local: IAutoMovieRigidTransform = { position, rotation };
    frames.set(
      bone,
      above
        ? AutoMovieGeometryRigidTransform.prepareCompose(above)(local)
        : local,
    );
  }
  const available: Set<string> = new Set();
  const placed: Float64Array = new Float64Array(7 * links.length);
  for (const [i, { id }] of links.entries()) {
    const frame: IAutoMovieRigidTransform | undefined = frames.get(id);
    if (frame) {
      available.add(id);
      const { position: p, rotation: q } = frame;
      placed.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], i * 7);
    } else placed[i * 7 + 6] = 1;
  }
  const carriers: Map<string, string> = new Map();
  for (const { bone, carrier } of bind.joints) carriers.set(bone, carrier);
  const groups: Map<string, Object3D[]> = new Map();
  for (const [id, targets] of nodes) {
    const carrier: string | undefined = carriers.get(id);
    if (carrier === undefined || !available.has(carrier)) {
      setDrawFault(object, {
        code: "carrier-unbound",
        about: id,
        message: `The group "${id}" rides the object. Give it a rigid bind and a staged link for its carrier "${carrier ?? ""}".`,
      });
      continue;
    }
    const group: Object3D[] = groups.get(carrier) ?? [];
    group.push(...targets);
    groups.set(carrier, group);
  }
  nodes.clear();
  for (const [id, group] of groups) nodes.set(id, group);
  return placed;
}
