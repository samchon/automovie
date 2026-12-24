import { AutoMovieGeometrySurfaceLayer, type AutoMovieGeometrySurfaceMarks } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedLayer,
  IAutoMovieStagedSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import * as THREE from "three";

import type { IAutoMovieRenderBodyMotion } from "../../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { buildRenderMaterial } from "../material-textures/buildRenderMaterial";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { stagedLinkFrames } from "../skeletal-pose/stagedLinkFrames";
import { isMesh } from "../three-kinds/isMesh";
import type { IPassingSolid } from "./IPassingSolid";
import { SURFACE_LAYER } from "./SURFACE_LAYER";
import { frameOfLink } from "./frameOfLink";
import { leastHalfOf } from "./leastHalfOf";
import { listPassingSolids } from "./listPassingSolids";
import { prepareRestReading } from "./prepareRestReading";
import { readStagedRows } from "./readStagedRows";
import { surfaceOfLink } from "./surfaceOfLink";
import { transformOf } from "./transformOf";

/** How far a corner without matter lies below its surface, so that the surface hides it, metres. */
const SUNK: number = 1e-3;

/** Share by which what is taken off a layer may differ from what is stated as taken from it. */
const UNEVEN: number = 0.1;

/**
 * Prepare a body to show the matter that lies over its links, such as foam on a head or snow
 * on the ground.
 *
 * Each layer is a mesh of its own over the surface of its link and rides that link. It is as
 * deep as the declared matter less what the solids that passed since the begin of the motion
 * took off, so a picture of a late second shows every earlier stroke. On a skin it covers what
 * the bone of its link holds most of, and it does not bend with the skin there.
 *
 * The model has to be at rest now.
 *
 * @param root Where the root link stands in the object of the model at rest.
 * @param nodes The nodes that ride each link, by the id of the link.
 * @param own Takes what is made here and has to be released with the model.
 * @returns What takes a motion and draws its matter at a second, or answers `null` when none
 *   lies over the body.
 */
