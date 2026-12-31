import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigPose,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAssemblyOverlap } from "../collision-inspection/IAssemblyOverlap";
import type { ICollisionTopology } from "../collision-inspection/ICollisionTopology";
import { bindCollisionGeometry } from "../collision-inspection/bindCollisionGeometry";
import { prepareMovedOverlaps } from "../collision-inspection/prepareMovedOverlaps";
import { readAssemblyContacts } from "../collision-inspection/readAssemblyContacts";
import { readCollisionTopology } from "../collision-inspection/readCollisionTopology";
import type { IDrawFault } from "../draw-faults/IDrawFault";
import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";
import type { IModelTemplate } from "./IModelTemplate";
import type { readModelFits } from "./readModelFits";
import { tellPartOverlaps } from "./tellPartOverlaps";

const { linkPlace, linkTurn } = AutoMovieGeometryRigPoseOperations;

/**
 * Tell which rigid parts of a model with a rig lie in each other deeper than its fits
 * state: as built, and with each coordinate alone at each end of its stated range.
 *
 * At an end two parts are compared when the coordinate has moved one against the other,
 * be it by a link that follows another one, and when they were apart as built. A pair
 * that touches as built, such as a pin in its hinge, is exempt there. A pair of which
 * physics cannot decide it is told as such.
 *
 * It is a reading at the ends and proves nothing for the way between them, nor for two
 * joints together. A range without an end has none to look at. A coordinate that a
 * coupling leads does not move alone, so it is seen where its leader ends, and one that
 * would open a loop of the rig is not looked at, since a pose does not close the loop.
 * Skins are left out, because they deform where they meet.
 */
