import { AutoMovieGeometrySurfaceMarks } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagedLayer,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { samePlainValue } from "../scene-assembly/samePlainValue";
import type { IMotionRow } from "./IMotionRow";
import type { IPassingSolid } from "./IPassingSolid";
import { frameOfLink } from "./frameOfLink";
import { listPassingSolids } from "./listPassingSolids";
import type { prepareMotionRows } from "./prepareMotionRows";
import { readStagedRows } from "./readStagedRows";
import { transformOf } from "./transformOf";

/**
 * Read a surface from the first motion that still contributes to it. A body
 * number belongs to one motion only. The join says which body went on.
 *
 * Every predecessor ends on its own clock at the left limit of the cut.
 * Geometry reads depths only on the current clock. Earlier rows need just
 * their order, so give them distinct instants before it without interpolating
 * across cuts or changing any volume on the original clocks.
 *
 * Each surface has rows of its own. They are closer only while a solid passes
 * it or matter lands on it.
 *
 * @returns The reader of one surface, or `null` when the motion cannot be played.
 */
export function prepareSurfaceHistory(
  motion: IAutoMovieStagedMotion,
  body: number,
  end: number,
  rows: ReturnType<typeof prepareMotionRows>,
  retain: boolean,
  layer?: IAutoMovieStagedLayer,
): ((surface: ISurface) => ISurfaceHistory) | null {
  const latest: IAutoMovieStagedMotion = motion;
  const carrier: number = body;
  const segments: ISegment[] = [];
  /** Depth over the surface that its matter never exceeds, metres. */
  let matter: number = (layer?.patches ?? []).reduce((sum, { depth }): number => sum + depth, 0);
  let missing: boolean = false;
  for (;;) {
    const read = rows(motion, motion === latest ? undefined : end);
    if (!read) {
      missing = true;
      break;
    }
    const by = layer?.by;
    const passing: readonly IPassingSolid[] = listPassingSolids(
      motion,
      (other, link): boolean => by
        ? by.some((one): boolean => one.body === other && one.link === link)
        : other !== body,
    );
    for (const { volume, radius } of layer?.lays ?? [])
      // The middle of a round cap that holds the volume.
      if (volume > 0) matter += (2 * volume) / (Math.PI * (radius * radius));
    segments.push({
      motion,
      body,
      end,
      read,
      passing,
      layer,
      parts: passing.map(({ solid }) => AutoMovieGeometrySurfaceMarks.preparePassingParts(solid)),
      landings: (layer?.lays ?? []).map(({ radius }) =>
        AutoMovieGeometrySurfaceMarks.preparePassingParts({
          kind: "sphere", id: "lay", material: "lay", radius, transform: STILL,
        })),
    });
    if (!retain) break;
    const cut: IAutoMovieStagedMotion.IHistory | undefined = motion.history;
    if (!cut) {
      // A standalone movement can keep the correspondence without the path.
      missing = (motion.carried?.[body] ?? -1) >= 0;
      break;
    }
    const previous: number = cut.bodies[body] ?? -1;
    if (previous < 0) break;
    const prior: IAutoMovieStagedMotion = cut.motion;
    if (layer) {
      const id: string = layer.id;
      const earlier = prior.layers?.find((one): boolean =>
        one.body === previous && one.id === id);
      if (!earlier ||
          motion.bodies[body]!.rig.links[layer.link]!.id !==
            prior.bodies[previous]!.rig.links[earlier.link]!.id ||
          !sameLayer(layer, earlier)) break;
      layer = earlier;
    }
    motion = prior;
    body = previous;
    end = cut.second;
  }
  if (!segments.length) return null;
  segments.reverse();
  return ({ link, inLink, box }) => {
    const within: THREE.Box3 = box.clone().expandByScalar(matter);
    const presses: AutoMovieGeometrySurfaceMarks.IPress[] = [];
    const pieces: IPiece[] = [];
    let whole: boolean = true;
    let offset: number = 0;
    /** The rows of the last motion. Only they keep their own seconds. */
    let current: readonly IRow[] = [];
    for (const segment of segments) {
      const { passing, layer } = segment;
      const index: number = layer?.link ?? (segment.motion === latest ? link :
        segment.motion.bodies[segment.body]!.rig.links.findIndex(
          (one): boolean => one.id === latest.bodies[carrier]!.rig.links[link]!.id,
        ));
      const read = readStagedRows(
        (second) => readRow(segment, index, inLink, second),
        { start: segment.motion.interval.start, end: segment.end },
        (from, to) => partsBetween(segment, within, from, to),
      );
      whole &&= read.whole;
      if (layer) pieces.push({
        layer,
        offset,
        seconds: read.rows.map(({ second }) => second),
        back: read.rows.map(({ back }) => back),
        spots: layer.lays.map((_, number) => read.rows.map(({ spots }) => spots[number]!)),
      });
      for (const [number, { solid }] of passing.entries())
        presses.push({ solid, offset, places: read.rows.map(({ places }) => places[number]!) });
      offset += read.rows.length;
      current = read.rows;
    }
    const past: number = offset - current.length;
    const seconds: readonly number[] = [
      ...Array.from({ length: past }, (_, i): number => latest.interval.start - (past - i)),
      ...current.map(({ second }) => second),
    ];
    return { missing, whole, seconds, presses, pieces };
  };
}

