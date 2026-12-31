import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { IAutoMovieRenderFormationClipTake } from "../../scene/formation/IAutoMovieRenderFormationClipTake";
import { placeDisplayedBox } from "../displayed-geometry/placeDisplayedBox";
import { readDisplayedBox } from "../displayed-geometry/readDisplayedBox";
import { readInstancePlacement } from "../formation-instancing/readInstancePlacement";
import { instanceSlotPath } from "../inspection-identity/instanceSlotPath";
import type { AddCollisionPart } from "./AddCollisionPart";
import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IInstanceSurface } from "./IInstanceSurface";
import { UNBOUNDED_COLLISION_BUDGET } from "./UNBOUNDED_COLLISION_BUDGET";
import { affordsCollisionWork } from "./affordsCollisionWork";
import { cycleBounds } from "./cycleBounds";
import { cyclePose } from "./cyclePose";
import { explainUnreadInstances } from "./explainUnreadInstances";
import { prepareLazyCollisionSurface } from "./prepareLazyCollisionSurface";
import { prepareRigidCollisionSurface } from "./prepareRigidCollisionSurface";
import { readBoundCollisionInstances } from "./readBoundCollisionInstances";
import { readCollisionTopology } from "./readCollisionTopology";
import { readCollisionWorldBox } from "./readCollisionWorldBox";

/**
 * Read each drawn instance of a batch, named by the generator's slot when it
 * recorded one.
 *
 * A static stock box instance is an exact displayed solid, whose twelve triangles
 * cost no posed vertex. Any other admitted
 * instance is a world envelope over its static geometry or every baked sample
 * of its playing cycle, with a surface posed by the vertex stage's own law. A
 * zero-scale instance draws nothing and is skipped.
 *
 * @param mesh The drawn batch.
 * @param identity Path prefix for instances without a generator record.
 * @param budget Parts and posed vertices the frame may still spend.
 * @param add Receives each part, its lazy surface and any unsupported reason.
 * @param readings The calling reader's rigid geometry readings.
 * @param only Which instances to read, all when absent.
 * @param placements Matrix of every instance, 16 numbers each, when the caller
 *   has read them. The mesh is asked when absent.
 * @returns Whether the part allowance prevented reading an eligible instance.
 */
export function readCollisionInstances(
  mesh: THREE.InstancedMesh,
  identity: string,
  budget: ICollectCollisionPartsBudget,
  add: AddCollisionPart,
  readings: ICollisionGeometryReadings,
  only?: (index: number) => boolean,
  placements?: ArrayLike<number>,
): boolean {
  const source: AutoMovieRenderCollisionSource.IInstances | undefined =
    readBoundCollisionInstances(mesh);
  const cycle: IAutoMovieRenderFormationClip | undefined =
    mesh.userData.automovieFormationClip;
  const take: IAutoMovieRenderFormationClipTake | undefined = cycle?.active;
  const unread: string | undefined = explainUnreadInstances(
    mesh,
    cycle !== undefined,
  );
  let localBox: THREE.Box3 | null | undefined;
  let surface: IInstanceSurface | undefined;
  const instance: THREE.Matrix4 = new THREE.Matrix4();
  function readSurface(): IInstanceSurface {
    if (surface !== undefined) return surface;
    const topology: ICollisionTopology | null =
      readings.readRigid !== undefined
        ? readings.readRigid(mesh.geometry).topology
        : readCollisionTopology(mesh.geometry);
    const local: THREE.Box3 | null =
      topology === null
        ? null
        : cycle === undefined || take === undefined
          ? topology.bounds
          : cycleBounds(mesh.geometry, topology, take);
    return (surface = { topology, local });
  }
  for (let index: number = 0; index < mesh.count; ++index) {
    if (only !== undefined && !only(index)) continue;
    if (placements === undefined) readInstancePlacement(mesh, index, instance);
    else instance.fromArray(placements, index * 16);
    // A zero-scale instance is a withdrawn member that rasterizes nothing.
    if (instance.determinant() === 0) continue;
    if (!affordsCollisionWork(budget, "parts", 1)) return true;
    const slot: number = source?.slots[index] ?? index;
    const id: string =
      source === undefined
        ? `${identity}/instance/${index}`
        : instanceSlotPath(source.id, slot);
    const owner: Omit<IAutoMovieSceneCollision.IPart, "geometry"> = {
      id,
      ...(source?.group === undefined ? {} : { group: source.group }),
      ...(source?.group === undefined || source.region === undefined
        ? {}
        : { region: source.region }),
    };
    if (unread !== undefined) {
      add({ ...owner, geometry: null }, undefined, unread);
      continue;
    }
    const placement: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(
      mesh.matrixWorld,
      instance,
    );
    if (cycle === undefined) {
      if (localBox === undefined) {
        if (readings.readBox !== undefined)
          localBox = readings.readBox(mesh.geometry);
        else {
          localBox = readings.boxes.get(mesh.geometry);
          if (localBox === undefined)
            readings.boxes.set(
              mesh.geometry,
              (localBox = readDisplayedBox(mesh.geometry)),
            );
        }
      }
      const box: IAutoMoviePreparePhysicalGeometry.ICollider | null =
        localBox === null ? null : placeDisplayedBox(id, localBox, placement);
      if (box !== null) {
        const { topology }: IInstanceSurface = readSurface();
        add(
          {
            ...owner,
            geometry: { kind: "shape", basis: "displayed", collider: box },
          },
          topology === null
            ? undefined
            : prepareRigidCollisionSurface(UNBOUNDED_COLLISION_BUDGET, topology, placement, mesh, slot),
        );
        continue;
      }
    }
    const { topology, local }: IInstanceSurface = readSurface();
    const bounds: IAutoMovieSubjectBox | null =
      local === null ? null : readCollisionWorldBox(local, placement);
    if (topology === null || bounds === null) {
      add({ ...owner, geometry: null }, undefined, "no-displayed-geometry");
      continue;
    }
    if (cycle === undefined || take === undefined) {
      add(
        { ...owner, geometry: { kind: "envelope", bounds } },
        prepareRigidCollisionSurface(budget, topology, placement, mesh, slot),
      );
      continue;
    }
    const pose: ((vertex: number, target: THREE.Vector3) => THREE.Vector3) | null =
      cyclePose(mesh, index, instance, placement, topology, cycle, take);
    if (pose === null) {
      add({ ...owner, geometry: null }, undefined, "no-displayed-geometry");
      continue;
    }
    add(
      { ...owner, geometry: { kind: "envelope", bounds } },
      {
        vertices: topology.positions.count,
        read: prepareLazyCollisionSurface(budget, topology, pose, 1 / 65536),
      },
    );
  }
  return false;
}