export function prepareStagedLayers(
  { object, parts }: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  rig: IAutoMovieResolvedRig,
  root: THREE.Matrix4,
  nodes: ReadonlyMap<string, readonly THREE.Object3D[]>,
  own: (resource: IOwnedResource) => void = (): void => undefined,
): (motion: IAutoMovieRenderBodyMotion) => ((second: number, frames: Float64Array) => void) | null {
  const links: Map<THREE.Object3D, number> = new Map();
  for (const [number, { id }] of rig.links.entries())
    for (const node of nodes.get(id) ?? []) links.set(node, number);
  links.set(object, 0);
  const atRest: ReturnType<typeof prepareRestReading> = prepareRestReading(object);

  return ({ motion, body, interval }): ((second: number, frames: Float64Array) => void) | null => {
    for (const code of ["layer-coarse", "layer-bare", "layer-part-unknown", "layer-uneven"])
      clearDrawFaults(object, code);
    for (const child of [...object.children]) if (isMesh(child) && child.userData[SURFACE_LAYER] === true) {
      child.removeFromParent();
      child.geometry.dispose();
    }
    const layers: readonly IAutoMovieStagedLayer[] =
      motion.layers?.filter((layer): boolean => layer.body === body) ?? [];
    if (!layers.length) return null;
    const { value: reader }: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare> =
      AutoMovieKinematicsMotionPlaying.prepare({ motion });
    if (!reader) return null;

    const passing: readonly (readonly IPassingSolid[])[] = layers.map(({ by }): readonly IPassingSolid[] =>
      listPassingSolids(motion, (other, link): boolean => by
        ? by.some((one): boolean => one.body === other && one.link === link)
        : other !== body));
    // What was done before the seconds that are played is still seen in them.
    const rows: readonly IAutoMovieStagedSample[] = readStagedRows(
      (second): IAutoMovieStagedSample => reader.read({ second }),
      { start: motion.interval.start, end: interval.end },
      Math.min(
        ...passing.flat().map(({ solid }): number => leastHalfOf(solid)),
        ...layers.flatMap(({ lays }): readonly number[] => lays.map(({ radius }): number => radius / 2)),
      ),
    );
    const position: THREE.Vector3 = new THREE.Vector3();
    const rotation: THREE.Quaternion = new THREE.Quaternion();
    root.decompose(position, rotation, new THREE.Vector3());
    const frames: Float64Array = stagedLinkFrames(rig, { position, rotation });
    // A body that is prepared for another motion has moved since it was bound.
    const surfaces: readonly ReturnType<typeof surfaceOfLink>[] = atRest(() => layers.map((layer) =>
      surfaceOfLink(object, links, layer.link, frameIn(frames, layer.link).invert(), partsOf(layer))));
    const drawn: readonly IDrawn[] = layers.map((layer, number): IDrawn =>
      drawLayer(layer, surfaces[number]!, passing[number]!, rows));
    return (second, now): void => {
      if (object.matrixAutoUpdate) object.updateMatrix();
      const toObject: THREE.Matrix4 = object.matrix.clone().invert();
      for (const { link, mesh, draw } of drawn) {
        mesh.matrix.copy(toObject).multiply(frameIn(now, link));
        mesh.matrixWorldNeedsUpdate = true;
        draw(second);
      }
    };
  };

  function drawLayer(
    { id, body, link, material, repose, patches, lays, by, given }: IAutoMovieStagedLayer,
    surface: ReturnType<typeof surfaceOfLink>,
    passing: readonly IPassingSolid[],
    rows: readonly IAutoMovieStagedSample[],
  ): IDrawn {
    const seconds: readonly number[] = rows.map(({ second }): number => second);
    const back: readonly (THREE.Matrix4 | null)[] = rows.map((row): THREE.Matrix4 | null =>
      frameOfLink(row, body, link)?.invert() ?? null);
    const upright: THREE.Matrix4 | undefined = back.find((matrix) => matrix !== null) ?? undefined;
    const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
    if (upright) up.transformDirection(upright);
    if (!surface.indices.length) setDrawFault(object, {
      code: "layer-bare",
      about: id,
      message: `The matter "${id}" is not drawn, because its link has no drawn surface.`,
    });
    const made: ReturnType<typeof AutoMovieGeometrySurfaceLayer.prepare> = AutoMovieGeometrySurfaceLayer.prepare({
      ...surface,
      up: { x: up.x, y: up.y, z: up.z },
      repose,
      seconds,
      patches,
      // Matter that no solid takes off leaves by itself.
      ...(by?.length === 0 && given.length > 0
        ? { leaves: seconds.map((_, row): number =>
            given.reduce((sum, one): number => sum + volumesOf(one, seconds)[row]!, 0)) }
        : {}),
      lays: lays.map((lay): AutoMovieGeometrySurfaceLayer.ILay => ({
        radius: lay.radius,
        volumes: volumesOf(lay, seconds),
        places: rows.map((row, number): IAutoMovieVector3 | null => {
          const from: THREE.Matrix4 | null = lay.from.body < 0
            ? new THREE.Matrix4()
            : frameOfLink(row, lay.from.body, lay.from.link);
          const to: THREE.Matrix4 | null = back[number]!;
          if (!from || !to) return null;
          const { x, y, z }: THREE.Vector3 = new THREE.Vector3()
            .copy(lay.place)
            .applyMatrix4(from)
            .applyMatrix4(to);
          return { x, y, z };
        }),
      })),
      presses: passing.map(({ solid, ...other }): AutoMovieGeometrySurfaceMarks.IPress => ({
        solid,
        places: rows.map((row, number): IAutoMovieRigidTransform | null => {
          const from: THREE.Matrix4 | null = frameOfLink(row, other.body, other.link);
          const to: THREE.Matrix4 | null = back[number]!;
          return from && to ? transformOf(from.premultiply(to)) : null;
        }),
      })),
    });
    if (!made.success) setDrawFault(object, {
      code: "layer-coarse",
      about: id,
      category: "warning",
      message: `The matter "${id}" is drawn less exactly: ${made.errors.map(({ reason }): string => reason).join(" ")}`,
    });
    const { positions, normals, indices, read, laid, taken }: AutoMovieGeometrySurfaceLayer.IPrepared = made.value;
    const stated: number = lays.reduce((sum, { volume }): number => sum + volume, 0);
    if (Math.abs(stated - laid) > UNEVEN * stated) setDrawFault(object, {
      code: "layer-uneven",
      about: `${id} laid`,
      category: "warning",
      message: `Of the matter "${id}" ${laid.toPrecision(3)} m³ are laid down and ${stated.toPrecision(3)} m³ are stated, because a body was not there all the time or has no surface.`,
    });
    const asked: number = given.reduce((sum, { volume }): number => sum + volume, 0);
    if (asked > 0 && Math.abs(asked - taken) > UNEVEN * Math.max(asked, taken)) setDrawFault(object, {
      code: "layer-uneven",
      about: `${id} taken`,
      category: "warning",
      message: `${taken.toPrecision(3)} m³ go from the matter "${id}" and ${asked.toPrecision(3)} m³ are stated as taken from it. State the volume that goes, or an empty "by" where no solid takes it off.`,
    });

    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const position: THREE.BufferAttribute = new THREE.BufferAttribute(new Float32Array(positions.length), 3);
    position.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", position);
    geometry.setIndex([...indices]);
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, buildRenderMaterial(material));
    mesh.name = `${id}#layer`;
    mesh.userData[SURFACE_LAYER] = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    own(geometry);
    own(mesh.material as THREE.Material);
    object.add(mesh);
    let shown: Float32Array | null = null;
    return {
      link,
      mesh,
      draw: (second): void => {
        const depths: Float32Array = read(second);
        if (shown && depths.every((depth, corner): boolean => depth === shown![corner])) return;
        shown = depths;
        mesh.visible = depths.some((depth): boolean => depth > 0);
        const places: Float32Array = position.array as Float32Array;
        for (let at: number = 0; at < places.length; ++at) {
          const depth: number = depths[Math.floor(at / 3)]!;
          places[at] = positions[at]! + (depth > 0 ? depth : -SUNK) * normals[at]!;
        }
        position.needsUpdate = true;
        geometry.computeVertexNormals();
        geometry.boundingBox = null;
        geometry.computeBoundingSphere();
      },
    };
  }

  /** The parts that bear a layer, or `null` for all. */
  function partsOf({ id, parts: names }: IAutoMovieStagedLayer): ReadonlySet<THREE.Object3D> | null {
    if (!names) return null;
    const unknown: readonly string[] = names.filter((name): boolean => !parts.has(name));
    if (unknown.length) setDrawFault(object, {
      code: "layer-part-unknown",
      about: id,
      message: `The matter "${id}" shall lie on ${unknown.map((name): string => `"${name}"`).join(", ")}, which the model does not have.`,
    });
    return new Set(names.flatMap((name): readonly THREE.Object3D[] => {
      const part: THREE.Object3D | undefined = parts.get(name);
      return part ? [part] : [];
    }));
  }
}

/** The mesh of one layer. */
interface IDrawn {
  readonly link: number;
  readonly mesh: THREE.Mesh;
  readonly draw: (second: number) => void;
}

/** What turns the axes of a link into those in which the frames are given. */
function frameIn(frames: Float64Array, link: number): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3().fromArray(frames, 7 * link),
    new THREE.Quaternion().fromArray(frames, 7 * link + 3),
    new THREE.Vector3(1, 1, 1),
  );
}

/** What comes or goes up to each second since the one before it, cubic metres. */
function volumesOf(
  { interval: { start, end }, volume }: IAutoMovieStagedLayer.IAmount,
  seconds: readonly number[],
): readonly number[] {
  const before = (second: number): number =>
    end > start ? volume * Math.min(1, Math.max(0, (second - start) / (end - start))) : second >= start ? volume : 0;
  return seconds.map((second, row): number => before(second) - (row === 0 ? 0 : before(seconds[row - 1]!)));
}
