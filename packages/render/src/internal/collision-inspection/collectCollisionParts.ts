import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import { AutoMovieRenderInspectionPath } from "../../scene/AutoMovieRenderInspectionPath";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import { readCollisionCord } from "./readCollisionCord";
import { readCollisionInstances } from "./readCollisionInstances";
import { readCollisionMesh } from "./readCollisionMesh";

/*
 * Read every visible drawn object of one placed layer as collision parts.
 *
 * Plain stock boxes become exact displayed solids. A closed stock mesh, a stock
 * skin and every drawn member of an instanced batch become conservative world
 * envelopes with a lazily posed surface. A cord becomes enclosing capsules
 * around its solver segments, with its drawn tube as the surface. Open surfaces
 * and custom vertex programs remain unsupported with a reason. Each mesh is
 * named by its unique entity path, so identities stay the same from frame to
 * frame. A jointed body's record (`AutoMovieRenderCollisionSource.bindJointedBody`)
 * is returned by the identities of its collected parts, read once per
 * declaring root: each part's body and give, and the never-colliding pairs. A
 * built model whose parts moved apart since build adds the pairs of its rigid
 * groups that touched as built (`AutoMovieRenderCollisionSource.assemblyContacts`).
 * Parameter layer: The placed layer and its source-owned identities.
 * Parameter budget: Posed vertices for exact skin bounds and surfaces, and an
 * optional part allowance charged per collected part.
 * Returns: Parts, their surfaces and coverage, and the declared exclusions.
 */
