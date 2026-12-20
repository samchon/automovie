import type { IAutoMovieSceneCollision } from "@automovie/interface";
import type { Bone, Mesh, Object3D } from "three";

import { isDisplayed } from "../camera-inspection/isDisplayed";
import { readCollisionIntangible } from "../collision-inspection/readCollisionIntangible";
import { POLYGON_CONTACT_PARTS } from "../inspection-identity/POLYGON_CONTACT_PARTS";
import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { resolveContactMeshes } from "../inspection-identity/resolveContactMeshes";
import { isBone } from "../three-kinds/isBone";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";

import type { IHandCustody } from "./IHandCustody";

interface IHandPart {
  readonly mesh: Mesh;
  readonly joints?: readonly string[];
}

const HAND_PREFIX: Record<"left" | "right", RegExp> = {
  left: /^human\.polygon\.left(?:Hand|Thumb|Index|Middle|Ring|Little)/u,
  right: /^human\.polygon\.right(?:Hand|Thumb|Index|Middle|Ring|Little)/u,
};

/**
 * Derive shallow hand-prop contact allowances from a mounted human performance's
 * projected custody windows. Only active hold windows admit up
 * to 15 mm of surface contact as `permitted-contact`; deep overlaps and
 * non-custody contacts remain confirmed `scene-penetration` errors.
 */
export function collectHumanCustodyAllowances(
  root: Object3D,
  source: IHandCustody,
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

  const handCache: Map<string, readonly IHandPart[]> = new Map();
  function handPartsOf(
    subject: string,
    side: "left" | "right",
  ): readonly IHandPart[] {
    const cacheKey: string = `${subject}\u0000${side}`;
    const existing: readonly IHandPart[] | undefined = handCache.get(cacheKey);
    if (existing !== undefined) return existing;
    const actorRoot: Object3D | undefined =
      actorsById.get(subject) ?? root.getObjectByName(subject);
    if (actorRoot === undefined || !isDisplayed(root, actorRoot)) {
      handCache.set(cacheKey, []);
      return [];
    }
    const parts: IHandPart[] = [];
    const seen: Set<Mesh> = new Set();
    const pattern: RegExp = HAND_PREFIX[side];
    const handBoneName: string = `${side}Hand`;
    const walk: Object3D[] = [actorRoot];
    while (walk.length > 0) {
      const node: Object3D = walk.pop()!;
      if (!node.visible || readCollisionIntangible(node)) continue;
      if (pattern.test(node.name)) {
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
        const handBone: Bone | undefined = bones?.find(
          (b: Bone): boolean => b.name === handBoneName,
        );
        if (handBone !== undefined) {
          const jointNames: string[] = [];
          const boneStack: Object3D[] = [handBone];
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
    handCache.set(cacheKey, parts);
    return parts;
  }

  const out: IAutoMovieSceneCollision.IAllowance[] = [];
  for (const { carrier, prop, site, start, end, endInclusive } of source.windows) {
    if (site !== "gripLeft" && site !== "gripRight") continue;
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
    for (const handPart of handPartsOf(carrier, site === "gripLeft" ? "left" : "right")) {
      const handPath = readRenderInspectionEntityPath({ root, object: handPart.mesh, frontiers });
      for (const propPath of propPaths) {
        if (handPath === propPath) continue;
        out.push({
          first: handPath,
          second: propPath,
          startSeconds: start,
          endSeconds: end,
          endInclusive,
          maxPenetration: MAX_CUSTODY_PENETRATION,
          ...(handPart.joints === undefined ? {} : { firstJoints: handPart.joints }),
        });
      }
    }
  }
  return out;
}

const MAX_CUSTODY_PENETRATION: number = 0.015;
