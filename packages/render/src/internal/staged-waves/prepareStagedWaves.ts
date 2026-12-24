import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSurface,
} from "@automovie/interface";
import { AutoMoviePhysicsWaterSurface } from "@automovie/physics";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { matrixIn } from "../loose-matter/matrixIn";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { stagedLinkFrames } from "../skeletal-pose/stagedLinkFrames";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { IRedrawnShape } from "../vessel-drawing/IRedrawnShape";
import { prepareRedrawnShape } from "../vessel-drawing/prepareRedrawnShape";
import { divideEdges } from "./divideEdges";

/** Edges of the drawn surface in the length of its shortest wave. */
const PER_WAVE: number = 6;

/** About how many corners a surface has at most. A larger one takes longer edges. */
const MOST: number = 16_384;

/** How far a corner may stand from the still surface and belong to it, metres. */
const FLAT: number = 1e-3;

/**
 * Prepare a body to show the waves that run over the fluid that it carries.
 *
 * The part whose face lies on the still surface shows them: of several the one under the
 * middle of the surface, else the one with the largest face. Its corners on the surface
 * rise and fall with the waves, and the rest of it, such as the floor of a pool, stays.
 * The same waves bear what floats, so a boat stands on the water that is drawn.
 *
 * Waves that no part shows are told by the fault `waves-undrawn`, and a surface too large
 * for its shortest waves by `waves-coarse`. A skin and a part with shapes of its own show
 * none.
 *
 * The model has to be at rest now.
 *
 * @param root Where the root link stands in the object of the model at rest.
 * @returns What takes the waves of a motion and draws them at a second, or answers
 *   `null` when none run over the body.
 */
export function prepareStagedWaves(
  { object }: Pick<IAutoMovieRenderModelObject, "object">,
  rig: IAutoMovieResolvedRig,
  root: THREE.Matrix4,
  own?: (resource: IOwnedResource) => void,
): (motion: IAutoMovieStagedMotion, body: number) => ((second: number) => void) | null {
  const stands: Map<THREE.Mesh, THREE.Matrix4> = new Map();
  object.traverse((node): void => {
    if (isMesh(node) && !isAutoMovieSkinnedMesh(node) && !node.morphTargetInfluences?.length)
      stands.set(node, matrixIn(object, node));
  });
  /** What lays the waves of an earlier motion flat. */
  let still: (() => void)[] = [];

  return (motion, body): ((second: number) => void) | null => {
    for (const code of ["waves-undrawn", "waves-coarse"]) clearDrawFaults(object, code);
    for (const lay of still) lay();
    still = [];
    const surfaces: readonly IAutoMovieStagedSurface[] =
      motion.surfaces?.filter((surface): boolean => surface.body === body) ?? [];
    if (!surfaces.length) return null;
    const position: THREE.Vector3 = new THREE.Vector3();
    const rotation: THREE.Quaternion = new THREE.Quaternion();
    root.decompose(position, rotation, new THREE.Vector3());
    const frames: Float64Array = stagedLinkFrames(rig, { position, rotation });

    const shown: Map<THREE.Mesh, IWaves[]> = new Map();
    for (const surface of surfaces) {
      const { statement, link, place, waves, gravity, interval }: IAutoMovieStagedSurface = surface;
      const name: string = statement.path.join("/");
      const about: string = [name, ...statement.passes].join("#");
      const leave = (reason: string): void => setDrawFault(object, {
        code: "waves-undrawn",
        about,
        message: `The waves of "${name}" are not drawn: ${reason}`,
      });
      const prepared: ReturnType<typeof AutoMoviePhysicsWaterSurface.prepare> =
        AutoMoviePhysicsWaterSurface.prepare(waves, gravity);
      if (!prepared.success) {
        leave(prepared.errors.map(({ reason }): string => reason).join(" "));
        continue;
      }
      const toSurface: THREE.Matrix4 = new THREE.Matrix4()
        .compose(
          new THREE.Vector3().fromArray(frames, 7 * link),
          new THREE.Quaternion().fromArray(frames, 7 * link + 3),
          ONE,
        )
        .multiply(new THREE.Matrix4().compose(
          new THREE.Vector3().copy(place.position),
          new THREE.Quaternion().copy(place.rotation),
          ONE,
        ))
        .invert();
      let best: { readonly mesh: THREE.Mesh; readonly face: IFace; readonly inSurface: THREE.Matrix4 } | null = null;
      for (const [mesh, stand] of stands) {
        const inSurface: THREE.Matrix4 = toSurface.clone().multiply(stand);
        const face: IFace = faceOf(mesh.geometry, inSurface, waves.level);
        if (face.area === 0) continue;
        if (
          !best ||
          (face.middle === best.face.middle ? face.area > best.face.area : face.middle)
        )
          best = { mesh, face, inSurface };
      }
      if (!best) {
        leave("no part of the body has a face on the still surface.");
        continue;
      }
      const shortest: number = waves.type === "sea"
        ? waves.shortest
        : Math.min(...waves.waves.map(({ length }): number => length));
      // Halving leaves edges of a half to a whole step, so a square of one step holds up to four corners.
      const least: number = Math.sqrt((4 * best.face.area) / MOST);
      if (least > shortest / 2)
        setDrawFault(object, {
          code: "waves-coarse",
          about,
          category: "warning",
          message: `The waves of "${name}" shorter than ${(2 * least).toPrecision(2)} m are not drawn as waves, because the surface of ${best.face.area.toPrecision(3)} m² is too large for them.`,
        });
      shown.set(best.mesh, [...(shown.get(best.mesh) ?? []), {
        interval,
        level: waves.level,
        step: Math.max(shortest / PER_WAVE, least),
        inSurface: best.inSurface,
        reader: prepared.value,
      }]);
    }
    const draws: readonly ((second: number | null) => void)[] = [...shown].map(
      ([mesh, waves]): ((second: number | null) => void) =>
        waveShape(prepareRedrawnShape(mesh, own), waves),
    );
    still = draws.map((draw) => (): void => draw(null));
    return draws.length === 0 ? null : (second): void => {
      for (const draw of draws) draw(second);
    };
  };
}