export function collectCollisionParts(
  layer: collectCollisionParts.ILayer,
  budget: ICollectCollisionPartsBudget,
): collectCollisionParts.IResult {
  const parts: IAutoMovieSceneCollision.IPart[] = [];
  const surfaces: Map<string, collectCollisionParts.IPartSurface> = new Map();
  const reasons: Map<string, string> = new Map();
  const frontiers: Map<
    THREE.Object3D,
    ReadonlyMap<string, readonly THREE.Object3D[]>
  > = new Map();
  const meshes: ICollectCollisionPartsMesh[] = [];
  const declarations: ICollectCollisionPartsDeclaration[] = [];
  const hinged: ICollectCollisionPartsHinged[] = [];
  const pending: ICollectCollisionPartsPendingItem[] = [{ object: layer.root }];
  while (pending.length) {
    const { object, assembly: outer } = pending.pop()!;
    if (!object.visible) continue;
    const opaque: readonly IAutoMovieSceneCollision.IPart[] | undefined =
      layer.opaque?.get(object);
    if (opaque !== undefined) {
      for (const part of opaque) parts.push(part);
      continue;
    }
    const jointed: AutoMovieRenderCollisionSource.IJointedBody | undefined =
      AutoMovieRenderCollisionSource.jointedBody(object);
    if (jointed !== undefined) declarations.push({ root: object, jointed });
    // A built rigid model owns the internal pairs of each group of its parts
    // that moved together since build (all of them when none moved); nesting
    // alone never does. The first group keeps the model's path, so a model at
    // rest is one group as it was built.
    const grouped: readonly ReadonlySet<THREE.Object3D>[] | undefined =
      AutoMovieRenderCollisionSource.assemblyGroups(object);
    if (grouped !== undefined && grouped.length > 1)
      hinged.push({ root: object, groups: grouped });
    let assembly: ICollectCollisionPartsAssembly | undefined = outer;
    if (grouped !== undefined) {
      const path: string = AutoMovieRenderInspectionPath.entityPathOf({
        root: layer.root,
        object,
        frontiers,
      });
      const groups: Map<THREE.Object3D, IAutoMovieSceneCollision.IGroup> = new Map();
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
    if (AutoMovieRenderThreeKind.isMesh(object)) {
      const group: IAutoMovieSceneCollision.IGroup | undefined = assembly?.groups.get(
        object,
      );
      meshes.push({ mesh: object, ...(group === undefined ? {} : { group }) });
    }
    for (let i: number = object.children.length - 1; i >= 0; --i)
      pending.push({
        object: object.children[i]!,
        ...(assembly === undefined ? {} : { assembly }),
      });
  }
  const declared: Set<string> = new Set(
    parts.map((part: IAutoMovieSceneCollision.IPart): string => part.id),
  );
  let boundsDeferred: boolean = false;
  const add: readCollisionMesh.IAdd = (
    part: IAutoMovieSceneCollision.IPart,
    surface?: collectCollisionParts.IPartSurface,
    reason?: string,
  ): void => {
    parts.push(part);
    if (budget.parts !== undefined) --budget.parts;
    if (surface !== undefined) surfaces.set(part.id, surface);
    if (reason !== undefined) {
      reasons.set(part.id, reason);
      if (reason === readCollisionMesh.BOUND_BUDGET_REASON)
        boundsDeferred = true;
    }
  };
  let truncated: boolean = false;
  const identities: Map<THREE.Object3D, string> = new Map();
  for (const { mesh, group } of meshes) {
    const cord: AutoMovieRenderCollisionSource.ICord | undefined =
      AutoMovieRenderCollisionSource.cord(mesh);
    const instances: THREE.InstancedMesh | undefined =
      cord === undefined && AutoMovieRenderThreeKind.isInstancedMesh(mesh)
        ? mesh
        : undefined;
    const exhausted: boolean = budget.parts !== undefined && budget.parts <= 0;
    // An ordinary mesh always reports a part. A batch or cord may have none.
    if (exhausted && cord === undefined && instances === undefined) {
      truncated = true;
      break;
    }
    const ownership: Omit<IAutoMovieSceneCollision.IPart, "geometry"> | undefined =
      layer.ownership?.get(mesh);
    const identity: string =
      ownership?.id ??
      AutoMovieRenderInspectionPath.entityPathOf({
        root: layer.root,
        object: mesh,
        frontiers,
      });
    if (!exhausted) {
      if (declared.has(identity))
        throw new Error(
          `Drawn mesh "${identity}" repeats a path its source already supplied`,
        );
      identities.set(mesh, identity);
    }
    if (cord !== undefined)
      truncated = readCollisionCord(mesh, identity, cord, budget, add);
    else if (instances !== undefined)
      truncated = readCollisionInstances(instances, identity, budget, add);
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
      );
    if (truncated) break;
  }
  if (budget.parts !== undefined && budget.parts < 0) truncated = true;

  // Each jointed body by the identities of its collected parts: each part's
  // body and give, and each excluded pair both ways. A part not collected
  // (hidden, past the part allowance) has nothing to grade, and a body none of
  // whose parts was collected is not reported.
  const exclusions: Map<string, Set<string>> = new Map();
  const owners: Map<string, collectCollisionParts.IOwner> = new Map();
  const bodies: string[] = [];
  function exclude(first: string, second: string): void {
    const set: Set<string> | undefined = exclusions.get(first);
    if (set === undefined) exclusions.set(first, new Set([second]));
    else set.add(second);
  }
  for (const { root, jointed } of declarations) {
    const body: string = AutoMovieRenderInspectionPath.entityPathOf({
      root: layer.root,
      object: root,
      frontiers,
    });
    let any: boolean = false;
    for (const part of jointed.parts) {
      const id: string | undefined = identities.get(part);
      if (id === undefined) continue;
      owners.set(id, { body, give: jointed.give });
      any = true;
    }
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
  for (const { root, groups } of hinged) {
    const contacts: ReadonlySet<string> | undefined =
      AutoMovieRenderCollisionSource.assemblyContacts(root);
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

/*
 * The layer read by the collector and the surfaces and reasons it returns.
 */
export namespace collectCollisionParts {
  /*
   * One source-owned layer, after its exact placement and world-matrix update.
   */
  export interface ILayer {
    /*
     * Placed root whose visible descendants are drawn.
     */
    root: THREE.Object3D;

    /*
     * Named identities and exemptions given by a model or formation owner.
     */
    ownership?: ReadonlyMap<THREE.Object3D, Omit<IAutoMovieSceneCollision.IPart, "geometry">>;

    /*
     * Roots whose source already supplied placed parts. Their descendants are
     * not scanned.
     */
    opaque?: ReadonlyMap<THREE.Object3D, readonly IAutoMovieSceneCollision.IPart[]>;
  }

  /*
   * Drawn world surface of one part.
   */
  export interface ISurface {
    /*
     * World vertex positions by vertex index.
     */
    readonly values: readonly THREE.Vector3[];

    /*
     * Drawn nondegenerate triangles as vertex index triples.
     */
    readonly triangles: Uint32Array;

    /*
     * Distinct vertex indices used by the drawn triangles.
     */
    readonly drawn: Uint32Array;

    /*
     * Pose error of each position in world metres.
     */
    readonly error: number;

    /*
     * Whether every drawn edge is traversed equally in both directions, so the
     * surface bounds a solid.
     */
    readonly closed: boolean;

    /*
     * World bounds of the drawn vertices.
     */
    readonly bounds: THREE.Box3;

    /*
     * The skin joint that dominates a vertex, for joint-scoped allowances.
     * Omitted for unskinned surfaces.
     */
    readonly label?: (vertex: number) => string | undefined;
  }

  /*
   * One lazy surface read: posed, unsupported, or out of vertex budget.
   */
  export type ISurfaceRead =
    | IPosedSurface
    | IUnsupportedSurface
    | IExhaustedSurface;

  /*
   * A surface posed at the current placement.
   */
  export interface IPosedSurface {
    readonly success: true;
    readonly surface: ISurface;
  }

  /*
   * A surface the collector cannot pose, so a search over it is incomplete.
   */
  export interface IUnsupportedSurface {
    readonly success: false;
    readonly type: "incomplete";
  }

  /*
   * A surface whose vertices exceed the remaining posing allowance.
   */
  export interface IExhaustedSurface {
    readonly success: false;
    readonly type: "budget";
  }

  /*
   * A lazily posed surface and the part of it a collision part owns.
   */
  export interface IPartSurface {
    /*
     * The posed surface, an unsupported surface, or exhausted work when its
     * vertices exceed the remaining allowance.
     */
    read(): ISurfaceRead;

    /*
     * Whether a world point of the surface belongs to this part. Omitted for a
     * whole surface.
     */
    owns?: (point: THREE.Vector3) => boolean;

    /*
     * True when `read` poses the surface from the placement taken at
     * collection (a rigid mesh's world matrix), so a read after the scene has
     * been placed at another instant reads the collected one. Absent, `read`
     * reads the live scene, which must stand at the collected instant.
     */
    snapshot?: true;
  }

  /*
   * Parts, their drawn surfaces and collection coverage.
   */
  export interface IResult {
    /*
     * Parts in traversal order.
     */
    readonly parts: IAutoMovieSceneCollision.IPart[];
    /*
     * Lazy drawn surfaces by part identity.
     */
    readonly surfaces: ReadonlyMap<string, IPartSurface>;
    /*
     * Why a part has no geometry, by part identity.
     */
    readonly reasons: ReadonlyMap<string, string>;
    /*
     * Whether the posed-vertex allowance prevented bounding an eligible skin.
     */
    readonly boundsDeferred: boolean;
    /*
     * Whether the part allowance prevented collecting an eligible part.
     */
    readonly truncated: boolean;
    /*
     * The parts each part never collides with, by part identity, both ways:
     * the pairs jointed bodies declared
     * (`AutoMovieRenderCollisionSource.bindJointedBody`).
     */
    readonly exclusions: ReadonlyMap<string, ReadonlySet<string>>;
    /*
     * The jointed body each collected part belongs to and its give, by part
     * identity.
     */
    readonly owners: ReadonlyMap<string, IOwner>;
    /*
     * Entity paths of the visible roots of jointed bodies with at least one
     * collected part, in traversal order.
     */
    readonly bodies: readonly string[];
  }

  /*
   * The jointed body a collected part belongs to.
   */
  export interface IOwner {
    /*
     * The body root's entity path.
     */
    readonly body: string;
    /*
     * How far, metres, two of the body's parts may pass into each other and
     * still rest in contact.
     */
    readonly give: number;
  }

  /*
   * The give two collected parts share: their body's, when one jointed body
   * owns both, else zero.
   * Parameter result: The collection.
   * Parameter first: One part's identity.
   * Parameter second: The other's.
   * Returns: Metres.
   */
  export function give(result: IResult, first: string, second: string): number {
    const a: IOwner | undefined = result.owners.get(first);
    const b: IOwner | undefined = result.owners.get(second);
    return a !== undefined && b !== undefined && a.body === b.body ? a.give : 0;
  }
}

interface ICollectCollisionPartsBudget {
  posedVertices: number;
  parts?: number;
}

interface ICollectCollisionPartsDeclaration {
  root: THREE.Object3D;
  jointed: AutoMovieRenderCollisionSource.IJointedBody;
}

interface ICollectCollisionPartsMesh {
  mesh: THREE.Mesh;
  group?: IAutoMovieSceneCollision.IGroup;
}

/*
 * A built model some of whose parts moved apart since build, and its parts'
 * rigid groups (`AutoMovieRenderCollisionSource.assemblyGroups`).
 */
interface ICollectCollisionPartsHinged {
  root: THREE.Object3D;
  groups: readonly ReadonlySet<THREE.Object3D>[];
}

/*
 * One part of a hinged model and the index of its rigid group.
 */
interface ICollectCollisionPartsMember {
  part: THREE.Object3D;
  group: number;
}

interface ICollectCollisionPartsPendingItemAssembly {
  groups: ReadonlyMap<THREE.Object3D, IAutoMovieSceneCollision.IGroup>;
}

interface ICollectCollisionPartsAssembly {
  groups: ReadonlyMap<THREE.Object3D, IAutoMovieSceneCollision.IGroup>;
}

interface ICollectCollisionPartsPendingItem {
  object: THREE.Object3D;
  assembly?: ICollectCollisionPartsPendingItemAssembly;
}
