import type { IAutoMovieRigFlow } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { DRAG } from "./DRAG";
import { FRAME } from "./FRAME";
import type { IFlowPoint } from "./IFlowPoint";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFluidRival } from "./IFluidRival";
import type { IFluidSurface } from "./IFluidSurface";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import { addWrench } from "./addWrench";
import { listFrameSeconds } from "./listFrameSeconds";
import { prepareStream } from "./prepareStream";
import { readFlowPoints } from "./readFlowPoints";
import { readPoint } from "./readPoint";
import { readSize } from "./readSize";
import { readSpeed } from "./readSpeed";
import { turnVector } from "./turnVector";

/**
 * Dimensionless default surface-heave damping ratio (`ζ = 0.25`, Rao,
 * *Mechanical Vibrations*, 6th ed., ch. 2): logarithmic decrement
 * `δ = 2π ζ / sqrt(1 - ζ²) ≈ 1.62`, leaving `exp(-δ) ≈ 0.20` (a fifth) of
 * oscillation amplitude after one cycle. Invariant under length, mass, and
 * time unit rescaling.
 */
const SETTLES: number = 1 / 4;

/**
 * Prepare a fluid around the solids of one body.
 *
 * Each solid is borne at eight points by what they displace, and pushed at its middle by the
 * speed of that middle against the stream and the area that it shows. While it breaks the surface, a
 * damping settles it there.
 *
 * @param solids The solids of the body that the fluid reaches.
 * @param rivals The fluids that fill their places before this one. It has what they leave of a solid.
 * @param until End of the time that is asked, which still belongs to a fluid that lasts to it.
 * @param pull Acceleration that acts on the fluid at a place.
 * @param width Metres of depth over which a face that lies level comes in at least, 0 where the
 *   second of its entry is a knot.
 */
