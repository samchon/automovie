import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import type { AddCollisionPart } from "./AddCollisionPart";
import { COLLISION_BOUND_BUDGET_REASON } from "./COLLISION_BOUND_BUDGET_REASON";
import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";
import type { ICollectedCollisionParts } from "./ICollectedCollisionParts";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ICollisionPartLayer } from "./ICollisionPartLayer";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { ICollisionSceneWalk } from "./ICollisionSceneWalk";
import { affordsCollisionWork } from "./affordsCollisionWork";
import { excludeCollisionPair } from "./excludeCollisionPair";
import { listCollisionExclusions } from "./listCollisionExclusions";
import { listCollisionOwners } from "./listCollisionOwners";
import { readBoundCollisionCapsules } from "./readBoundCollisionCapsules";
import { readCollisionCapsules } from "./readCollisionCapsules";
import { readCollisionInstances } from "./readCollisionInstances";
import { readCollisionMesh } from "./readCollisionMesh";
import { walkCollisionScene } from "./walkCollisionScene";

/**
 * Read every visible drawn object of one placed layer as collision parts.
 *
 * Plain boxes become exact displayed solids. Any other mesh, open or closed, a
 * skin or one with morph targets, and every drawn member of an instanced batch
 * become conservative world envelopes with a posed surface. A mesh with
 * recorded capsules becomes one part for each of them, with its drawn triangles
 * as the surface. A surface that only the GPU knows, bent by a bound deformation or cut
 * out by a picture, remains unsupported with a reason. A subtree
 * recorded as no solid, such as a film's effects and water, is not read. Each
 * mesh is
 * named by its unique entity path, so identities stay the same from frame to
 * frame. A jointed body's record (`AutoMovieRenderCollisionSource.bindJointedBody`)
 * is returned by the identities of its collected parts, read once per
 * declaring root: each part's body and give, and the never-colliding pairs. A
 * built model whose parts moved apart since build adds the pairs of its rigid
 * groups that touched as built (`AutoMovieRenderCollisionSource.assemblyContacts`).
 *
 * @param layer The placed layer and its source-owned identities.
 * @param budget Posed vertices for exact skin bounds and surfaces, and an
 *   optional part allowance charged per collected part.
 * @param readInstances The instanced batch reader.
 * @param readings Rigid geometry readings of the calling reader, fresh
 *   for one call when omitted.
 * @returns Parts, their surfaces and coverage, and the declared exclusions.
 */
export function collectCollisionParts(
  layer: ICollisionPartLayer,
  budget: ICollectCollisionPartsBudget,
  readInstances: typeof readCollisionInstances = readCollisionInstances,
  readings: ICollisionGeometryReadings = { boxes: new Map(), rigid: new Map() },
  skipExclusions: boolean = false,
  activeIds?: ReadonlySet<string>,
): ICollectedCollisionParts {
  const walk: ICollisionSceneWalk = walkCollisionScene(
    layer.root,
    layer.opaque,
  );
  const parts: IAutoMovieSceneCollision.IPart[] = [...walk.parts];
  const surfaces: Map<string, ICollisionPartSurface> = new Map();
  const reasons: Map<string, string> = new Map();
  const declared: Set<string> = new Set(
    parts.map((part: IAutoMovieSceneCollision.IPart): string => part.id),
  );
  let boundsDeferred: boolean = false;
  const add: AddCollisionPart = (
    part: IAutoMovieSceneCollision.IPart,
    surface?: ICollisionPartSurface,
    reason?: string,
  ): void => {
    parts.push(part);
    if (typeof budget.parts === "number") --budget.parts;
    if (surface !== undefined) surfaces.set(part.id, surface);
    if (reason !== undefined) {
      reasons.set(part.id, reason);
      if (reason === COLLISION_BOUND_BUDGET_REASON) boundsDeferred = true;
    }
  };
  let truncated: boolean = false;
  const identities: Map<THREE.Object3D, string> = new Map();
  for (const { mesh, path, group } of walk.meshes) {
    const capsules: AutoMovieRenderCollisionSource.ICapsules | undefined =
      readBoundCollisionCapsules(mesh);
    const instances: THREE.InstancedMesh | undefined =
      capsules === undefined && isInstancedMesh(mesh) ? mesh : undefined;
    const exhausted: boolean = !affordsCollisionWork(budget, "parts", 1);
    // An ordinary mesh always reports a part. A mesh of many parts may have none.
    if (exhausted && capsules === undefined && instances === undefined) {
      truncated = true;
      break;
    }
    const ownership: Omit<IAutoMovieSceneCollision.IPart, "geometry"> | undefined =
      layer.ownership?.get(mesh);
    // A drawn mesh keeps its own name beside a source's part of the same path.
    let identity: string = ownership?.id ?? path;
    while (declared.has(identity)) identity += "#drawn";
    const filterActive: boolean =
      activeIds !== undefined &&
      capsules === undefined &&
      instances === undefined;
    if (filterActive && !activeIds!.has(identity)) continue;
    if (!exhausted) identities.set(mesh, identity);
    if (capsules !== undefined)
      truncated = readCollisionCapsules(mesh, identity, capsules, budget, add, readings);
    else if (instances !== undefined)
      truncated = readInstances(instances, identity, budget, add, readings);
    else
      readCollisionMesh(
        mesh,
        {
          ...(group === undefined ? {} : { group }),
          ...ownership,
          id: identity,
        },
        budget,
        add,
        readings,
      );
    if (truncated) break;
  }
  if (!affordsCollisionWork(budget, "parts", 0)) truncated = true;

  const exclusions: Map<string, Set<string>> = new Map();
  if (!skipExclusions)
    for (const [a, b] of listCollisionExclusions(walk)) {
      const first: string | undefined = identities.get(a);
      const second: string | undefined = identities.get(b);
      if (first !== undefined && second !== undefined)
        excludeCollisionPair(exclusions, first, second);
    }
  return {
    parts,
    surfaces,
    reasons,
    boundsDeferred,
    truncated,
    exclusions,
    ...listCollisionOwners(
      walk.declarations,
      (part: THREE.Object3D): string | undefined => identities.get(part),
    ),
  };
}
