import type { AutoMovieGeometrySurfaceMarks } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagedLayer,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
} from "@automovie/interface";
import type * as THREE from "three";

import { samePlainValue } from "../scene-assembly/samePlainValue";
import type { IPassingSolid } from "./IPassingSolid";
import { frameOfLink } from "./frameOfLink";
import { leastHalfOf } from "./leastHalfOf";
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
 */
export function prepareSurfaceHistory(
  motion: IAutoMovieStagedMotion,
  body: number,
  end: number,
  rows: ReturnType<typeof prepareMotionRows>,
  retain: boolean,
  layer?: IAutoMovieStagedLayer,
): (link: number, inLink?: THREE.Matrix4) => {
  missing: boolean;
  seconds: readonly number[];
  presses: readonly AutoMovieGeometrySurfaceMarks.IPress[];
  pieces: readonly IPiece[];
} | null {
  const latest: IAutoMovieStagedMotion = motion;
  const carrier: number = body;
  const segments: ISegment[] = [];
  let count: number = 0;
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
    let move: number = Infinity;
    for (const { solid } of passing) move = Math.min(move, leastHalfOf(solid));
    for (const lay of layer?.lays ?? []) move = Math.min(move, lay.radius / 2);
    const samples = readStagedRows(read, { start: motion.interval.start, end }, move);
    segments.push({ motion, body, passing, samples, layer });
    count += samples.length;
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
  const seconds: number[] = [];
  if (segments.length) {
    const past: number = count - segments[0]!.samples.length;
    for (let i: number = 0; i < past; ++i)
      seconds.push(latest.interval.start - (past - i));
    for (const sample of segments[0]!.samples) seconds.push(sample.second);
  }
  segments.reverse();
  return (link, inLink) => {
    if (!segments.length) return null;
    const presses: AutoMovieGeometrySurfaceMarks.IPress[] = [];
    const pieces: IPiece[] = [];
    let offset: number = 0;
    for (const segment of segments) {
      const { samples, passing, layer } = segment;
      const index: number = layer?.link ?? (segment.motion === latest ? link :
        segment.motion.bodies[segment.body]!.rig.links.findIndex(
          (one): boolean => one.id === latest.bodies[carrier]!.rig.links[link]!.id,
        ));
      const back = samples.map((sample): THREE.Matrix4 | null => {
        const frame = index < 0 ? null : frameOfLink(sample, segment.body, index);
        if (frame && inLink) frame.multiply(inLink);
        return frame?.invert() ?? null;
      });
      if (layer) pieces.push({ layer, samples, back, offset });
      for (const other of passing)
        presses.push({
          solid: other.solid,
          offset,
          places: samples.map((sample, i): IAutoMovieRigidTransform | null => {
            const from = frameOfLink(sample, other.body, other.link);
            const to = back[i];
            return from && to ? transformOf(from.premultiply(to)) : null;
          }),
        });
      offset += samples.length;
    }
    return { missing, seconds, presses, pieces };
  };
}

interface ISegment {
  readonly motion: IAutoMovieStagedMotion;
  readonly body: number;
  readonly passing: readonly IPassingSolid[];
  readonly samples: readonly IAutoMovieStagedSample[];
  readonly layer: IAutoMovieStagedLayer | undefined;
}

interface IPiece {
  readonly layer: IAutoMovieStagedLayer;
  readonly samples: readonly IAutoMovieStagedSample[];
  readonly back: readonly (THREE.Matrix4 | null)[];
  readonly offset: number;
}

/** A newly declared surface starts with its own patches. Takers and flows belong to each motion. */
function sameLayer(a: IAutoMovieStagedLayer, b: IAutoMovieStagedLayer): boolean {
  if (a.repose !== b.repose || !samePlainValue(a.material, b.material) ||
      !samePlainValue(a.patches, b.patches)) return false;
  if (!a.parts || !b.parts) return a.parts === b.parts;
  const parts = new Set(a.parts);
  return parts.size === new Set(b.parts).size && b.parts.every((id): boolean => parts.has(id));
}
