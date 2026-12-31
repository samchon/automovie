import { AutoMovieGeometryText } from "@automovie/geometry";
import type { IAutoMovieSceneCollision } from "@automovie/interface";
import { AutoMoviePhysicsBoxTree } from "@automovie/physics";
import * as THREE from "three";

import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { ASSEMBLY } from "./ASSEMBLY";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ICollisionPartLayer } from "./ICollisionPartLayer";
import type { ICollisionSceneWalk } from "./ICollisionSceneWalk";
import type { IPersistentAssemblyEntry } from "./IPersistentAssemblyEntry";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import type { IPersistentBroadphasePair } from "./IPersistentBroadphasePair";
import type { IPersistentCollisionBatch } from "./IPersistentCollisionBatch";
import type { IPersistentCollisionWorld } from "./IPersistentCollisionWorld";
import type { IPersistentSceneNode } from "./IPersistentSceneNode";
import { JOINTED } from "./JOINTED";
import { collisionGroupKey } from "./collisionGroupKey";
import { excludeCollisionPair } from "./excludeCollisionPair";
import { listCollisionExclusions } from "./listCollisionExclusions";
import { listCollisionOwners } from "./listCollisionOwners";
import { listProxyCoverage } from "./listProxyCoverage";
import { pairCollisionProxies } from "./pairCollisionProxies";
import { placeCollectedProxy } from "./placeCollectedProxy";
import { placePersistentProxyGeometry } from "./placePersistentProxyGeometry";
import { queueCollisionPairs } from "./queueCollisionPairs";
import { readBoundCollisionCapsules } from "./readBoundCollisionCapsules";
import { syncCollisionBatch } from "./syncCollisionBatch";
import { walkCollisionScene } from "./walkCollisionScene";
import { writeAssemblyPlacement } from "./writeAssemblyPlacement";

/**
 * Build a persistent collision world from a placed scene root.
 *
 * Walks the scene once and records every object that decides what the walk
 * finds, takes every member of a batch and every solid that encloses a mesh as a
 * part of its own, resolves the excluded pairs into dense integer indices, and
 * finds the pairs of parts whose bounds meet.
 */
