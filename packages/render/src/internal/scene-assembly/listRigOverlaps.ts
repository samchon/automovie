import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieModel,
  IAutoMovieResolvedRig,
  IAutoMovieRigPose,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAssemblyOverlap } from "../collision-inspection/IAssemblyOverlap";
import type { ICollisionTopology } from "../collision-inspection/ICollisionTopology";
import { bindCollisionGeometry } from "../collision-inspection/bindCollisionGeometry";
import { readAssemblyContacts } from "../collision-inspection/readAssemblyContacts";
import { readCollisionTopology } from "../collision-inspection/readCollisionTopology";
import type { IDrawFault } from "../draw-faults/IDrawFault";
import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";
import type { IModelTemplate } from "./IModelTemplate";
import { readModelFits } from "./readModelFits";
import { tellPartOverlaps } from "./tellPartOverlaps";

const { linkPlace, linkTurn, prepareRigPoser } = AutoMovieGeometryRigPoseOperations;

/**
 * Tell which rigid parts of a model with a rig lie in each other deeper than its fits
 * state: as built, and with each coordinate alone at each end of its stated range.
 *
 * At an end two parts are compared when the coordinate has moved one against the other,
 * be it by a link that follows another one, and when they were apart as built. A pair
 * that touches as built, such as a pin in its hinge, is exempt there.
 *
 * It is a reading at the ends and proves nothing for the way between them, nor for two
 * joints together. A range without an end has none to look at. A coordinate that a
 * coupling leads does not move alone, so it is seen where its leader ends, and one that
 * would open a loop of the rig is not looked at, since a pose does not close the loop.
 * Skins are left out, because they deform where they meet.
 */
export function listRigOverlaps(
  model: Pick<IAutoMovieModel, "id" | "rig" | "parts" | "materials" | "fits" | "outputs">,
  templates: IModelTemplate["parts"],
): readonly IDrawFault[] {
  if (!model.rig) return [];
  const depthOf: ReturnType<typeof readModelFits> = readModelFits(model);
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

  const poser: AutoMovieGeometryRigPoseOperations.IRigPoser = prepareRigPoser(
    model.rig,
  );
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
  const back: readonly THREE.Matrix4[] = links.map((_, link) =>
    frameOf(rest, link).invert(),
  );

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
  const touching: ReadonlySet<string> = read(rest, built);
  const faults: IDrawFault[] = [...tellPartOverlaps(model.id, built)];
  const carriers = new Set(Array.from(parts.values(), ({ link }) => link));
  if (carriers.size < 2) return faults;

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
      const moves: readonly THREE.Matrix4[] = back.map((from, link) => frameOf(posed.frames, link).multiply(from));
      // Compare the resolved movement, including every driven follower.
      const firstMove = moves[parts.values().next().value!.link] ?? STILL;
      let relative: boolean = false;
      for (const link of carriers)
        if (!firstMove.equals(moves[link] ?? STILL)) {
          relative = true;
          break;
        }
      if (!relative) continue;
      const parted = (a: number, b: number): boolean => a !== b && !isSame(moves[a] ?? STILL, moves[b] ?? STILL);
      if (
        couplings.some((one) => one.type === "loop" && parted(one.a.link, one.b.link))
      )
        continue;
      const found: IAssemblyOverlap[] = [];
      read(posed.frames, found, (first, second) =>
        parted(parts.get(first)!.link, parts.get(second)!.link) &&
        !touching.has(first < second ? `${first}|${second}` : `${second}|${first}`));
      faults.push(...tellPartOverlaps(
        model.id,
        found,
        `the ${axis === null ? "channel" : "joint"} "${of}"${
          axis === null ? "" : ` at its "${axis}"`
        } of ${Number(value.toPrecision(4))} ${unit} alone`,
      ));
    }
  });
  return faults;

  /** Look at the parts where the links stand, for the pairs that are asked for. */
  function read(
    frames: Float64Array,
    overlaps: IAssemblyOverlap[],
    asked?: (first: string, second: string) => boolean,
  ): ReadonlySet<string> {
    const found: IAssemblyOverlap[] = [];
    const touched: ReadonlySet<string> = readAssemblyContacts(
      {
        record: parts,
        parts: Array.from(parts.values(), ({ mesh, link }) => ({
          part: mesh,
          built: link < 0
            ? mesh.matrix
            : frameOf(frames, link).multiply(mesh.matrix),
        })),
      },
      (first, second) => depthOf(parts.get(first)!.id, parts.get(second)!.id),
      found,
      asked,
      topologyOf,
    );
    for (const { first, second, depth } of found)
      overlaps.push({ first: parts.get(first)!.id, second: parts.get(second)!.id, depth });
    return touched;
  }
}

/** Where a link stands in the frame of the model. */
function frameOf(frames: Float64Array, link: number): THREE.Matrix4 {
  const { x, y, z, w } = linkTurn(frames, link);
  return new THREE.Matrix4()
    .makeRotationFromQuaternion(new THREE.Quaternion(x, y, z, w))
    .setPosition(new THREE.Vector3().copy(linkPlace(frames, link)));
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
