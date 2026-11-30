import type { IAutoMovieSceneCollision as Collision } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderCollisionSource } from "../../AutoMovieRenderCollisionSource";
import { AutoMovieRenderInspectionPath } from "../../AutoMovieRenderInspectionPath";
import { AutoMovieRenderThreeKind } from "../../AutoMovieRenderThreeKind";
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
 * frame. A jointed body's recorded never-colliding pairs
 * (`AutoMovieRenderCollisionSource.bindExclusions`) are returned by the
 * identities of their collected parts, read once per declaring root.
 * Parameter layer: The placed layer and its source-owned identities.
 * Parameter budget: Posed-vertex allowance charged when a surface is read, and an
 * optional part allowance charged per collected part; collection stops when
 * the parts run out.
 * Returns: Parts in traversal order, posed surfaces by part, unsupported
 * reasons by part and the declared exclusions.
 */
export function collectCollisionParts(
  layer: collectCollisionParts.ILayer,
  budget: ICollectCollisionPartsBudget,
): collectCollisionParts.IResult {
  const parts: Collision.IPart[] = [];
  const surfaces: Map<string, collectCollisionParts.IPartSurface> = new Map();
  const reasons: Map<string, string> = new Map();
  const frontiers: Map<
    THREE.Object3D,
    ReadonlyMap<string, readonly THREE.Object3D[]>
  > = new Map();
  const meshes: ICollectCollisionPartsMesh[] = [];
  const declarations: ICollectCollisionPartsDeclaration[] = [];
  const pending: ICollectCollisionPartsPendingItem[] = [{ object: layer.root }];
  while (pending.length) {
    const { object, assembly: outer } = pending.pop()!;
    if (!object.visible) continue;
    const opaque: readonly Collision.IPart[] | undefined =
      layer.opaque?.get(object);
    if (opaque !== undefined) {
      for (const part of opaque) parts.push(part);
      continue;
    }
    const pairs:
      | readonly (readonly [THREE.Object3D, THREE.Object3D])[]
      | undefined = AutoMovieRenderCollisionSource.exclusions(object);
    if (pairs !== undefined) declarations.push({ root: object, pairs });
    // A built rigid model whose parts still hold their built placement owns
    // its internal pairs; nesting alone never does.
    const members: ReadonlySet<THREE.Object3D> | undefined =
      AutoMovieRenderCollisionSource.assembly(object);
    const assembly: ICollectCollisionPartsAssembly | undefined =
      members === undefined
        ? outer
        : {
            group: {
              id: AutoMovieRenderInspectionPath.entityPathOf({
                root: layer.root,
                object,
                frontiers,
              }),
              kind: "rigid-assembly",
            },
            parts: members,
          };
    if (AutoMovieRenderThreeKind.isMesh(object))
      meshes.push({
        mesh: object,
        ...(assembly?.parts.has(object) ? { group: assembly.group } : {}),
      });
    for (let i: number = object.children.length - 1; i >= 0; --i)
      pending.push({
        object: object.children[i]!,
        ...(assembly === undefined ? {} : { assembly }),
      });
  }
  const declared: Set<string> = new Set(
    parts.map((part: Collision.IPart): string => part.id),
  );
  const add: readCollisionMesh.IAdd = (
    part: Collision.IPart,
    surface?: collectCollisionParts.IPartSurface,
    reason?: string,
  ): void => {
    parts.push(part);
    if (budget.parts !== undefined) --budget.parts;
    if (surface !== undefined) surfaces.set(part.id, surface);
    if (reason !== undefined) reasons.set(part.id, reason);
  };
  let truncated: boolean = false;
  const identities: Map<THREE.Object3D, string> = new Map();
  for (const { mesh, group } of meshes) {
    if (budget.parts !== undefined && budget.parts <= 0) {
      truncated = true;
      break;
    }
    const ownership: Omit<Collision.IPart, "geometry"> | undefined =
      layer.ownership?.get(mesh);
    const identity: string =
      ownership?.id ??
      AutoMovieRenderInspectionPath.entityPathOf({
        root: layer.root,
        object: mesh,
        frontiers,
      });
    if (declared.has(identity))
      throw new Error(
        `Drawn mesh "${identity}" repeats a path its source already supplied`,
      );
    identities.set(mesh, identity);
    const cord: AutoMovieRenderCollisionSource.ICord | undefined =
      AutoMovieRenderCollisionSource.cord(mesh);
    if (cord !== undefined)
      readCollisionCord(mesh, identity, cord, budget, add);
    else if (AutoMovieRenderThreeKind.isInstancedMesh(mesh))
      readCollisionInstances(mesh, identity, budget, add);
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
  }
  if (budget.parts !== undefined && budget.parts < 0) truncated = true;

  // Each declared pair by the identities of its two collected parts, both
  // ways; a pair with a part not collected (hidden, past the part allowance
  // or not found in a clone) has nothing to exclude, and a body with no such
  // pair is not reported.
  const exclusions: Map<string, Set<string>> = new Map();
  const bodies: string[] = [];
  function exclude(first: string, second: string): void {
    const set: Set<string> | undefined = exclusions.get(first);
    if (set === undefined) exclusions.set(first, new Set([second]));
    else set.add(second);
  }
  for (const { root, pairs } of declarations) {
    let any: boolean = false;
    for (const [a, b] of pairs) {
      const first: string | undefined = identities.get(a);
      const second: string | undefined = identities.get(b);
      if (first === undefined || second === undefined) continue;
      exclude(first, second);
      exclude(second, first);
      any = true;
    }
    if (any)
      bodies.push(
        AutoMovieRenderInspectionPath.entityPathOf({
          root: layer.root,
          object: root,
          frontiers,
        }),
      );
  }
  return { parts, surfaces, reasons, truncated, exclusions, bodies };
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
    ownership?: ReadonlyMap<THREE.Object3D, Omit<Collision.IPart, "geometry">>;

    /*
     * Roots whose source already supplied placed parts. Their descendants are
     * not scanned.
     */
    opaque?: ReadonlyMap<THREE.Object3D, readonly Collision.IPart[]>;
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
  }

  /*
   * Parts, their drawn surfaces and unsupported reasons.
   */
  export interface IResult {
    /*
     * Parts in traversal order.
     */
    readonly parts: Collision.IPart[];
    /*
     * Lazy drawn surfaces by part identity.
     */
    readonly surfaces: ReadonlyMap<string, IPartSurface>;
    /*
     * Why a part has no geometry, by part identity.
     */
    readonly reasons: ReadonlyMap<string, string>;
    /*
     * Whether the part allowance ran out before every drawn object was
     * collected.
     */
    readonly truncated: boolean;
    /*
     * The parts each part never collides with, by part identity, both ways:
     * the pairs jointed bodies declared
     * (`AutoMovieRenderCollisionSource.bindExclusions`).
     */
    readonly exclusions: ReadonlyMap<string, ReadonlySet<string>>;
    /*
     * Entity paths of the visible roots whose declared exclusions name at
     * least one pair of collected parts, in traversal order.
     */
    readonly bodies: readonly string[];
  }
}

interface ICollectCollisionPartsBudget {
  posedVertices: number;
  parts?: number;
}

interface ICollectCollisionPartsDeclaration {
  root: THREE.Object3D;
  pairs: readonly (readonly [THREE.Object3D, THREE.Object3D])[];
}

interface ICollectCollisionPartsMesh {
  mesh: THREE.Mesh;
  group?: Collision.IGroup;
}

interface ICollectCollisionPartsPendingItemAssembly {
  group: Collision.IGroup;
  parts: ReadonlySet<THREE.Object3D>;
}

interface ICollectCollisionPartsAssembly {
  group: Collision.IGroup;
  parts: ReadonlySet<THREE.Object3D>;
}

interface ICollectCollisionPartsPendingItem {
  object: THREE.Object3D;
  assembly?: ICollectCollisionPartsPendingItemAssembly;
}
