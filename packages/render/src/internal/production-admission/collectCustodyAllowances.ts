import { AutoMovieHumanoidBoneParents } from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieSceneCollision,
} from "@automovie/interface";
import type { Bone, Mesh, Object3D } from "three";

import { isDisplayed } from "../camera-inspection/isDisplayed";
import { readCollisionIntangible } from "../collision-inspection/readCollisionIntangible";
import { POLYGON_CONTACT_PARTS } from "../inspection-identity/POLYGON_CONTACT_PARTS";
import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { resolveContactMeshes } from "../inspection-identity/resolveContactMeshes";
import { isBone } from "../three-kinds/isBone";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { DRAWN_CONTACT_DEPTH } from "./DRAWN_CONTACT_DEPTH";
import type { ICustodyWindows } from "./ICustodyWindows";

/**
 * Permit a carried prop to touch what carries it while it does.
 *
 * The bone of the socket carries it with every bone that hangs from it, such as a
 * hand with its fingers. A carrier without a bone carries it with all of its parts.
 * Up to `DRAWN_CONTACT_DEPTH` is a `permitted-contact`. A deeper overlap, and any
 * contact outside these windows, stays a confirmed `scene-penetration`.
 */
export function collectCustodyAllowances(
  root: Object3D,
  source: ICustodyWindows,
): readonly IAutoMovieSceneCollision.IAllowance[] {
  if (!source.windows.length) return [];
  const pathMap = source.paths;
  const performerIds = new Set(source.windows.map((window) => window.carrier));
  const frontiers: NonNullable<Parameters<typeof readRenderInspectionEntityPath>[0]["frontiers"]> =
    new Map();
  const objectByPath: Map<string, Object3D> = new Map();
  const propsById: Map<string, Object3D> = new Map();
  const actorsById: Map<string, Object3D> = new Map();
  const stack: Object3D[] = [root];
  while (stack.length > 0) {
    const current: Object3D = stack.pop()!;
    if (!current.visible || readCollisionIntangible(current)) continue;
    if (current.name.startsWith("prop.")) {
      const propId: string = current.name.slice(5);
      if (propId.length > 0 && !propsById.has(propId))
        propsById.set(propId, current);
    } else if (current.name.startsWith("actor.")) {
      const actorId: string = current.name.slice(6);
      if (actorId.length > 0 && !actorsById.has(actorId))
        actorsById.set(actorId, current);
    }
    if (current.name.length > 0) {
      const p: string = readRenderInspectionEntityPath({
        root,
        object: current,
        frontiers,
      });
      objectByPath.set(p, current);
    }
    for (let i: number = current.children.length - 1; i >= 0; --i)
      stack.push(current.children[i]!);
  }
  for (const [id, entityPath] of Object.entries(pathMap)) {
    if (typeof entityPath !== "string") continue;
    const node: Object3D | undefined = objectByPath.get(entityPath) ??
      root.getObjectByName(entityPath);
    if (node === undefined) continue;
    if (performerIds.has(id)) actorsById.set(id, node);
    else if (!propsById.has(id)) propsById.set(id, node);
  }
  if (propsById.size === 0) return [];

  const carrierCache: Map<string, readonly ICarrierPart[]> = new Map();
  function carrierPartsOf(
    subject: string,
    bone: AutoMovieHumanoidBone | null,
  ): readonly ICarrierPart[] {
    const cacheKey: string = `${subject}\u0000${bone}`;
    const existing: readonly ICarrierPart[] | undefined = carrierCache.get(
      cacheKey,
    );
    if (existing !== undefined) return existing;
    const actorRoot: Object3D | undefined =
      actorsById.get(subject) ?? root.getObjectByName(subject);
    if (actorRoot === undefined || !isDisplayed(root, actorRoot)) {
      carrierCache.set(cacheKey, []);
      return [];
    }
    if (bone === null) {
      const whole: readonly ICarrierPart[] = resolveContactMeshes(root, undefined, actorRoot, undefined)
        .map((mesh: Mesh): ICarrierPart => ({ mesh }));
      carrierCache.set(cacheKey, whole);
      return whole;
    }
    const parts: ICarrierPart[] = [];
    const seen: Set<Mesh> = new Set();
    const walk: Object3D[] = [actorRoot];
    while (walk.length > 0) {
      const node: Object3D = walk.pop()!;
      if (!node.visible || readCollisionIntangible(node)) continue;
      if (
        node.name.startsWith(MODULE) &&
        hangsFrom(node.name.slice(MODULE.length), bone)
      ) {
        const direct: Mesh | undefined = POLYGON_CONTACT_PARTS.get(node);
        if (
          direct !== undefined &&
          !isInstancedMesh(direct) &&
          isDisplayed(root, direct) &&
          !seen.has(direct)
        ) {
          seen.add(direct);
          parts.push({ mesh: direct });
          continue;
        }
        for (
          const mesh of
          resolveContactMeshes(root, undefined, node, undefined)
        )
          if (!seen.has(mesh)) {
            seen.add(mesh);
            parts.push({ mesh });
          }
        continue;
      }
      if (isSkinnedMesh(node) && !seen.has(node) && isDisplayed(root, node)) {
        const bones: readonly Bone[] | undefined = node.skeleton?.bones;
        const socket: Bone | undefined = bones?.find(
          (b: Bone): boolean => b.name === bone,
        );
        if (socket !== undefined) {
          const jointNames: string[] = [];
          const boneStack: Object3D[] = [socket];
          while (boneStack.length > 0) {
            const b: Object3D = boneStack.pop()!;
            if (isBone(b) && b.name.length > 0) jointNames.push(b.name);
            for (let i: number = b.children.length - 1; i >= 0; --i)
              boneStack.push(b.children[i]!);
          }
          if (jointNames.length > 0) {
            seen.add(node);
            parts.push({ mesh: node, joints: jointNames });
          }
        }
      }
      for (let i: number = node.children.length - 1; i >= 0; --i)
        walk.push(node.children[i]!);
    }
    carrierCache.set(cacheKey, parts);
    return parts;
  }

  const out: IAutoMovieSceneCollision.IAllowance[] = [];
  for (
    const { carrier, prop, bone, start, end, endInclusive } of
    source.windows
  ) {
    const propNode = propsById.get(prop);
    if (propNode === undefined) continue;
    const propMeshes: readonly Mesh[] = resolveContactMeshes(
      root,
      undefined,
      propNode,
      undefined,
    );
    if (propMeshes.length === 0) continue;
    const propPaths: readonly string[] = propMeshes.map((mesh: Mesh): string =>
      readRenderInspectionEntityPath({ root, object: mesh, frontiers }),
    );
    for (const part of carrierPartsOf(carrier, bone)) {
      const path: string = readRenderInspectionEntityPath({
        root,
        object: part.mesh,
        frontiers,
      });
      for (const propPath of propPaths) {
        if (path === propPath) continue;
        out.push({
          first: path,
          second: propPath,
          startSeconds: start,
          endSeconds: end,
          endInclusive,
          maxPenetration: DRAWN_CONTACT_DEPTH,
          ...(part.joints === undefined ? {} : { firstJoints: part.joints }),
        });
      }
    }
  }
  return out;
}

interface ICarrierPart {
  readonly mesh: Mesh;
  readonly joints?: readonly string[];
}

/** Name of the group that a body of rigid modules draws a bone in, before the bone. */
const MODULE: string = "human.polygon.";

/** Whether a bone is another one or hangs from it. */
function hangsFrom(name: string, bone: AutoMovieHumanoidBone): boolean {
  let at: AutoMovieHumanoidBone | null | undefined = name as AutoMovieHumanoidBone;
  while (at && at !== bone) at = AutoMovieHumanoidBoneParents[at];
  return at === bone;
}
