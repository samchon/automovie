import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import type { IAutoMovieRenderFormationCycle } from "../../scene/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/IAutoMovieRenderFormationCycleTake";
import { formationCyclePosition } from "../formation-instancing/formationCyclePosition";
import { isFormationCycleMaterial } from "../formation-instancing/isFormationCycleMaterial";
import { readFormationCycleMatrix } from "../formation-instancing/readFormationCycleMatrix";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { sampleFormationCycleMatrix } from "../formation-instancing/sampleFormationCycleMatrix";
import type { AddCollisionPart } from "./AddCollisionPart";
import { readCollisionTopology } from "./readCollisionTopology";
import type { ICollisionTopology } from "./ICollisionTopology";
import { prepareLazyCollisionSurface } from "./prepareLazyCollisionSurface";
import { readCollisionWorldBox } from "./readCollisionWorldBox";
import { placeDisplayedBox } from "../displayed-geometry/placeDisplayedBox";
import { readRigidDisplayedBox } from "../displayed-geometry/readRigidDisplayedBox";
import { supportsStockDisplayedSurface } from "../displayed-geometry/supportsStockDisplayedSurface";

/**
 * Read each drawn instance of a batch, named by the generator's slot when it
 * recorded one.
 *
 * A static stock box instance is an exact displayed solid. Any other admitted
 * instance is a world envelope over its static geometry or every baked sample
 * of its playing cycle, with a surface posed by the vertex stage's own law. A
 * zero-scale instance draws nothing and is skipped.
 * Parameter mesh: The drawn batch.
 * Parameter identity: Path prefix for instances without a generator record.
 * Parameter budget: Parts and posed vertices the frame may still spend.
 * Parameter add: Receives each part, its lazy surface and any unsupported reason.
 * Returns: Whether the part allowance prevented reading an eligible instance.
 */
