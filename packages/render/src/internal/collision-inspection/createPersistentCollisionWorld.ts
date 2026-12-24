import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { segmentOf } from "../inspection-identity/segmentOf";
import { isMorphRegionMesh } from "../scene-assembly/isMorphRegionMesh";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { ASSEMBLY } from "./ASSEMBLY";
import type { IAssemblyPart } from "./IAssemblyPart";
import type { IBoundAssemblyPart } from "./IBoundAssemblyPart";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ICollisionPartLayer } from "./ICollisionPartLayer";
import type { ICollisionPartOwner } from "./ICollisionPartOwner";
import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";
import type { IJointedRecord } from "./IJointedRecord";
import type { IPersistentAssemblyEntry } from "./IPersistentAssemblyEntry";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import type { IPersistentBroadphasePair } from "./IPersistentBroadphasePair";
import type { IPersistentCollisionBatch } from "./IPersistentCollisionBatch";
import type { IPersistentCollisionWorld } from "./IPersistentCollisionWorld";
import type { IPersistentSceneNode } from "./IPersistentSceneNode";
import { JOINTED } from "./JOINTED";
import { collisionGroupKey } from "./collisionGroupKey";
import { compareCodeUnits } from "./compareCodeUnits";
import { createDynamicAabbTree } from "./createDynamicAabbTree";
import { placeCollectedProxy } from "./placeCollectedProxy";
import { placeMovingProxyLeaf } from "./placeMovingProxyLeaf";
import { placePersistentProxyGeometry } from "./placePersistentProxyGeometry";
import { queryDynamicAabbTree } from "./queryDynamicAabbTree";
import { readBoundAssemblyParts } from "./readBoundAssemblyParts";
import { readBoundCollisionCord } from "./readBoundCollisionCord";
import { readCollisionAssemblyContacts } from "./readCollisionAssemblyContacts";
import { readCollisionAssemblyGroups } from "./readCollisionAssemblyGroups";
import { readCollisionIntangible } from "./readCollisionIntangible";
import { readCollisionJointedBody } from "./readCollisionJointedBody";
import { syncCollisionBatch } from "./syncCollisionBatch";

/**
 * Build a persistent layered broadphase world from a placed scene root.
 *
 * Indexes the scene graph once in DFS traversal order, skipping every subtree
 * recorded as no solid, takes every member of a batch and every segment of a
 * cord as a part of its own, resolves rigid-assembly groups and jointed-body exclusions into dense integer indices, inserts all
 * bounded bodies into the `DYNAMIC_SET` AABB tree (`btDbvtBroadphase`, Bullet3
 * `d3afe76132fc`, zlib), and populates the initial `OverlappingPairCache`.
 */
