import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { segmentOf } from "../inspection-identity/segmentOf";
import { isMorphRegionMesh } from "../scene-assembly/isMorphRegionMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { AddCollisionPart } from "./AddCollisionPart";
import { COLLISION_BOUND_BUDGET_REASON } from "./COLLISION_BOUND_BUDGET_REASON";
import type { ICollectCollisionPartsAssembly } from "./ICollectCollisionPartsAssembly";
import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";
import type { ICollectCollisionPartsDeclaration } from "./ICollectCollisionPartsDeclaration";
import type { ICollectCollisionPartsHinged } from "./ICollectCollisionPartsHinged";
import type { ICollectCollisionPartsMember } from "./ICollectCollisionPartsMember";
import type { ICollectCollisionPartsMesh } from "./ICollectCollisionPartsMesh";
import type { ICollectCollisionPartsPendingItem } from "./ICollectCollisionPartsPendingItem";
import type { ICollectedCollisionParts } from "./ICollectedCollisionParts";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ICollisionPartLayer } from "./ICollisionPartLayer";
import type { ICollisionPartOwner } from "./ICollisionPartOwner";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import { affordsCollisionWork } from "./affordsCollisionWork";
import { readBoundCollisionCapsules } from "./readBoundCollisionCapsules";
import { readCollisionAssemblyContacts } from "./readCollisionAssemblyContacts";
import { readCollisionAssemblyGroups } from "./readCollisionAssemblyGroups";
import { readCollisionCapsules } from "./readCollisionCapsules";
import { readCollisionInstances } from "./readCollisionInstances";
import { readCollisionIntangible } from "./readCollisionIntangible";
import { readCollisionJointedBody } from "./readCollisionJointedBody";
import { readCollisionMesh } from "./readCollisionMesh";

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
  const parts: IAutoMovieSceneCollision.IPart[] = [];
  const surfaces: Map<string, ICollisionPartSurface> = new Map();
  const reasons: Map<string, string> = new Map();
  const frontiers: Map<
    THREE.Object3D,
    ReadonlyMap<string, readonly THREE.Object3D[]>
  > = new Map();
  const meshes: ICollectCollisionPartsMesh[] = [];
  const declarations: ICollectCollisionPartsDeclaration[] = [];
  const hinged: ICollectCollisionPartsHinged[] = [];
  const pending: ICollectCollisionPartsPendingItem[] = [
    { object: layer.root, anchor: layer.root, base: "", indices: "" },
  ];
  while (pending.length) {
    const { object, anchor, base, indices, assembly: outer } = pending.pop()!;
    if (!object.visible || readCollisionIntangible(object)) continue;
    const opaque: readonly IAutoMovieSceneCollision.IPart[] | undefined =
      layer.opaque?.get(object);
    if (opaque !== undefined) {
      for (const part of opaque) parts.push(part);
      continue;
    }
    const entityPath = (): string =>
      (base === "" ? "scene" : base) + (indices === "" ? "" : `.${indices}`);
    const jointed: AutoMovieRenderCollisionSource.IJointedBody | undefined =
      readCollisionJointedBody(object);
    if (jointed !== undefined)
      declarations.push({ root: object, path: entityPath(), jointed });
    // A built rigid model owns the internal pairs of each group of its parts
    // that moved together since build (all of them when none moved); nesting
    // alone never does. The first group keeps the model's path, so a model at
    // rest is one group as it was built.
    const grouped: readonly ReadonlySet<THREE.Object3D>[] | undefined =
      readCollisionAssemblyGroups(object);
    if (grouped !== undefined && grouped.length > 1)
      hinged.push({ root: object, groups: grouped });
    let assembly: ICollectCollisionPartsAssembly | undefined = outer;
    if (grouped !== undefined) {
      const path: string = entityPath();
      const groups: Map<THREE.Object3D, IAutoMovieSceneCollision.IGroup> =
        new Map();
      grouped.forEach(
        (members: ReadonlySet<THREE.Object3D>, k: number): void => {
          const group: IAutoMovieSceneCollision.IGroup = {
            id: k === 0 ? path : `${path}#${k}`,
            kind: "rigid-assembly",
          };
          for (const member of members) groups.set(member, group);
        },
      );
      assembly = { groups };
    }
    // A morph region piece is read with the part mesh it hangs under.
    if (isMesh(object) && !isMorphRegionMesh(object)) {
      const group: IAutoMovieSceneCollision.IGroup | undefined = assembly?.groups.get(
        object,
      );
      meshes.push({
        mesh: object,
        path: entityPath(),
        ...(group === undefined ? {} : { group }),
      });
    }
    const children: readonly THREE.Object3D[] = object.children;
    for (let i: number = children.length - 1; i >= 0; --i) {
      const child: THREE.Object3D = children[i]!;
      if (!child.visible) continue;
      if (child.name !== "") {
        const segment: string = segmentOf(anchor, child, frontiers);
        pending.push({
          object: child,
          anchor: child,
          base: base === "" ? segment : `${base}/${segment}`,
          indices: "",
          ...(assembly === undefined ? {} : { assembly }),
        });
      } else {
        pending.push({
          object: child,
          anchor,
          base,
          indices:
            indices === "" ? `children[${i}]` : `${indices}.children[${i}]`,
          ...(assembly === undefined ? {} : { assembly }),
        });
      }
    }
  }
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
  for (const { mesh, path, group } of meshes) {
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
      truncated = readCollisionCapsules(mesh, identity, capsules, budget, add);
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

  // Each jointed body by the identities of its collected parts: each part's
  // body and give, and each excluded pair both ways. A part not collected
  // (hidden, past the part allowance) has nothing to grade, and a body none of
  // whose parts was collected is not reported.
  const exclusions: Map<string, Set<string>> = new Map();
  const owners: Map<string, ICollisionPartOwner> = new Map();
  const bodies: string[] = [];
  function exclude(first: string, second: string): void {
    const set: Set<string> | undefined = exclusions.get(first);
    if (set === undefined) exclusions.set(first, new Set([second]));
    else set.add(second);
  }
  for (const { path: body, jointed } of declarations) {
    let any: boolean = false;
    for (const part of jointed.parts) {
      const id: string | undefined = identities.get(part);
      if (id === undefined) continue;
      owners.set(id, { body, give: jointed.give });
      any = true;
    }
    if (!skipExclusions)
      for (const [a, b] of jointed.exclusions) {
        const first: string | undefined = identities.get(a);
        const second: string | undefined = identities.get(b);
        if (first === undefined || second === undefined) continue;
        exclude(first, second);
        exclude(second, first);
      }
    if (any) bodies.push(body);
  }

  // A built model some of whose parts moved apart (a turned hinge): a pair of
  // two groups that touched as built stays exempt under MoveIt's default-pose rule.
  // Every other pair of two groups is checked.
  if (!skipExclusions)
    for (const { root, groups } of hinged) {
    const contacts: ReadonlySet<string> | undefined =
      readCollisionAssemblyContacts(root);
    if (contacts === undefined || contacts.size === 0) continue;
    const members: Map<string, ICollectCollisionPartsMember> = new Map();
    groups.forEach((set: ReadonlySet<THREE.Object3D>, group: number): void => {
      for (const part of set) members.set(part.uuid, { part, group });
    });
    for (const pair of contacts) {
      const [u, v] = pair.split("|");
      const a: ICollectCollisionPartsMember | undefined = members.get(u!);
      const b: ICollectCollisionPartsMember | undefined = members.get(v!);
      if (a === undefined || b === undefined || a.group === b.group) continue;
      const first: string | undefined = identities.get(a.part);
      const second: string | undefined = identities.get(b.part);
      if (first === undefined || second === undefined) continue;
      exclude(first, second);
      exclude(second, first);
    }
  }
  return {
    parts,
    surfaces,
    reasons,
    boundsDeferred,
    truncated,
    exclusions,
    owners,
    bodies,
  };
}