export function listRigOverlaps(
  modelId: string,
  templates: IModelTemplate["parts"],
  poser: AutoMovieGeometryRigPoseOperations.IRigPoser,
  depthOf: ReturnType<typeof readModelFits>,
): readonly IDrawFault[] {
  const drawn = templates.flatMap((one) => {
    // A part that may lie in itself at any depth is one that nobody sees.
    if (one.geometry === null || one.skin !== null || one.partSkin !== undefined ||
      depthOf(one.part.id, one.part.id) === Infinity) return [];
    bindCollisionGeometry(one.geometry);
    const mesh: THREE.Mesh = new THREE.Mesh(one.geometry);
    if (one.part.transform !== null)
      applySceneObjectTransform(mesh, one.part.transform);
    mesh.updateMatrix();
    return [{ id: one.part.id, bone: one.part.attachedBone, mesh }];
  });
  if (drawn.length < 2) return [];

  const { links, coordinates, couplings } = poser.rig;
  const linkIndexById: Map<string, number> = new Map();
  for (let i: number = 0; i < links.length; ++i)
    if (!linkIndexById.has(links[i]!.id)) linkIndexById.set(links[i]!.id, i);
  // A part that no link carries stands on the model, which no joint moves.
  const parts = new Map(
    drawn.map(({ id, bone, mesh }) => [
      mesh.uuid,
      { id, mesh, link: bone === null ? -1 : (linkIndexById.get(bone) ?? -1) },
    ]),
  );
  const { frames: rest, values } = poser.rest;
  /** The way back from where a link stands as built, made when it first moves. */
  const back: (THREE.Matrix4 | undefined)[] = [];

  // Only placements change during this check. Keep the local reading within
  // this template so edits and a different mesh revision always read afresh.
  const surfaces = new Map<THREE.BufferGeometry, ICollisionTopology | null>();
  function topologyOf(geometry: THREE.BufferGeometry): ICollisionTopology | null {
    let known = surfaces.get(geometry);
    if (known === undefined) {
      known = readCollisionTopology(geometry);
      surfaces.set(geometry, known);
    }
    return known;
  }
  const built: IAssemblyOverlap[] = [];
  const touching: ReadonlySet<string> = readAssemblyContacts(
    {
      record: parts,
      parts: Array.from(parts.values(), ({ mesh, link }) => ({
        part: mesh,
        built: link < 0
          ? mesh.matrix
          : frameOf(rest, link).multiply(mesh.matrix),
      })),
    },
    fitOf,
    built,
    topologyOf,
  );
  const faults: IDrawFault[] = [...tellPartOverlaps(modelId, nameParts(built))];
  const carriers = new Set(Array.from(parts.values(), ({ link }) => link));
  if (carriers.size < 2) return faults;
  // An end leaves most parts where they were, so all ends share what physics keeps of them.
  let readEnd: ReturnType<typeof prepareEnds> | undefined;

  const led: ReadonlySet<number> = new Set(
    couplings.flatMap((one) => listLed(one)),
  );
  coordinates.forEach(({ of, axis, least, most, unit }, number): void => {
    if (led.has(number)) return;
    for (const end of least === most ? [least] : [least, most]) {
      // An open range ends at infinity, where no pose stands.
      if (Math.abs(end) === Infinity) continue;
      const pose: IAutoMovieRigPose = {
        root: null,
        values: [{ coordinate: axis === null ? { of } : { of, axis }, value: end }],
      };
      const posed: AutoMovieGeometryRigPoseOperations.IPosedRig = poser.pose(pose);
      const value: number = posed.values[number]!;
      if (value === values[number]) continue;
      const moves: Map<number, THREE.Matrix4> = new Map();
      /** How a link has moved since the model was built. One that nothing moves keeps its very numbers. */
      const moveOf = (link: number): THREE.Matrix4 => {
        if (link < 0) return STILL;
        let move: THREE.Matrix4 | undefined = moves.get(link);
        if (move === undefined) {
          move = standsAlike(posed.frames, rest, link)
            ? STILL
            : new THREE.Matrix4().multiplyMatrices(
                frameOf(posed.frames, link),
                (back[link] ??= frameOf(rest, link).invert()),
              );
          moves.set(link, move);
        }
        return move;
      };
      // Compare the resolved movement, including every driven follower.
      const firstMove: THREE.Matrix4 = moveOf(parts.values().next().value!.link);
      let relative: boolean = false;
      for (const link of carriers)
        if (!firstMove.equals(moveOf(link))) {
          relative = true;
          break;
        }
      if (!relative) continue;
      const parted = (a: number, b: number): boolean => a !== b && !isSame(moveOf(a), moveOf(b));
      if (
        couplings.some((one) => one.type === "loop" && parted(one.a.link, one.b.link))
      )
        continue;
      readEnd ??= prepareEnds();
      faults.push(...tellPartOverlaps(
        modelId,
        nameParts(readEnd(posed.frames, parted)),
        `the ${axis === null ? "channel" : "joint"} "${of}"${
          axis === null ? "" : ` at its "${axis}"`
        } of ${Number(value.toPrecision(4))} ${unit} alone`,
      ));
    }
  });
  return faults;

  /** The depth that a fit of the model states for two parts, by the uuids of their meshes. */
  function fitOf(first: string, second: string): number {
    return depthOf(parts.get(first)!.id, parts.get(second)!.id);
  }

  /** The overlaps by the ids of the parts instead of the uuids of their meshes. */
  function nameParts(overlaps: readonly IAssemblyOverlap[]): readonly IAssemblyOverlap[] {
    return overlaps.map(({ first, second, depth }) => ({
      first: parts.get(first)!.id,
      second: parts.get(second)!.id,
      depth,
    }));
  }

  /**
   * Keep the parts for the ends, and read them where the links stand at one of them. Only the
   * parts of links that stand elsewhere than at the end before are placed again.
   */
  function prepareEnds(): (
    frames: Float64Array,
    parted: (a: number, b: number) => boolean,
  ) => readonly IAssemblyOverlap[] {
    const kept = Array.from(parts.values()).flatMap(({ mesh, link }) => {
      const topology: ICollisionTopology | null = topologyOf(mesh.geometry);
      return topology === null ? [] : [{ mesh, id: mesh.uuid, topology, carrier: link }];
    });
    const read = prepareMovedOverlaps(kept, touching, fitOf);
    /** The numbers of the parts that each link carries. */
    const carried: Map<number, number[]> = new Map();
    kept.forEach(({ carrier }, index): void => {
      const held: number[] | undefined = carried.get(carrier);
      if (held === undefined) carried.set(carrier, [index]);
      else held.push(index);
    });
    const places: Float64Array = new Float64Array(12 * kept.length);
    const placed: THREE.Matrix4 = new THREE.Matrix4();
    /** The frames of the links at the end that was read last. */
    let stood: Float64Array | null = null;
    return (frames, parted): readonly IAssemblyOverlap[] => {
      for (const [carrier, held] of carried) {
        if (stood !== null && (carrier < 0 || standsAlike(frames, stood, carrier))) continue;
        const stand: THREE.Matrix4 | null = carrier < 0 ? null : frameOf(frames, carrier);
        for (const index of held) {
          const { matrix }: THREE.Mesh = kept[index]!.mesh;
          const { elements }: THREE.Matrix4 =
            stand === null ? matrix : placed.multiplyMatrices(stand, matrix);
          for (let column: number = 0; column < 4; ++column)
            for (let row: number = 0; row < 3; ++row)
              places[12 * index + 3 * column + row] = elements[4 * column + row]!;
        }
      }
      if (stood === null) stood = frames.slice();
      else stood.set(frames);
      return read(places, parted);
    };
  }
}

/** Where a link stands in the frame of the model. */
function frameOf(frames: Float64Array, link: number): THREE.Matrix4 {
  const { x, y, z, w } = linkTurn(frames, link);
  return new THREE.Matrix4()
    .makeRotationFromQuaternion(new THREE.Quaternion(x, y, z, w))
    .setPosition(new THREE.Vector3().copy(linkPlace(frames, link)));
}

/** Whether a link has the very numbers in two lists of frames, seven for each link. */
function standsAlike(one: Float64Array, other: Float64Array, link: number): boolean {
  for (let at: number = 7 * link; at < 7 * link + 7; ++at)
    if (!Object.is(one[at], other[at])) return false;
  return true;
}

/** Whether two moves are one but for the rounding of a frame. */
function isSame(
  { elements: a }: THREE.Matrix4,
  { elements: b }: THREE.Matrix4,
): boolean {
  return a.every(
    (one, at) => Math.abs(one - b[at]!) <= NEAR * Math.max(1, Math.abs(one)),
  );
}

/** The coordinate that a coupling always gives its value. A sum leaves open which of its own that is. */
function listLed(coupling: IAutoMovieResolvedRig.ICoupling): readonly number[] {
  if (
    coupling.type !== "table" &&
    coupling.type !== "rod" &&
    coupling.type !== "swing"
  )
    return [];
  return coupling.while || coupling.engaged || coupling.oneWay
    ? []
    : [coupling.follower];
}

const STILL: THREE.Matrix4 = new THREE.Matrix4();

/** The rounding of a frame that is composed along a chain of links, as a share. */
const NEAR: number = 1e-9;
