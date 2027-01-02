import type { IAutoMovieSceneCollision } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { segmentOf } from "../inspection-identity/segmentOf";
import { isMorphRegionMesh } from "../scene-assembly/isMorphRegionMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { ICollisionPartLayer } from "./ICollisionPartLayer";
import type { ICollisionSceneAssembly } from "./ICollisionSceneAssembly";
import type { ICollisionSceneDeclaration } from "./ICollisionSceneDeclaration";
import type { ICollisionSceneMesh } from "./ICollisionSceneMesh";
import type { ICollisionSceneWalk } from "./ICollisionSceneWalk";
import { readCollisionAssemblyGroups } from "./readCollisionAssemblyGroups";
import { readCollisionIntangible } from "./readCollisionIntangible";
import { readCollisionJointedBody } from "./readCollisionJointedBody";

/**
 * Walk the visible objects of a placed scene and find what collides.
 *
 * A subtree recorded as no solid is not entered, nor one that the scene's owner
 * replaces by parts of its own. A mesh is named by its entity path: the named
 * objects above it, then the child indices below the last of them.
 *
 * @param root The placed scene. Its world matrices are up to date.
 * @param opaque Subtrees that the scene's owner replaces, with their parts.
 * @param visit Told each object that decides what the walk finds: every one it
 *   reaches, with whether its subtree is left out, and every hidden child.
 */
export function walkCollisionScene(
  root: THREE.Object3D,
  opaque: ICollisionPartLayer["opaque"],
  visit?: (object: THREE.Object3D, excluded: boolean) => void,
): ICollisionSceneWalk {
  const parts: IAutoMovieSceneCollision.IPart[] = [];
  const meshes: ICollisionSceneMesh[] = [];
  const declarations: ICollisionSceneDeclaration[] = [];
  const assemblies: ICollisionSceneAssembly[] = [];
  const ordinals = new Map<THREE.Object3D, number>();
  const frontiers: Map<
    THREE.Object3D,
    ReadonlyMap<string, readonly THREE.Object3D[]>
  > = new Map();
  const pending: IPendingObject[] = [
    { object: root, anchor: root, base: "", indices: "", groups: undefined },
  ];
  while (pending.length > 0) {
    const { object, anchor, base, indices, groups: outer } = pending.pop()!;
    const replaced: readonly IAutoMovieSceneCollision.IPart[] | undefined =
      opaque?.get(object);
    const intangible: boolean = readCollisionIntangible(object);
    visit?.(object, intangible || replaced !== undefined);
    if (!object.visible || intangible) continue;
    if (replaced !== undefined) {
      for (const part of replaced) parts.push(part);
      continue;
    }
    const entityPath = (): string =>
      (base === "" ? "scene" : base) + (indices === "" ? "" : `.${indices}`);
    const jointed: AutoMovieRenderCollisionSource.IJointedBody | undefined =
      readCollisionJointedBody(object);
    if (jointed !== undefined)
      declarations.push({ path: entityPath(), jointed });

    // A built rigid model owns the internal pairs of each group of its parts
    // that moved together since build (all of them when none moved); nesting
    // alone never does.
    const grouped: readonly ReadonlySet<THREE.Object3D>[] | undefined =
      readCollisionAssemblyGroups(object);
    let groups: PartGroups | undefined = outer;
    if (grouped !== undefined) {
      assemblies.push({ root: object, groups: grouped });
      groups = nameGroups(entityPath(), grouped);
    } else if (jointed?.links !== undefined)
      // The parts of one link of a rig stand as still to one another.
      groups = nameGroups(entityPath(), jointed.links);

    // A morph region piece is read with the part mesh it hangs under.
    if (isMesh(object) && !isMorphRegionMesh(object)) {
      const group: IAutoMovieSceneCollision.IGroup | undefined =
        groups?.get(object);
      meshes.push({
        mesh: object,
        path: entityPath(),
        ...(group === undefined ? {} : { group }),
      });
    }

    const children: readonly THREE.Object3D[] = object.children;
    for (let i: number = children.length - 1; i >= 0; --i) {
      const child: THREE.Object3D = children[i]!;
      if (!child.visible) {
        visit?.(child, false);
        continue;
      }
      if (child.name !== "") {
        const segment: string = segmentOf(anchor, child, frontiers, ordinals);
        pending.push({
          object: child,
          anchor: child,
          base: base === "" ? segment : `${base}/${segment}`,
          indices: "",
          groups,
        });
      } else
        pending.push({
          object: child,
          anchor,
          base,
          indices:
            indices === "" ? `children[${i}]` : `${indices}.children[${i}]`,
          groups,
        });
    }
  }
  return { parts, meshes, declarations, assemblies };
}

/** The rigid group of each part of the nearest built model. */
type PartGroups = ReadonlyMap<THREE.Object3D, IAutoMovieSceneCollision.IGroup>;

/** An object that waits for the walk, with the names above it. */
interface IPendingObject {
  readonly object: THREE.Object3D;
  /** The nearest named object, itself included. */
  readonly anchor: THREE.Object3D;
  /** The entity path of the anchor. */
  readonly base: string;
  /** The child indices from the anchor down. */
  readonly indices: string;
  readonly groups: PartGroups | undefined;
}

/**
 * Name the groups of a model. The first keeps the path of the model, so a model
 * at rest is one group as it was built.
 */
function nameGroups(
  path: string,
  grouped: readonly Iterable<THREE.Object3D>[],
): PartGroups {
  const groups: Map<THREE.Object3D, IAutoMovieSceneCollision.IGroup> =
    new Map();
  grouped.forEach((members: Iterable<THREE.Object3D>, k: number): void => {
    const group: IAutoMovieSceneCollision.IGroup = {
      id: k === 0 ? path : `${path}#${k}`,
      kind: "rigid-assembly",
    };
    for (const member of members) groups.set(member, group);
  });
  return groups;
}
