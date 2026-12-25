import { AutoMovieGeometryText } from "@automovie/geometry";
import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { ASSEMBLY } from "./ASSEMBLY";
import type { IBoundAssemblyPart } from "./IBoundAssemblyPart";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ICollisionPartLayer } from "./ICollisionPartLayer";
import type { ICollisionSceneWalk } from "./ICollisionSceneWalk";
import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";
import type { IPersistentAssemblyEntry } from "./IPersistentAssemblyEntry";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import type { IPersistentBroadphasePair } from "./IPersistentBroadphasePair";
import type { IPersistentCollisionBatch } from "./IPersistentCollisionBatch";
import type { IPersistentCollisionWorld } from "./IPersistentCollisionWorld";
import type { IPersistentSceneNode } from "./IPersistentSceneNode";
import { JOINTED } from "./JOINTED";
import { collisionGroupKey } from "./collisionGroupKey";
import { createDynamicAabbTree } from "./createDynamicAabbTree";
import { excludeCollisionPair } from "./excludeCollisionPair";
import { listCollisionExclusions } from "./listCollisionExclusions";
import { listCollisionOwners } from "./listCollisionOwners";
import { listProxyCoverage } from "./listProxyCoverage";
import { pairCollisionProxies } from "./pairCollisionProxies";
import { placeCollectedProxy } from "./placeCollectedProxy";
import { placeMovingProxyLeaf } from "./placeMovingProxyLeaf";
import { placePersistentProxyGeometry } from "./placePersistentProxyGeometry";
import { queryDynamicAabbTree } from "./queryDynamicAabbTree";
import { readBoundAssemblyParts } from "./readBoundAssemblyParts";
import { readBoundCollisionCapsules } from "./readBoundCollisionCapsules";
import { syncCollisionBatch } from "./syncCollisionBatch";
import { walkCollisionScene } from "./walkCollisionScene";

/**
 * Build a persistent layered broadphase world from a placed scene root.
 *
 * Walks the scene once and records every object that decides what the walk
 * finds, takes every member of a batch and every solid that encloses a mesh as a
 * part of its own, resolves the excluded pairs into dense integer indices,
 * inserts all bounded bodies into the `DYNAMIC_SET` AABB tree (`btDbvtBroadphase`, Bullet3
 * `d3afe76132fc`, zlib), and populates the initial `OverlappingPairCache`.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the broadphase of two
 * trees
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

  const dynamicTree: IDynamicAabbTree = createDynamicAabbTree();
  const fixedTree: IDynamicAabbTree = createDynamicAabbTree();
  const proxies: IPersistentBodyProxy[] = [];
  const proxyByMesh: Map<THREE.Object3D, IPersistentBodyProxy> = new Map();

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
    if (group !== undefined && !internalGroupMap.has(gKey))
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
      padMinX: 0,
      padMinY: 0,
      padMinZ: 0,
      padMaxX: 0,
      padMaxY: 0,
      padMaxZ: 0,
      margin: 0,
      bounded: false,
      leaf: null,
      stage: 0,
      pairs: new Map(),
    };
    proxies.push(proxy);
    return proxy;
  }
  for (const entry of walk.meshes) {
    const capsules: boolean = readBoundCollisionCapsules(entry.mesh) !== undefined;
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
      const bound: readonly IBoundAssemblyPart[] | undefined =
        readBoundAssemblyParts(model, model.userData[ASSEMBLY]);
      const memberElements: Float64Array = new Float64Array(
        (bound?.length ?? 0) * 16,
      );
      bound?.forEach(({ part }: IBoundAssemblyPart, i: number): void =>
        memberElements.set(part.matrixWorld.elements, i * 16),
      );
      return {
        root: model,
        bound,
        rootElements: new Float64Array(model.matrixWorld.elements),
        memberElements,
        hinged: groups.length > 1,
      };
    },
  );

  const pairCache: Map<string, IPersistentBroadphasePair> = new Map();
  const dirtyPairs: Set<IPersistentBroadphasePair> = new Set();
  const queryStack: IDynamicAabbNode[] = [];
  const dirtyProxies: number[] = [];

  for (let i: number = 0; i < proxies.length; ++i) {
    const p: IPersistentBodyProxy = proxies[i]!;
    dirtyProxies.push(i);
    if (!p.bounded) continue;
    // Query existing inserted proxies before inserting `p` to visit each pair once.
    queryDynamicAabbTree(
      dynamicTree,
      p.padMinX,
      p.padMinY,
      p.padMinZ,
      p.padMaxX,
      p.padMaxY,
      p.padMaxZ,
      queryStack,
      (otherIdx: number): void => {
        pairCollisionProxies({ pairCache, dirtyPairs }, p, proxies[otherIdx]!);
      },
    );
    placeMovingProxyLeaf(dynamicTree, p, null);
  }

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
    dynamicTree,
    fixedTree,
    pairCache,
    queryStack,
    dirtyProxies,
    dirtyPairs,
  };
}