export function createPersistentCollisionWorld(
  root: THREE.Object3D,
  layerId: string,
  readings: ICollisionGeometryReadings,
  opaque?: ICollisionPartLayer["opaque"],
): IPersistentCollisionWorld {
  const nodes: IPersistentSceneNode[] = [];
  const frontiers: Map<
    THREE.Object3D,
    ReadonlyMap<string, readonly THREE.Object3D[]>
  > = new Map();
  const meshEntries: {
    readonly mesh: THREE.Mesh;
    readonly path: string;
    readonly group: IAutoMovieSceneCollision.IGroup | undefined;
  }[] = [];
  const assemblySpecs: {
    readonly root: THREE.Object3D;
    readonly path: string;
    readonly record: readonly IAssemblyPart[];
    readonly bound: readonly IBoundAssemblyPart[] | undefined;
    readonly grouped: readonly ReadonlySet<THREE.Object3D>[];
    readonly groupsByObject: Map<
      THREE.Object3D,
      IAutoMovieSceneCollision.IGroup
    >;
  }[] = [];
  const declarations: {
    readonly root: THREE.Object3D;
    readonly path: string;
    readonly jointed: AutoMovieRenderCollisionSource.IJointedBody;
  }[] = [];

  interface IPendingItem {
    readonly object: THREE.Object3D;
    readonly anchor: THREE.Object3D;
    readonly base: string;
    readonly indices: string;
    readonly assemblyGroups:
      | Map<THREE.Object3D, IAutoMovieSceneCollision.IGroup>
      | undefined;
  }

  const pending: IPendingItem[] = [
    {
      object: root,
      anchor: root,
      base: "",
      indices: "",
      assemblyGroups: undefined,
    },
  ];

  while (pending.length > 0) {
    const item: IPendingItem = pending.pop()!;
    const object: THREE.Object3D = item.object;
    const assemblyRecord: readonly IAssemblyPart[] | undefined =
      object.userData[ASSEMBLY];
    const jointedRecord: IJointedRecord | undefined = object.userData[JOINTED];
    const children: readonly THREE.Object3D[] = object.children;
    const excluded: boolean = readCollisionIntangible(object) ||
      opaque?.has(object) === true;
    nodes.push({
      object,
      excluded,
      visible: object.visible,
      name: object.name,
      childCount: object.visible && !excluded ? children.length : 0,
      children: object.visible && !excluded ? [...children] : [],
      assemblyRecord,
      jointedRecord,
    });
    if (!object.visible || excluded) continue;

    const entityPath: () => string = (): string =>
      (item.base === "" ? "scene" : item.base) +
      (item.indices === "" ? "" : `.${item.indices}`);
    const jointed: AutoMovieRenderCollisionSource.IJointedBody | undefined =
      readCollisionJointedBody(object);
    if (jointed !== undefined)
      declarations.push({ root: object, path: entityPath(), jointed });

    let assemblyGroups:
      | Map<THREE.Object3D, IAutoMovieSceneCollision.IGroup>
      | undefined = item.assemblyGroups;
    const grouped: readonly ReadonlySet<THREE.Object3D>[] | undefined =
      readCollisionAssemblyGroups(object);
    if (grouped !== undefined && assemblyRecord !== undefined) {
      const path: string = entityPath();
      const map: Map<THREE.Object3D, IAutoMovieSceneCollision.IGroup> =
        new Map();
      grouped.forEach(
        (members: ReadonlySet<THREE.Object3D>, k: number): void => {
          const group: IAutoMovieSceneCollision.IGroup = {
            id: k === 0 ? path : `${path}#${k}`,
            kind: "rigid-assembly",
          };
          for (const member of members) map.set(member, group);
        },
      );
      assemblyGroups = map;
      assemblySpecs.push({
        root: object,
        path,
        record: assemblyRecord,
        bound: readBoundAssemblyParts(object, assemblyRecord),
        grouped,
        groupsByObject: map,
      });
    }

    // A morph region piece is read with the part mesh it hangs under.
    if (isMesh(object) && !isMorphRegionMesh(object))
      meshEntries.push({
        mesh: object,
        path: entityPath(),
        group: assemblyGroups?.get(object),
      });

    for (let i: number = children.length - 1; i >= 0; --i) {
      const child: THREE.Object3D = children[i]!;
      if (!child.visible) {
        nodes.push({
          object: child,
          excluded: false,
          visible: false,
          name: child.name,
          childCount: 0,
          children: [],
          assemblyRecord: child.userData[ASSEMBLY],
          jointedRecord: child.userData[JOINTED],
        });
        continue;
      }
      if (child.name !== "") {
        const segment: string = segmentOf(item.anchor, child, frontiers);
        pending.push({
          object: child,
          anchor: child,
          base: item.base === "" ? segment : `${item.base}/${segment}`,
          indices: "",
          assemblyGroups,
        });
      } else {
        pending.push({
          object: child,
          anchor: item.anchor,
          base: item.base,
          indices:
            item.indices === ""
              ? `children[${i}]`
              : `${item.indices}.children[${i}]`,
          assemblyGroups,
        });
      }
    }
  }

  const dynamicTree: IDynamicAabbTree = createDynamicAabbTree();
  const fixedTree: IDynamicAabbTree = createDynamicAabbTree();
  const proxies: IPersistentBodyProxy[] = [];
  const proxyById: Map<string, IPersistentBodyProxy> = new Map();
  const proxyByMesh: Map<THREE.Object3D, IPersistentBodyProxy> = new Map();

  const unboundedParts: string[] = [];
  const proxyParts: string[] = [];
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
      isSkinned: batch === undefined && isAutoMovieSkinnedMesh(mesh),
      skinKey: [],
      batch,
      group,
      groupKey: gKey,
      owner: undefined,
      excludedIndices: new Set(),
      geometry: mesh.geometry,
      material: mesh.material,
      stock: false,
      rigid: undefined,
      worldElements: new Float64Array(16),
      part: { id, geometry: null },
      surface: undefined,
      reason: undefined,
      shapeCollider: null,
      rawMinX: 0,
      rawMinY: 0,
      rawMinZ: 0,
      rawMaxX: 0,
      rawMaxY: 0,
      rawMaxZ: 0,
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
    proxyById.set(id, proxy);
    return proxy;
  }
  for (const entry of meshEntries) {
    const cord: boolean = readBoundCollisionCord(entry.mesh) !== undefined;
    if (!cord && !isInstancedMesh(entry.mesh)) {
      const proxy: IPersistentBodyProxy = addProxy(
        entry.mesh, entry.path, entry.group, undefined,
      );
      placePersistentProxyGeometry(proxy, readings);
      proxyByMesh.set(entry.mesh, proxy);
      continue;
    }
    const batch: IPersistentCollisionBatch = {
      mesh: entry.mesh,
      path: entry.path,
      cord,
      members: new Map(),
      fresh: new Map(),
      shared: null,
      placements: new Float64Array(0),
      drawn: [],
    };
    syncCollisionBatch(batch, readings);
    for (const [id, read] of batch.fresh) {
      const proxy: IPersistentBodyProxy = addProxy(
        entry.mesh, id, read.part.group, batch,
      );
      placeCollectedProxy(proxy, read);
      batch.members.set(id, proxy);
    }
    batches.push(batch);
    batchPaths.set(entry.mesh, entry.path);
  }
  for (const proxy of proxies) {
    if (!proxy.bounded) unboundedParts.push(proxy.id);
    if (
      proxy.part.geometry?.kind === "shape" &&
      proxy.part.geometry.basis === "proxy"
    )
      proxyParts.push(proxy.id);
  }

  const exclusions: Map<string, Set<string>> = new Map();
  const owners: Map<string, ICollisionPartOwner> = new Map();
  const bodies: string[] = [];

  function excludePair(a: IPersistentBodyProxy, b: IPersistentBodyProxy): void {
    a.excludedIndices.add(b.index);
    b.excludedIndices.add(a.index);
    let setA: Set<string> | undefined = exclusions.get(a.id);
    if (setA === undefined) exclusions.set(a.id, (setA = new Set()));
    setA.add(b.id);
    let setB: Set<string> | undefined = exclusions.get(b.id);
    if (setB === undefined) exclusions.set(b.id, (setB = new Set()));
    setB.add(a.id);
  }

  for (const { path: body, jointed } of declarations) {
    let any: boolean = false;
    for (const part of jointed.parts) {
      const proxy: IPersistentBodyProxy | undefined = proxyByMesh.get(part);
      const id: string | undefined = proxy?.id ?? batchPaths.get(part);
      if (id === undefined) continue;
      const owner: ICollisionPartOwner = { body, give: jointed.give };
      if (proxy !== undefined) proxy.owner = owner;
      owners.set(id, owner);
      any = true;
    }
    for (const [a, b] of jointed.exclusions) {
      const pa: IPersistentBodyProxy | undefined = proxyByMesh.get(a);
      const pb: IPersistentBodyProxy | undefined = proxyByMesh.get(b);
      if (pa !== undefined && pb !== undefined) excludePair(pa, pb);
    }
    if (any) bodies.push(body);
  }

  const assemblies: IPersistentAssemblyEntry[] = [];
  for (const spec of assemblySpecs) {
    const memberIndices: number[] = [];
    for (const obj of spec.groupsByObject.keys()) {
      const p: IPersistentBodyProxy | undefined = proxyByMesh.get(obj);
      if (p !== undefined) memberIndices.push(p.index);
    }
    const memberElements: Float64Array = new Float64Array(
      (spec.bound?.length ?? 0) * 16,
    );
    if (spec.bound !== undefined) {
      for (let i: number = 0; i < spec.bound.length; ++i)
        memberElements.set(spec.bound[i]!.part.matrixWorld.elements, i * 16);
    }
    const hinged: boolean = spec.grouped.length > 1;
    if (hinged) {
      const contacts: ReadonlySet<string> | undefined =
        readCollisionAssemblyContacts(spec.root);
      if (contacts !== undefined && contacts.size > 0) {
        const byUuid: Map<string, { part: THREE.Object3D; group: number }> =
          new Map();
        spec.grouped.forEach(
          (set: ReadonlySet<THREE.Object3D>, g: number): void => {
            for (const part of set) byUuid.set(part.uuid, { part, group: g });
          },
        );
        for (const pair of contacts) {
          const [u, v]: string[] = pair.split("|");
          const a: { part: THREE.Object3D; group: number } | undefined =
            byUuid.get(u!);
          const b: { part: THREE.Object3D; group: number } | undefined =
            byUuid.get(v!);
          if (a === undefined || b === undefined || a.group === b.group)
            continue;
          const pa: IPersistentBodyProxy | undefined = proxyByMesh.get(a.part);
          const pb: IPersistentBodyProxy | undefined = proxyByMesh.get(b.part);
          if (pa !== undefined && pb !== undefined) excludePair(pa, pb);
        }
      }
    }
    assemblies.push({
      root: spec.root,
      path: spec.path,
      record: spec.record,
      bound: spec.bound,
      memberProxyIndices: memberIndices,
      rootElements: new Float64Array(spec.root.matrixWorld.elements),
      memberElements,
      groupsByObject: spec.groupsByObject,
      hinged,
    });
  }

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
        const other: IPersistentBodyProxy = proxies[otherIdx]!;
        if (p.groupKey !== "" && p.groupKey === other.groupKey) return;
        if (p.excludedIndices.has(otherIdx)) return;
        if (
          p.padMaxX < other.padMinX ||
          other.padMaxX < p.padMinX ||
          p.padMaxY < other.padMinY ||
          other.padMaxY < p.padMinY ||
          p.padMaxZ < other.padMinZ ||
          other.padMaxZ < p.padMinZ
        )
          return;
        const [first, second]: [IPersistentBodyProxy, IPersistentBodyProxy] =
          compareCodeUnits(p.id, other.id) < 0 ? [p, other] : [other, p];
        const key: string = `${first.id}\u0000${second.id}`;
        const entry: IPersistentBroadphasePair = {
          key,
          first,
          second,
          dirty: true,
          hit: null,
          unavailable: false,
          outcome: null,
          give: 0,
          topologyA: null,
          topologyB: null,
          relElements: null,
          metricA: new Float64Array(6),
          certifiedGap: 0,
        };
        pairCache.set(key, entry);
        first.pairs.set(second.index, entry);
        second.pairs.set(first.index, entry);
        dirtyPairs.add(entry);
      },
    );
    placeMovingProxyLeaf(dynamicTree, p, null);
  }

  unboundedParts.sort(compareCodeUnits);
  proxyParts.sort(compareCodeUnits);
  const internalGroups: IAutoMovieSceneCollision.IGroup[] = [
    ...internalGroupMap.values(),
  ].sort(
    (
      a: IAutoMovieSceneCollision.IGroup,
      b: IAutoMovieSceneCollision.IGroup,
    ): number =>
      compareCodeUnits(a.id, b.id) || compareCodeUnits(a.kind, b.kind),
  );

  return {
    root,
    layerId,
    readings,
    nodes,
    proxies,
    proxyById,
    batches,
    assemblies,
    bodies,
    owners,
    exclusions,
    unboundedParts,
    proxyParts,
    internalGroups,
    dynamicTree,
    fixedTree,
    pairCache,
    queryStack,
    dirtyProxies,
    dirtyPairs,
  };
}
