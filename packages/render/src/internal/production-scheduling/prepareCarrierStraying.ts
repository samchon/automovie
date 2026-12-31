import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import * as THREE from "three";

import type { IAutoMovieRenderPopulationObject } from "../../scene/formation/IAutoMovieRenderPopulationObject";
import { prepareStagedStraying } from "./prepareStagedStraying";

/**
 * Tell how the link that a member of a crowd rides on moves between two seconds of a
 * motion, for `IAutoMovieRenderPopulationObject.straying`.
 *
 * The seat is at rest until the body picks its placement up. A span that begins before
 * then is unknown, like any that `prepareStagedStraying` cannot bound.
 *
 * @returns Nothing where the motion of the carrier is not known.
 */
export function prepareCarrierStraying(
  motion: IAutoMovieStagedMotion,
): (
  props: prepareStagedStraying.IProps,
) => IAutoMovieRenderPopulationObject.ICarrier | undefined {
  const strayingOf: ReturnType<typeof prepareStagedStraying> =
    prepareStagedStraying(motion);
  const readers: Map<number, Reader> = new Map();
  const ends: Map<number, IEnds> = new Map();
  const corner: THREE.Vector3 = new THREE.Vector3();
  const origin: THREE.Vector3 = new THREE.Vector3();

  // All members on one body are asked for the same span, so only the latest is kept.
  function endsOf(body: number, start: number, end: number): IEnds {
    const known: IEnds | undefined = ends.get(body);
    if (known?.start === start && known.end === end) return known;
    let reader: Reader | undefined = readers.get(body);
    if (reader === undefined)
      readers.set(body, (reader = AutoMovieKinematicsMotionPlaying.prepare({
        motion,
        bodies: Int32Array.of(body),
      }).value));
    const { read }: Reader = reader;
    const framesAt = (second: number, side: "left" | "right"): Float64Array | null => {
      const state: IAutoMovieStagedSampleBody = read({ second, side }).bodies[body]!;
      return state.type === "present" ? state.frames : null;
    };
    const made: IEnds = {
      start,
      end,
      first: framesAt(start, "right"),
      last: [framesAt(end, "left"), framesAt(end, "right")],
    };
    ends.set(body, made);
    return made;
  }

  return (props): IAutoMovieRenderPopulationObject.ICarrier | undefined => {
    const { body: id, link: carrier, bounds, world, start, end } = props;
    const number: number = motion.bodies.findIndex((one): boolean => one.id === id);
    const body: IAutoMovieStagedBody | undefined = motion.bodies[number];
    if (body === undefined || (body.pickup !== undefined && body.pickup > start))
      return undefined;
    const straying: number = strayingOf(props);
    if (straying === Infinity) return undefined;
    const link: number = body.rig.links.findIndex((one): boolean => one.id === carrier);
    const { first, last }: IEnds = endsOf(number, start, end);
    if (first === null) return undefined;

    origin.fromArray(first, 7 * link);
    let reach: number = 0;
    for (let i: number = 0; i < 8; ++i)
      reach = Math.max(
        reach,
        corner.set(
          i & 1 ? bounds.max.x : bounds.min.x,
          i & 2 ? bounds.max.y : bounds.min.y,
          i & 4 ? bounds.max.z : bounds.min.z,
        ).applyMatrix4(world).distanceTo(origin),
      );
    let away: number = 0;
    for (const frames of [first, ...last]) {
      if (frames === null) return undefined;
      const at: number = 7 * link;
      away = Math.max(
        away,
        AutoMovieGeometryMath.hypot(frames[at]!, frames[at + 1]!, frames[at + 2]!),
      );
    }
    return { straying, extent: away + reach };
  };
}

type Reader = ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"];

/** The frames of a body at both ends of a span, or `null` where it is absent. */
interface IEnds {
  readonly start: number;
  readonly end: number;
  readonly first: Float64Array | null;

  /** From both sides of the end. */
  readonly last: readonly [Float64Array | null, Float64Array | null];
}