export function readCollisionInstances(
  mesh: THREE.InstancedMesh,
  identity: string,
  budget: IReadCollisionInstancesBudget,
  add: AddCollisionPart,
): boolean {
  const source: AutoMovieRenderCollisionSource.IInstances | undefined =
    AutoMovieRenderCollisionSource.instances(mesh);
  const cycle: IAutoMovieRenderFormationCycle | undefined =
    mesh.userData.automovieFormationCycle;
  const take: IAutoMovieRenderFormationCycleTake | undefined = cycle?.active;
  let admitted: boolean | undefined;
  let localBox: THREE.Box3 | null | undefined;
  let surface: IInstanceSurface | undefined;
  const instance: THREE.Matrix4 = new THREE.Matrix4();
  for (let index: number = 0; index < mesh.count; ++index) {
    mesh.getMatrixAt(index, instance);
    // A zero-scale instance is a withdrawn member that rasterizes nothing.
    if (instance.determinant() === 0) continue;
    if (budget.parts !== undefined && budget.parts <= 0) return true;
    const slot: number = source?.slots[index] ?? index;
    const id: string =
      source === undefined
        ? `${identity}/instance/${index}`
        : `${source.id}/slot/${slot}`;
    const owner: Omit<IAutoMovieSceneCollision.IPart, "geometry"> = {
      id,
      ...(source?.group === undefined ? {} : { group: source.group }),
      ...(source?.group === undefined || source.region === undefined
        ? {}
        : { region: source.region }),
    };
    if (!(admitted ??= admits(mesh, cycle !== undefined))) {
      add({ ...owner, geometry: null }, undefined, "custom-appearance");
      continue;
    }
    const placement: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(
      mesh.matrixWorld,
      instance,
    );
    if (cycle === undefined) {
      if (localBox === undefined)
        localBox = readRigidDisplayedBox(mesh.geometry);
      const box: IAutoMoviePreparePhysicalGeometry.ICollider | null =
        localBox === null
          ? null
          : placeDisplayedBox(id, localBox, placement);
      if (box !== null) {
        add({
          ...owner,
          geometry: { kind: "shape", basis: "displayed", collider: box },
        });
        continue;
      }
    }
    if (surface === undefined) {
      const topology: ICollisionTopology | null =
        readCollisionTopology(mesh.geometry);
      const local: THREE.Box3 | null =
        topology === null
          ? null
          : cycle === undefined || take === undefined
            ? topology.bounds
            : cycleBounds(mesh.geometry, topology, cycle, take);
      surface = { topology, local };
    }
    const { topology, local }: IInstanceSurface = surface;
    const bounds: IAutoMovieSubjectBox | null =
      local === null ? null : readCollisionWorldBox(local, placement);
    if (topology === null || bounds === null) {
      add({ ...owner, geometry: null }, undefined, "no-displayed-geometry");
      continue;
    }
    if (cycle === undefined && !topology.closed) {
      add({ ...owner, geometry: null }, undefined, "open-surface");
      continue;
    }
    const pose:
      | ((vertex: number, target: THREE.Vector3) => THREE.Vector3)
      | null =
      cycle === undefined || take === undefined
        ? (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
            target
              .fromBufferAttribute(topology.positions, vertex)
              .applyMatrix4(placement)
        : cyclePose(mesh, index, instance, placement, topology, cycle, take);
    if (pose === null) {
      add({ ...owner, geometry: null }, undefined, "no-displayed-geometry");
      continue;
    }
    add(
      { ...owner, geometry: { kind: "envelope", bounds } },
      {
        read: prepareLazyCollisionSurface(
          budget,
          topology,
          pose,
          cycle === undefined ? 0 : 2 ** -16,
        ),
      },
    );
  }
  return false;
}

interface IInstanceSurface {
  readonly topology: ICollisionTopology | null;
  readonly local: THREE.Box3 | null;
}

/**
 * Admit stock surfaces drawn by the default program, or by the formation cycle
 * program when the batch has a cycle: the cycle's patch alone, since the
 * envelope follows only the cycle's vertex law and another patch would move the
 * drawn vertices off it.
 */
function admits(mesh: THREE.InstancedMesh, cyclic: boolean): boolean {
  const materials: THREE.Material[] = [mesh.material].flat();
  return (
    materials.length !== 0 &&
    materials.every(supportsStockDisplayedSurface) &&
    materials.every((material: THREE.Material): boolean =>
      cyclic
        ? isFormationCycleMaterial(material) &&
          readMaterialShaderPatches(material).length === 1
        : material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile,
    ) &&
    mesh.onBeforeRender === THREE.Object3D.prototype.onBeforeRender &&
    !mesh.geometry.morphAttributes.position?.length
  );
}

/**
 * The vertex stage's law for one member: fract(phase + advance + radius *
 * turn), with the radius read from the instance translation in the unit's XZ
 * plane, then the part's mixed baked matrix and the member's placement.
 */
function cyclePose(
  mesh: THREE.InstancedMesh,
  index: number,
  instance: THREE.Matrix4,
  placement: THREE.Matrix4,
  topology: ICollisionTopology,
  cycle: IAutoMovieRenderFormationCycle,
  take: IAutoMovieRenderFormationCycleTake,
): ((vertex: number, target: THREE.Vector3) => THREE.Vector3) | null {
  const phases:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = mesh.geometry.getAttribute("automoviePhase");
  const parts:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = mesh.geometry.getAttribute("automoviePart");
  if (phases === undefined || parts === undefined) return null;
  const e: number[] = instance.elements;
  const position: number = formationCyclePosition(
    {
      advance: cycle.uniforms.automovieCycleAdvance.value,
      turn: cycle.uniforms.automovieCycleTurn.value,
    },
    phases.getX(index),
    Math.hypot(e[12]!, e[14]!),
  );
  const matrices: Map<number, THREE.Matrix4> = new Map();
  return (vertex: number, target: THREE.Vector3): THREE.Vector3 => {
    const part: number = parts.getX(vertex);
    let matrix: THREE.Matrix4 | undefined = matrices.get(part);
    if (matrix === undefined) {
      matrix = sampleFormationCycleMatrix(cycle, part, position, take);
      matrices.set(part, matrix);
    }
    return target
      .fromBufferAttribute(topology.positions, vertex)
      .applyMatrix4(matrix)
      .applyMatrix4(placement);
  };
}

/**
 * Linear mixes of two samples keep each point inside their segment, so the
 * samples bound every phase.
 */
function cycleBounds(
  geometry: THREE.BufferGeometry,
  topology: ICollisionTopology,
  cycle: IAutoMovieRenderFormationCycle,
  take: IAutoMovieRenderFormationCycleTake,
): THREE.Box3 | null {
  const parts:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = geometry.getAttribute("automoviePart");
  let result: THREE.Box3 | null = null;
  if (parts !== undefined) {
    const rest: Map<number, THREE.Box3> = new Map();
    const point: THREE.Vector3 = new THREE.Vector3();
    for (const vertex of topology.triangles) {
      const part: number = parts.getX(vertex);
      let box: THREE.Box3 | undefined = rest.get(part);
      if (box === undefined) rest.set(part, (box = new THREE.Box3()));
      box.expandByPoint(point.fromBufferAttribute(topology.positions, vertex));
    }
    result = new THREE.Box3();
    for (const [part, box] of rest)
      for (let sample: number = 0; sample < cycle.samples; ++sample)
        result.union(
          box.clone().applyMatrix4(
            readFormationCycleMatrix({
              matrices: take.matrices,
              part,
              samples: cycle.samples,
              sample,
            }),
          ),
        );
  }
  return result;
}

interface IReadCollisionInstancesBudget {
  posedVertices: number;
  parts?: number;
}