const ONE: THREE.Vector3 = new THREE.Vector3(1, 1, 1);

/** Waves over one still surface of a mesh. */
interface IWaves {
  readonly interval: IAutoMovieStagedSurface["interval"];

  /** Metres of the still surface above the plane of its frame. */
  readonly level: number;

  /** Greatest edge over the surface, metres. */
  readonly step: number;

  /** From the axes of the mesh to the frame of the surface. */
  readonly inSurface: THREE.Matrix4;

  readonly reader: AutoMoviePhysicsWaterSurface.IPrepared;
}

/** What of a shape lies on a still surface. */
interface IFace {
  /** Square metres. */
  readonly area: number;

  /** Whether it covers the origin of the frame of the surface. */
  readonly middle: boolean;
}

function faceOf(
  { attributes: { position }, index }: THREE.BufferGeometry,
  inSurface: THREE.Matrix4,
  level: number,
): IFace {
  let area: number = 0;
  let middle: boolean = false;
  if (!position) return { area, middle };
  const corners: readonly THREE.Vector3[] = Array.from(
    { length: position.count },
    (_, corner): THREE.Vector3 =>
      new THREE.Vector3().fromBufferAttribute(position, corner).applyMatrix4(inSurface),
  );
  const count: number = index?.count ?? position.count;
  for (let first: number = 0; first + 2 < count; first += 3) {
    const [a, b, c] = [0, 1, 2].map((i): THREE.Vector3 =>
      corners[index?.getX(first + i) ?? first + i]!) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    if ([a, b, c].some(({ y }): boolean => Math.abs(y - level) > FLAT)) continue;
    /** Twice the signed area of the origin with an edge. */
    const turns: readonly number[] = [[a, b], [b, c], [c, a]].map(
      ([from, to]): number => from!.x * to!.z - from!.z * to!.x,
    );
    const doubled: number = turns[0]! + turns[1]! + turns[2]!;
    if (doubled === 0) continue;
    area += Math.abs(doubled) / 2;
    middle ||= turns.every((turn): boolean => turn * doubled >= 0);
  }
  return { area, middle };
}

