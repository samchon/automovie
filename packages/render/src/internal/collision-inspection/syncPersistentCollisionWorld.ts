import * as THREE from "three";

import { explainUnreadMesh } from "../displayed-geometry/explainUnreadMesh";
import { ASSEMBLY } from "./ASSEMBLY";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ICollisionPartLayer } from "./ICollisionPartLayer";
import type { ICollisionPartRead } from "./ICollisionPartRead";
import type { IPersistentAssemblyEntry } from "./IPersistentAssemblyEntry";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import type { IPersistentBroadphasePair } from "./IPersistentBroadphasePair";
import type { IPersistentCollisionWorld } from "./IPersistentCollisionWorld";
import type { IPersistentSceneNode } from "./IPersistentSceneNode";
import { JOINTED } from "./JOINTED";
import { areProxyBoxesOverlapping } from "./areProxyBoxesOverlapping";
import { listProxyCoverage } from "./listProxyCoverage";
import { pairCollisionProxies } from "./pairCollisionProxies";
import { placeCollectedProxy } from "./placeCollectedProxy";
import { placePersistentProxyGeometry } from "./placePersistentProxyGeometry";
import { queueCollisionPairs } from "./queueCollisionPairs";
import { readBoundCollisionCapsules } from "./readBoundCollisionCapsules";
import { readCollisionAssemblyGroups } from "./readCollisionAssemblyGroups";
import { readCollisionIntangible } from "./readCollisionIntangible";
import { renewSkinPlacement } from "./renewSkinPlacement";
import { sameMatrix16 } from "./sameMatrix16";
import { syncCollisionBatch } from "./syncCollisionBatch";
import { writeAssemblyPlacement } from "./writeAssemblyPlacement";

/**
 * Incrementally synchronize a persistent collision world with the currently
 * placed scene graph.
 *
 * Verifies scene topology in a flat zero-allocation loop, places the proxies
 * that changed anew and looks for the partners of these alone. A pair of two
 * parts at rest is never tested again.
 *
 * @returns `true` when incremental synchronization succeeded; `false` when
 *   scene structure or rigid-assembly grouping changed and the world must be
 *   rebuilt from scratch.
 */
