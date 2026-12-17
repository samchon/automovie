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

interface IHoldEventLike {
  readonly kind: string;
  readonly subject?: unknown;
  readonly hands?: unknown;
  readonly start?: unknown;
  readonly end?: unknown;
}

interface IPlayLike {
  readonly events?: readonly IHoldEventLike[];
}

interface IPerformanceLike {
  readonly end?: number;
  readonly performers?: readonly { readonly subject?: unknown }[];
  readonly play?: (subject: string) => IPlayLike;
}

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
 * custody holds (`performance.play(propId)`). Only active hold windows admit up
 * to 15 mm of surface contact as `permitted-contact`; deep overlaps and
 * non-custody contacts remain confirmed `scene-penetration` errors.
 */
export function collectHumanCustodyAllowances(
  root: Object3D,
  source: unknown,
): readonly IAutoMovieSceneCollision.IAllowance[] {
  if (
    source === null ||
    typeof source !== "object" ||
    !("performance" in
    source)
  )
    return [];
  const perf: IPerformanceLike | undefined =
    source.performance !== null && typeof source.performance === "object"
      ? (source.performance as IPerformanceLike)
      : undefined;
  if (perf === undefined || typeof perf.play !== "function") return [];
  const perfStart: number =
    "start" in source && typeof source.start === "number" && Number.isFinite(source.start)
      ? source.start
      : 0;
  const perfEnd: number =
    typeof perf.end === "number" && Number.isFinite(perf.end)
      ? perf.end
      : Infinity;
  const pathMap: Readonly<Record<string, string>> =
    "paths" in source && source.paths !== null && typeof source.paths === "object"
      ? (source.paths as Readonly<Record<string, string>>)
      : {};
  const performerIds: Set<string> = new Set();
  for (const person of perf.performers ?? [])
    if (typeof person?.subject === "string") performerIds.add(person.subject);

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
  for (const [propId, propNode] of propsById) {
    let play: IPlayLike | undefined;
    try {
      play = perf.play(propId);
    } catch {
      continue;
    }
    const events: readonly IHoldEventLike[] | undefined = play?.events;
    if (!Array.isArray(events) || events.length === 0) continue;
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
    for (const event of events) {
      if (
        event.kind !== "hold" ||
        typeof event.subject !== "string" ||
        !Array.isArray(event.hands) ||
        typeof event.start !== "number" ||
        typeof event.end !== "number" ||
        !Number.isFinite(event.start) ||
        !Number.isFinite(event.end) ||
        event.end < event.start
      )
        continue;
      const startSeconds: number = event.start - perfStart;
      const endSeconds: number =
        event.end - perfStart + (event.end >= perfEnd ? 1e-6 : 0);
      if (endSeconds <= startSeconds) continue;
      for (const side of event.hands) {
        if (side !== "left" && side !== "right") continue;
        const handParts: readonly IHandPart[] = handPartsOf(
          event.subject,
          side,
        );
        for (const handPart of handParts) {
          const handPath: string = readRenderInspectionEntityPath({
            root,
            object: handPart.mesh,
            frontiers,
          });
          for (const propPath of propPaths) {
            if (handPath === propPath) continue;
            out.push({
              first: handPath,
              second: propPath,
              startSeconds,
              endSeconds,
              maxPenetration: MAX_CUSTODY_PENETRATION,
              ...(handPart.joints === undefined ? {} : { firstJoints: handPart.joints }),
            });
          }
        }
      }
    }
  }
  return out;
}

const MAX_CUSTODY_PENETRATION: number = 0.015;