export function prepareFluidLaw(
  law: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
  body: number,
  { links: stated }: AutoMoviePhysicsInfluencePreparing.IBody,
  solids: readonly IFlowSolid[],
  own: IFluidSurface,
  rivals: readonly IFluidRival[],
  until: number,
  pull: (
    second: number,
    links: readonly Float64Array[],
    place: readonly number[],
  ) => [number, number, number],
  width: number,
): IInfluenceLaw {
  const { statement, during, size, flow, density, viscosity, bounded } = law;
  const vary = prepareStream(law);
  const length: number = Math.sqrt(
    flow.x * flow.x + flow.y * flow.y + flow.z * flow.z,
  );
  const carrier: Float64Array = new Float64Array(FRAME);
  const other: Float64Array = new Float64Array(FRAME);

  /** How a solid lies in one fluid with a surface. */
  const lies = (
    surface: IFluidSurface,
    solid: IFlowSolid,
    second: number,
    links: readonly Float64Array[],
  ): readonly IFlowPoint[] => {
    surface.read(second, links, other);
    return readFlowPoints(solid, links[body], second, other, surface, width);
  };

  /** The share of a solid that the fluids before this one leave. */
  function leave(
    solid: IFlowSolid,
    second: number,
    links: readonly Float64Array[],
  ): number {
    let rest: number = 1;
    for (const { during: { start, end }, bounded: ends, surface, solids: reached } of rivals) {
      if (
        rest === 0 ||
        !reached.has(solid) ||
        second < start ||
        (second >= end && !(second === end && end >= until))
      )
        continue;
      rest -= ends
        ? Math.min(rest, readShare(lies(surface, solid, second, links)))
        : rest;
    }
    return rest;
  }

  /** The speed of the fluid at a place, over that of the frame or the wave that takes it along. */
  function stream(
    second: number,
    place: readonly number[],
  ): [number, number, number] {
    const taken: Float64Array = carrier.slice();
    own.wave?.(second, place, taken);
    const speed: [number, number, number] = readSpeed(taken, place);
    if (length === 0) return speed;
    const [dx, dy, dz]: readonly number[] = [0, 1, 2].map(
      (axis) => place[axis] - carrier[axis],
    );
    const [ex, ey, ez] = turnVector(carrier, flow, 1 / length);
    const share: number = readSize(size, second) *
      (vary?.(
        dx * ex + dy * ey + dz * ez,
        dx * carrier[4] + dy * carrier[7] + dz * carrier[10],
        second,
      ) ??
      1);
    return [
      speed[0] + share * length * ex,
      speed[1] + share * length * ey,
      speed[2] + share * length * ez,
    ];
  }

  const reached: readonly number[] = [
    ...new Set(solids.map(({ link }) => link)),
  ];
  const surfaces: readonly IFluidSurface[] = bounded
    ? [own]
    : rivals.flatMap(({ bounded: ends, surface }) => (ends ? [surface] : []));
  /** Entry, the boundary between the two layers of cells, and exit. */
  const depths = surfaces.flatMap((surface) =>
    solids.map(
      (solid) =>
        (
          second: number,
          links: readonly Float64Array[],
        ): readonly [number, number, number] => {
          const points: readonly IFlowPoint[] = lies(
            surface,
            solid,
            second,
            links,
          );
          return [
            Math.min(...points.map(({ height, span }) => height - span)),
            readShare(points) - 0.5,
            Math.max(...points.map(({ height, span }) => height + span)),
          ];
        },
    ),
  );
  return {
    statement,
    during,
    links: reached,
    even: false,
    parts: null,
    inside: null,
    doubts: reached.map((link) =>
      stated[link].flow?.drag === undefined ? 1 : 0,
    ),
    entry: bounded && depths.length > 0
      ? (second, links): number =>
          Math.min(...depths.map((read) => read(second, links)[0]))
      : null,
    seconds: [
      ...[size, law.surface].flatMap(listFrameSeconds),
      ...rivals.flatMap(({ during: { start, end } }) => [start, end]),
    ],
    signs: depths.flatMap((read) =>
      [0, 1, 2].map(
        (end) =>
          (second: number, links: readonly Float64Array[]): number =>
            read(second, links)[end],
      ),
    ),
    act: (second, links, out): void => {
      const frames: Float64Array = links[body];
      for (const solid of solids) {
        const { link, centre, volume } = solid;
        const rest: number = leave(solid, second, links);
        if (rest === 0) continue;
        own.read(second, links, carrier);
        const frame: Float64Array = frames.subarray(
          FRAME * link,
          FRAME * (link + 1),
        );
        const middle: [number, number, number] = readPoint(frame, 0, centre);
        const known: IAutoMovieRigFlow = stated[link].flow ?? {};
        const points: readonly IFlowPoint[] = bounded
          ? readFlowPoints(solid, frames, second, carrier, own, width)
          : [];
        const wet: number = bounded ? readShare(points) : 1;
        if (wet === 0) continue;
        const share: number = Math.min(rest, wet);

        if (volume > 0 && !bounded) {
          const weight: number = -density * volume * share;
          addWrench(
            frames,
            link,
            middle,
            pull(second, links, middle).map((one) => weight * one),
            out,
          );
        }
        for (const { place, share: part, span, surface } of points) {
          const mass: number = ((share / wet) * part * density * volume) / 8;
          if (mass === 0) continue;
          const weight: readonly number[] = pull(second, links, place);
          // A block that is in by the depth `d` swings with the root of `g / d`.
          const depth: number = 4 * span * wet;
          const brake: number = depth > 0
            ? 8 *
              wet *
              (1 - wet) *
              (known.settles ?? SETTLES) *
              Math.sqrt(sizeOf(weight) / depth)
            : 0;
          const normal: readonly number[] = [
            surface[4],
            surface[7],
            surface[10],
          ];
          const [solidSpeed, water]: readonly (readonly number[])[] = [
            readSpeed(frame, place),
            readSpeed(surface, place),
          ];
          const sinks: number = normal.reduce(
            (sum, one, axis) => sum + one * (solidSpeed[axis] - water[axis]),
            0,
          );
          addWrench(
            frames,
            link,
            place,
            weight.map(
              (one, axis) => -mass * (one + brake * sinks * normal[axis]),
            ),
            out,
          );
        }
        pushSolid(solid, known, share, second, frames, middle, out);
      }
    },
  };

  /** Add the push of the stream on a solid, and the lift of its spin where that is stated. */
  function pushSolid(
    { link, axes, shown, volume }: IFlowSolid,
    { drag, lift }: IAutoMovieRigFlow,
    share: number,
    second: number,
    frames: Float64Array,
    middle: [number, number, number],
    out: Float64Array,
  ): void {
    const frame: Float64Array = frames.subarray(
      FRAME * link,
      FRAME * (link + 1),
    );
    const speed: readonly number[] = readSpeed(frame, middle);
    const [ux, uy, uz]: readonly number[] = stream(second, middle).map(
      (one, axis) => speed[axis] - one,
    );
    const [wx, wy, wz]: readonly number[] = [15, 16, 17].map(
      (axis) => frame[axis] - carrier[axis],
    );
    const passes: number = sizeOf(
      axes.map((axis, index) => {
        const [x, y, z] = turnVector(frame, axis, shown[index]);
        return x * ux + y * uy + z * uz;
      }),
    );
    // Slow flow is that around the ball which shows as much on the mean.
    const wide: number = 2 *
      Math.sqrt((shown[0] + shown[1] + shown[2]) / (3 * Math.PI));
    const force: number = -share *
      (0.5 * density * (drag ?? DRAG) * passes +
      3 * Math.PI * viscosity * wide);
    const lifts: number = share * density * volume * (lift ?? 0);
    const turn: number = -share *
      Math.PI *
      viscosity *
      wide *
      wide *
      wide;
    addWrench(
      frames,
      link,
      middle,
      [
        force * ux + lifts * (wy * uz - wz * uy),
        force * uy + lifts * (wz * ux - wx * uz),
        force * uz + lifts * (wx * uy - wy * ux),
      ],
      out,
    );
    out[6 * link + 3] += turn * wx;
    out[6 * link + 4] += turn * wy;
    out[6 * link + 5] += turn * wz;
  }
}

/** The share of a solid that lies below a surface. */
function readShare(points: readonly IFlowPoint[]): number {
  return points.reduce((sum, { share }) => sum + share, 0) / points.length;
}

function sizeOf([x, y, z]: readonly number[]): number {
  return Math.sqrt(x * x + y * y + z * z);
}