/** Divide a shape over its still surfaces and draw it at a second, or still for `null`. */
function waveShape(
  { rest, show }: Pick<IRedrawnShape, "rest" | "show">,
  waves: readonly IWaves[],
): (second: number | null) => void {
  let geometry: THREE.BufferGeometry = rest.clone();
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  for (const { inSurface, level, step } of waves) {
    const whole: THREE.BufferGeometry = geometry;
    const [from, to]: readonly THREE.Vector3[] = [new THREE.Vector3(), new THREE.Vector3()];
    geometry = divideEdges(whole, (a, b): number => {
      from!.copy(a).applyMatrix4(inSurface);
      to!.copy(b).applyMatrix4(inSurface);
      return Math.abs(from!.y - level) <= FLAT && Math.abs(to!.y - level) <= FLAT
        ? from!.distanceTo(to!)
        : 0;
    }, step);
    whole.dispose();
  }
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  const { position, normal }: THREE.NormalBufferAttributes = geometry.attributes;
  const places: Float32Array = Float32Array.from(position!.array);
  const ways: Float32Array = Float32Array.from(normal!.array);
  const moved: readonly IMoved[] = waves.map(({ inSurface, level }): IMoved => {
    const corners: number[] = [];
    const plan: number[] = [];
    const faces: boolean[] = [];
    const at: THREE.Vector3 = new THREE.Vector3();
    const turn: THREE.Matrix3 = new THREE.Matrix3().getNormalMatrix(inSurface);
    for (let corner: number = 0; corner < position!.count; ++corner) {
      at.fromArray(places, 3 * corner).applyMatrix4(inSurface);
      if (Math.abs(at.y - level) > FLAT) continue;
      corners.push(corner);
      plan.push(at.x, at.z);
      // The top edge of a side wall moves too, and the wall keeps its own way.
      faces.push(at.fromArray(ways, 3 * corner).applyMatrix3(turn).normalize().y > 0.5);
    }
    const back: THREE.Matrix4 = inSurface.clone().invert();
    // The waves reach past the still shape by their crest, in the axes of the mesh.
    const reach: number = back.getMaxScaleOnAxis();
    return { corners, plan, faces, back, turnBack: new THREE.Matrix3().getNormalMatrix(back), reach };
  });
  const crest: number = Math.max(...waves.map(({ reader }, i): number => reader.crest * moved[i]!.reach));
  geometry.boundingBox!.expandByScalar(crest);
  geometry.boundingSphere!.radius += crest;
  show(geometry);

  let drawn: number | null = null;
  return (second): void => {
    if (second === drawn) return;
    drawn = second;
    (position!.array as Float32Array).set(places);
    (normal!.array as Float32Array).set(ways);
    const at: THREE.Vector3 = new THREE.Vector3();
    for (const [i, { interval, reader }] of waves.entries()) {
      if (second === null || second < interval.start || second > interval.end) continue;
      const { corners, plan, faces, back, turnBack }: IMoved = moved[i]!;
      const read: ReturnType<typeof reader.frame> = reader.frame(second);
      for (const [n, corner] of corners.entries()) {
        const x: number = plan[2 * n]!;
        const z: number = plan[2 * n + 1]!;
        const { height, normal: up }: AutoMoviePhysicsWaterSurface.ISample = read(x, z);
        at.set(x, height, z).applyMatrix4(back).toArray(position!.array, 3 * corner);
        if (faces[n])
          at.copy(up).applyMatrix3(turnBack).normalize().toArray(normal!.array, 3 * corner);
      }
    }
    position!.needsUpdate = true;
    normal!.needsUpdate = true;
  };
}

/** The corners of a shape on one still surface. */
interface IMoved {
  readonly corners: readonly number[];

  /** X and Z of each in the frame of the surface. */
  readonly plan: readonly number[];

  /** Whether each belongs to the surface itself, and not to a wall under it. */
  readonly faces: readonly boolean[];

  /** From the frame of the surface to the axes of the mesh. */
  readonly back: THREE.Matrix4;

  /** The same for directions across a surface. */
  readonly turnBack: THREE.Matrix3;

  /** Greatest length of one metre in the axes of the mesh. */
  readonly reach: number;
}