/** Place all that passes a surface in the axes of the surface at one second. */
function readRow(
  { read, body, passing, layer }: ISegment,
  link: number,
  inLink: THREE.Matrix4 | undefined,
  second: number,
): IRow {
  const sample = read(second);
  const frame: THREE.Matrix4 | null = link < 0 ? null : frameOfLink(sample, body, link);
  if (frame && inLink) frame.multiply(inLink);
  const back: THREE.Matrix4 | null = frame?.invert() ?? null;
  return {
    second: sample.second,
    back,
    places: passing.map((other): IAutoMovieRigidTransform | null => {
      const from: THREE.Matrix4 | null = back && frameOfLink(sample, other.body, other.link);
      return from && back ? transformOf(from.premultiply(back)) : null;
    }),
    spots: (layer?.lays ?? []).map(({ from, place }): IAutoMovieVector3 | null => {
      const source: THREE.Matrix4 | null = from.body < 0
        ? new THREE.Matrix4()
        : frameOfLink(sample, from.body, from.link);
      if (!source || !back) return null;
      const { x, y, z }: THREE.Vector3 = new THREE.Vector3()
        .copy(place)
        .applyMatrix4(source)
        .applyMatrix4(back);
      return { x, y, z };
    }),
  };
}

/** Into how many parts the time between two rows has to be divided for all that marks the surface. */
function partsBetween(
  { parts, landings, layer }: ISegment,
  within: THREE.Box3,
  from: IRow,
  to: IRow,
): number {
  let most: number = 1;
  for (const [number, partsOf] of parts.entries()) {
    const a: IAutoMovieRigidTransform | null = from.places[number]!;
    const b: IAutoMovieRigidTransform | null = to.places[number]!;
    if (a && b) most = Math.max(most, partsOf(a, b, within));
  }
  for (const [number, { interval, volume }] of (layer?.lays ?? []).entries()) {
    if (volume <= 0 || interval.start >= to.second || interval.end <= from.second) continue;
    const a: IAutoMovieVector3 | null = from.spots[number]!;
    const b: IAutoMovieVector3 | null = to.spots[number]!;
    // Matter lands on the nearest place of the surface, however far it comes from.
    if (a && b)
      most = Math.max(most, landings[number]!(
        { ...STILL, position: a }, { ...STILL, position: b }, null,
      ));
  }
  return most;
}

/** The surface of a link. */
interface ISurface {
  /** Number of the link in the current motion. */
  readonly link: number;

  /** What turns the axes of the surface into those of the link. Absent, they are the same. */
  readonly inLink?: THREE.Matrix4;

  /** The box around the surface without matter, in its axes. */
  readonly box: THREE.Box3;
}

/** What marked a surface, from the first motion on. */
interface ISurfaceHistory {
  /** Whether an earlier motion is unavailable. */
  readonly missing: boolean;

  /** Whether all rows are close enough for the marks to join. */
  readonly whole: boolean;
  readonly seconds: readonly number[];
  readonly presses: readonly AutoMovieGeometrySurfaceMarks.IPress[];
  readonly pieces: readonly IPiece[];
}

/** What a layer gets within one motion. */
interface IPiece {
  readonly layer: IAutoMovieStagedLayer;

  /** Number of its first row among those of all motions. */
  readonly offset: number;

  /** Its rows on the clock of the motion. */
  readonly seconds: readonly number[];

  /** What turns the world into the axes of the surface in each row, or `null` while the body does not exist. */
  readonly back: readonly (THREE.Matrix4 | null)[];

  /** Where each lay comes from in each row, in the axes of the surface. */
  readonly spots: readonly (readonly (IAutoMovieVector3 | null)[])[];
}

/** One motion that a surface went through. */
interface ISegment {
  readonly motion: IAutoMovieStagedMotion;
  readonly body: number;
  readonly end: number;
  readonly read: IMotionRow;
  readonly passing: readonly IPassingSolid[];
  readonly layer: IAutoMovieStagedLayer | undefined;

  /** How finely the way of each passing solid has to be read. */
  readonly parts: readonly PartsOf[];

  /** The same for the place of each lay. */
  readonly landings: readonly PartsOf[];
}

/** All that marks a surface at one second, in the axes of the surface. */
interface IRow {
  readonly second: number;
  readonly back: THREE.Matrix4 | null;
  readonly places: readonly (IAutoMovieRigidTransform | null)[];
  readonly spots: readonly (IAutoMovieVector3 | null)[];
}

type PartsOf = ReturnType<typeof AutoMovieGeometrySurfaceMarks.preparePassingParts>;

/** The origin without a turn. */
const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A newly declared surface starts with its own patches. Takers and flows belong to each motion. */
function sameLayer(a: IAutoMovieStagedLayer, b: IAutoMovieStagedLayer): boolean {
  if (a.repose !== b.repose || !samePlainValue(a.material, b.material) ||
      !samePlainValue(a.patches, b.patches)) return false;
  if (!a.parts || !b.parts) return a.parts === b.parts;
  const parts = new Set(a.parts);
  return parts.size === new Set(b.parts).size && b.parts.every((id): boolean => parts.has(id));
}
