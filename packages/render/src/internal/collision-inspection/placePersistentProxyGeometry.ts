import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import type { IRigidGeometry } from "../displayed-geometry/IRigidGeometry";
import { explainUnreadMesh } from "../displayed-geometry/explainUnreadMesh";
import { placeDisplayedBox } from "../displayed-geometry/placeDisplayedBox";
import { readRigidDisplayedGeometry } from "../displayed-geometry/readRigidDisplayedGeometry";
import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import type { IPosedCollisionPart } from "./IPosedCollisionPart";
import { applyProxyBounds } from "./applyProxyBounds";
import { isPosedMesh } from "./isPosedMesh";
import { prepareRigidCollisionSurface } from "./prepareRigidCollisionSurface";
import { readCollisionWorldBox } from "./readCollisionWorldBox";
import { readPosedCollisionPart } from "./readPosedCollisionPart";

const UNBOUNDED_SURFACE_BUDGET: ICollectCollisionPartsBudget = {
  posedVertices: null,
};

/**
 * Place a persistent proxy from its mesh's current transform, geometry and
 * material: its part, surface, unbounded reason and padded broadphase AABB.
 *
 * World creation and every incremental synchronization place proxies through
 * this one function, so a proxy reads the same whether new or moved.
 */
export function placePersistentProxyGeometry(
  proxy: IPersistentBodyProxy,
  readings: ICollisionGeometryReadings,
  unread: string | undefined = explainUnreadMesh(proxy.mesh),
): void {
  const mesh: THREE.Mesh = proxy.mesh;
  proxy.geometry = mesh.geometry;
  proxy.material = mesh.material;
  const elements: readonly number[] = mesh.matrixWorld.elements;
  for (let i: number = 0; i < 16; ++i) proxy.worldElements[i] = elements[i]!;
  proxy.shapeCollider = null;
  proxy.surface = undefined;
  proxy.reason = undefined;
  proxy.bounded = false;

  proxy.unread = unread;
  proxy.isPosed = isPosedMesh(mesh);
  if (unread !== undefined) return setUnbounded(proxy, unread);
  if (proxy.isPosed) {
    proxy.rigid = undefined;
    const posed: IPosedCollisionPart | string = readPosedCollisionPart(
      mesh,
      UNBOUNDED_SURFACE_BUDGET,
      readings,
    );
    if (typeof posed === "string") return setUnbounded(proxy, posed);
    proxy.part = partOf(proxy, { kind: "envelope", bounds: posed.bounds });
    proxy.surface = posed.surface;
    applyProxyBounds(proxy, posed.bounds);
    return;
  }

  let rigid: IRigidGeometry | undefined =
    readings.readRigid !== undefined
      ? readings.readRigid(mesh.geometry)
      : readings.rigid.get(mesh.geometry);
  if (rigid === undefined) {
    rigid = readRigidDisplayedGeometry(mesh.geometry);
    readings.rigid.set(mesh.geometry, rigid);
  }
  proxy.rigid = rigid;
  // Observers keep the surface of every placement, so its world matrix is a
  // copy that later placements never touch.
  const world: THREE.Matrix4 = mesh.matrixWorld.clone();
  const { topology, localBox }: IRigidGeometry = rigid;
  const box: IAutoMoviePreparePhysicalGeometry.ICollider | null =
    localBox === null ? null : placeDisplayedBox(proxy.id, localBox, world);
  if (box !== null) {
    proxy.part = partOf(proxy, {
      kind: "shape",
      basis: "displayed",
      collider: box,
    });
    proxy.surface =
      topology === null
        ? undefined
        : prepareRigidCollisionSurface(UNBOUNDED_SURFACE_BUDGET, topology, world);
    try {
      const shapeBounds: IAutoMovieSubjectBox =
        AutoMovieGeometryPhysics.preparePhysicalShapeBounds(box.shape)(
          box.pose,
        );
      proxy.shapeCollider = box;
      applyProxyBounds(proxy, shapeBounds);
    } catch (_error) {
      proxy.bounded = false;
    }
    return;
  }
  if (topology === null) return setUnbounded(proxy, "no-displayed-geometry");
  const bounds: IAutoMovieSubjectBox | null = readCollisionWorldBox(
    topology.bounds,
    world,
  );
  if (bounds === null) return setUnbounded(proxy, "no-displayed-geometry");
  proxy.part = partOf(proxy, { kind: "envelope", bounds });
  proxy.surface = prepareRigidCollisionSurface(
    UNBOUNDED_SURFACE_BUDGET,
    topology,
    world,
  );
  applyProxyBounds(proxy, bounds);
}

/**
 * Build a placement's part in one object: observers keep the part of every
 * placement, so it is never reused.
 */
function partOf(
  proxy: IPersistentBodyProxy,
  geometry: IAutoMovieSceneCollision.IPart["geometry"],
): IAutoMovieSceneCollision.IPart {
  return proxy.group === undefined
    ? { id: proxy.id, geometry }
    : { id: proxy.id, group: proxy.group, geometry };
}

/** Leave a proxy out of the broadphase with the reason it has no geometry. */
function setUnbounded(proxy: IPersistentBodyProxy, reason: string): void {
  proxy.part = partOf(proxy, null);
  proxy.reason = reason;
  proxy.rigid = undefined;
}