export function createPersistentCollisionWorld(
  root: THREE.Object3D,
  readings: ICollisionGeometryReadings,
  opaque?: ICollisionPartLayer["opaque"],
): IPersistentCollisionWorld {
  const nodes: IPersistentSceneNode[] = [];
  const walk: ICollisionSceneWalk = walkCollisionScene(
    root,
    opaque,
    (object: THREE.Object3D, excluded: boolean): void => {
      const entered: boolean = object.visible && !excluded;
      nodes.push({
        object,
        excluded,
        visible: object.visible,
        name: object.name,
        childCount: entered ? object.children.length : 0,
        children: entered ? [...object.children] : [],
        assemblyRecord: object.userData[ASSEMBLY],
        jointedRecord: object.userData[JOINTED],
      });
    },
  );

  const tree: AutoMoviePhysicsBoxTree.ITree = AutoMoviePhysicsBoxTree.prepare();
  const proxies: IPersistentBodyProxy[] = [];
  const proxyByMesh: Map<THREE.Object3D, IPersistentBodyProxy> = new Map();

  const groupKeys: Set<string> = new Set();
  const internalGroupMap: Map<string, IAutoMovieSceneCollision.IGroup> =
    new Map();

  const batches: IPersistentCollisionBatch[] = [];
  const batchPaths: Map<THREE.Object3D, string> = new Map();
  function addProxy(
    mesh: THREE.Mesh,
    id: string,
    group: IAutoMovieSceneCollision.IGroup | undefined,
    batch: IPersistentCollisionBatch | undefined,
  ): IPersistentBodyProxy {
    const gKey: string = collisionGroupKey(group);
    // A part alone in its group has no pair inside it that the check leaves out.
    if (group !== undefined)
      if (!groupKeys.has(gKey)) groupKeys.add(gKey);
      else if (!internalGroupMap.has(gKey))
        internalGroupMap.set(gKey, { ...group });
    const proxy: IPersistentBodyProxy = {
      index: proxies.length,
      mesh,
      id,
      isPosed: false,
      skinKey: [],
      batch,
      group,
      groupKey: gKey,
      excludedIndices: new Set(),
      geometry: mesh.geometry,
      material: mesh.material,
      unread: undefined,
      rigid: undefined,
      worldElements: new Float64Array(16),
      part: { id, geometry: null },
      surface: undefined,
      reason: undefined,
      bounds: new Float64Array(6),
      bounded: false,
      pairs: new Map(),
    };
    proxies.push(proxy);
    return proxy;
  }
  for (const entry of walk.meshes) {
    const capsules: boolean = readBoundCollisionCapsules(entry.mesh) !==
      undefined;
    if (!capsules && !isInstancedMesh(entry.mesh)) {
      const proxy: IPersistentBodyProxy = addProxy(
        entry.mesh,
        entry.path,
        entry.group,
        undefined,
      );
      placePersistentProxyGeometry(proxy, readings);
      proxyByMesh.set(entry.mesh, proxy);
      continue;
    }
    const batch: IPersistentCollisionBatch = {
      mesh: entry.mesh,
      path: entry.path,
      capsules,
      members: new Map(),
      fresh: new Map(),
      shared: null,
      placements: new Float64Array(0),
      drawn: [],
    };
    syncCollisionBatch(batch, readings);
    for (const [id, read] of batch.fresh) {
      const proxy: IPersistentBodyProxy = addProxy(
        entry.mesh,
        id,
        read.part.group,
        batch,
      );
      placeCollectedProxy(proxy, read);
      batch.members.set(id, proxy);
    }
    batches.push(batch);
    batchPaths.set(entry.mesh, entry.path);
  }

  const exclusions: Map<string, Set<string>> = new Map();
  for (const [first, second] of listCollisionExclusions(walk)) {
    const a: IPersistentBodyProxy | undefined = proxyByMesh.get(first);
    const b: IPersistentBodyProxy | undefined = proxyByMesh.get(second);
    if (a === undefined || b === undefined) continue;
    a.excludedIndices.add(b.index);
    b.excludedIndices.add(a.index);
    excludeCollisionPair(exclusions, a.id, b.id);
  }

  const assemblies: IPersistentAssemblyEntry[] = walk.assemblies.map(
    ({ root: model, groups }): IPersistentAssemblyEntry => {
      const parts: readonly THREE.Object3D[] = groups.flatMap(
        (group: ReadonlySet<THREE.Object3D>): THREE.Object3D[] => [...group],
      );
      const entry: IPersistentAssemblyEntry = {
        root: model,
        groups,
        parts,
        elements: new Float64Array((parts.length + 1) * 16),
      };
      writeAssemblyPlacement(entry);
      return entry;
    },
  );

  const pairCache: Map<string, IPersistentBroadphasePair> = new Map();
  const dirtyPairs: Set<IPersistentBroadphasePair> = new Set();
  const fresh: IPersistentBroadphasePair[] = [];
  const dirtyProxies: number[] = [];

  for (let i: number = 0; i < proxies.length; ++i) {
    const p: IPersistentBodyProxy = proxies[i]!;
    dirtyProxies.push(i);
    if (!p.bounded) continue;
    // The tree holds only the proxies before this one, so each pair is visited once.
    tree.visit(p.bounds, (other: number): void =>
      pairCollisionProxies(pairCache, fresh, p, proxies[other]!),
    );
    tree.put(i, p.bounds);
  }
  queueCollisionPairs(dirtyPairs, fresh);

  const internalGroups: IAutoMovieSceneCollision.IGroup[] = [
    ...internalGroupMap.values(),
  ].sort(
    (
      a: IAutoMovieSceneCollision.IGroup,
      b: IAutoMovieSceneCollision.IGroup,
    ): number =>
      AutoMovieGeometryText.compareCodeUnits(a.id, b.id) ||
      AutoMovieGeometryText.compareCodeUnits(a.kind, b.kind),
  );

  return {
    root,
    readings,
    nodes,
    proxies,
    batches,
    assemblies,
    ...listCollisionOwners(
      walk.declarations,
      (part: THREE.Object3D): string | undefined =>
        proxyByMesh.get(part)?.id ?? batchPaths.get(part),
    ),
    exclusions,
    ...listProxyCoverage(proxies),
    internalGroups,
    tree,
    pairCache,
    dirtyProxies,
    dirtyPairs,
    reported: new Set(),
    windows: new Map(),
  };
}
