import { explainUnreadMesh } from "../displayed-geometry/explainUnreadMesh";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import { UNBOUNDED_COLLISION_BUDGET } from "./UNBOUNDED_COLLISION_BUDGET";
import { isPosedMesh } from "./isPosedMesh";
import { placeCollectedProxy } from "./placeCollectedProxy";
import { readCollisionMesh } from "./readCollisionMesh";
import { readRigidGeometry } from "./readRigidGeometry";

/**
 * Place a persistent proxy from its mesh's current transform, geometry and
 * material: its part, surface, unbounded reason and padded broadphase AABB, and
 * the state that a later synchronization compares.
 *
 * World creation and every incremental synchronization place proxies through
 * this one function, so a proxy reads the same whether new or moved. The part
 * and its world matrix are new objects: observers keep those of every
 * placement.
 */
export function placePersistentProxyGeometry(
  proxy: IPersistentBodyProxy,
  readings: ICollisionGeometryReadings,
): void {
  const { mesh, id, group }: IPersistentBodyProxy = proxy;
  proxy.geometry = mesh.geometry;
  proxy.material = mesh.material;
  proxy.worldElements.set(mesh.matrixWorld.elements);
  proxy.unread = explainUnreadMesh(mesh);
  proxy.isPosed = isPosedMesh(mesh);
  proxy.rigid =
    proxy.unread !== undefined || proxy.isPosed
      ? undefined
      : readRigidGeometry(readings, mesh.geometry);
  readCollisionMesh(
    mesh,
    group === undefined ? { id } : { id, group },
    UNBOUNDED_COLLISION_BUDGET,
    (part, surface, reason): void =>
      placeCollectedProxy(proxy, { part, surface, reason }),
    readings,
  );
}