export function syncPersistentCollisionWorld(
  world: IPersistentCollisionWorld,
  opaque?: ICollisionPartLayer["opaque"],
): boolean {
  // 1. Zero-allocation structural verification over the flattened scene DFS.
  const nodes: readonly IPersistentSceneNode[] = world.nodes;
  for (let i: number = 0; i < nodes.length; ++i) {
    const snap: IPersistentSceneNode = nodes[i]!;
    const obj: THREE.Object3D = snap.object;
    if (
      obj.visible !== snap.visible ||
      obj.name !== snap.name ||
      obj.userData[ASSEMBLY] !== snap.assemblyRecord ||
      obj.userData[JOINTED] !== snap.jointedRecord
    )
      return false;
    if (snap.visible) {
      const excluded: boolean = readCollisionIntangible(obj) ||
        opaque?.has(obj) === true;
      if (excluded !== snap.excluded) return false;
      if (excluded) continue;
      const children: readonly THREE.Object3D[] = obj.children;
      if (children.length !== snap.childCount) return false;
      for (let c: number = 0; c < snap.childCount; ++c)
        if (children[c] !== snap.children[c]) return false;
    }
  }

  // Meshes of many parts read what moved in them, and ask for a new world when a
  // part appeared or went away.
  for (const batch of world.batches)
    if (!syncCollisionBatch(batch, world.readings)) return false;

  // 2. A part that left its rigid group, or came back to one, changes which
  // pairs are checked, so the world is built anew. A hinge that goes on turning
  // keeps its groups and only moves its parts.
  for (const entry of world.assemblies)
    if (!keepsAssemblyGroups(entry)) return false;

  // 3. Place the proxies that changed anew.
  const proxies: readonly IPersistentBodyProxy[] = world.proxies;
  const dirtyProxies: number[] = world.dirtyProxies;
  dirtyProxies.length = 0;
  // Pairs that an earlier frame had no time for stay in line, before new ones.
  const dirtyPairs: Set<IPersistentBroadphasePair> = world.dirtyPairs;
  const readings: ICollisionGeometryReadings = world.readings;
  let boundedChanged: boolean = false;

  for (let i: number = 0; i < proxies.length; ++i) {
    const p: IPersistentBodyProxy = proxies[i]!;
    const mesh: THREE.Mesh = p.mesh;
    const read: ICollisionPartRead | undefined = p.batch?.fresh.get(p.id);
    if (p.batch === undefined && readBoundCollisionCapsules(mesh) !== undefined)
      return false;
    // A material edited in place can change collision admission without a
    // new material object. Reuse that decision when replacing the proxy.
    const unread: string | undefined =
      p.batch === undefined ? explainUnreadMesh(mesh) : undefined;
    // The key is renewed even when something else changed as well.
    const posed: boolean = p.isPosed && renewSkinPlacement(mesh, p.skinKey);
    const changed: boolean =
      p.batch !== undefined
        ? read !== undefined
        : posed ||
          mesh.geometry !== p.geometry ||
          mesh.material !== p.material ||
          !sameMatrix16(p.worldElements, mesh.matrixWorld.elements) ||
          unread !== p.unread ||
          (p.rigid !== undefined &&
            (readings.readRigid === undefined ||
              readings.readRigid(mesh.geometry) !== p.rigid));

    if (!changed) continue;

    const wasBounded: boolean = p.bounded;
    if (read !== undefined) placeCollectedProxy(p, read);
    else placePersistentProxyGeometry(p, readings);
    if (wasBounded !== p.bounded) boundedChanged = true;
    if (p.bounded) world.tree.put(i, p.bounds);
    else world.tree.drop(i);
    dirtyProxies.push(i);
  }

  if (boundedChanged) Object.assign(world, listProxyCoverage(proxies));

  // 4. Revalidate existing pairs touching any dirty proxy (prune separated,
  // mark surviving overlaps dirty). Pairs of two parts at rest are untouched.
  if (!dirtyProxies.length) return true;
  delete world.collected;
  const fresh: IPersistentBroadphasePair[] = [];
  const pairCache: Map<string, IPersistentBroadphasePair> = world.pairCache;
  for (let d: number = 0; d < dirtyProxies.length; ++d) {
    const p: IPersistentBodyProxy = proxies[dirtyProxies[d]!]!;
    for (const pair of p.pairs.values()) {
      const a: IPersistentBodyProxy = pair.first;
      const b: IPersistentBodyProxy = pair.second;
      if (!a.bounded || !b.bounded || !areProxyBoxesOverlapping(a, b)) {
        pairCache.delete(pair.key);
        a.pairs.delete(b.index);
        b.pairs.delete(a.index);
        dirtyPairs.delete(pair);
        world.reported.delete(pair);
      } else if (!pair.dirty) {
        pair.dirty = true;
        fresh.push(pair);
      }
    }
  }

  // 5. Look for the new partners of every dirty bounded proxy.
  for (let d: number = 0; d < dirtyProxies.length; ++d) {
    const p: IPersistentBodyProxy = proxies[dirtyProxies[d]!]!;
    if (!p.bounded) continue;
    world.tree.visit(p.bounds, (other: number): void => {
      // A surviving pair was revalidated above; only a new overlap names its key.
      if (other !== p.index && !p.pairs.has(other))
        pairCollisionProxies(pairCache, fresh, p, proxies[other]!);
    });
  }

  queueCollisionPairs(dirtyPairs, fresh);
  return true;
}

/**
 * Whether the parts of a built model form the groups that the world was built with.
 * A model at rest costs the comparison of its matrices alone.
 */
function keepsAssemblyGroups(entry: IPersistentAssemblyEntry): boolean {
  let same: boolean = true;
  function compare(object: THREE.Object3D, base: number): void {
    const elements: readonly number[] = object.matrixWorld.elements;
    for (let j: number = 0; same && j < 16; ++j)
      same = entry.elements[base + j] === elements[j];
  }
  compare(entry.root, 0);
  for (let i: number = 0; same && i < entry.parts.length; ++i)
    compare(entry.parts[i]!, (i + 1) * 16);
  if (same) return true;

  const groups: readonly ReadonlySet<THREE.Object3D>[] | undefined =
    readCollisionAssemblyGroups(entry.root);
  if (
    groups?.length !== entry.groups.length ||
    !groups.every((group: ReadonlySet<THREE.Object3D>, k: number): boolean => {
      const held: ReadonlySet<THREE.Object3D> = entry.groups[k]!;
      if (group.size !== held.size) return false;
      for (const part of group) if (!held.has(part)) return false;
      return true;
    })
  )
    return false;
  writeAssemblyPlacement(entry);
  return true;
}
