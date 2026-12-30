import type { IAutoMovieRigFlow } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { DRAG } from "./DRAG";
import { FRAME } from "./FRAME";
import type { IFlowPoint } from "./IFlowPoint";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFluidRival } from "./IFluidRival";
import type { IFluidSurface } from "./IFluidSurface";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import { SETTLES } from "./SETTLES";
import { addWrench } from "./addWrench";
import { listFrameSeconds } from "./listFrameSeconds";
import { prepareStream } from "./prepareStream";
import { readFlowPoints } from "./readFlowPoints";
import { readPoint } from "./readPoint";
import { readSize } from "./readSize";
import { readSpeed } from "./readSpeed";
import { turnVector } from "./turnVector";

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
  const meanFlow = { x: flow.x, y: flow.y, z: flow.z };
  const vary = prepareStream({
    flow: meanFlow,
    shear: law.shear,
    gusts: law.gusts,
  });
  const length: number = Math.sqrt(
    meanFlow.x * meanFlow.x + meanFlow.y * meanFlow.y + meanFlow.z * meanFlow.z,
  );
  const carrier: Float64Array = new Float64Array(FRAME);
  const other: Float64Array = new Float64Array(FRAME);
  /** The frame of the surface of each fluid before this one. */
  const borders: readonly Float64Array[] = rivals.map(
    () => new Float64Array(FRAME),
  );

  /** The fluids before this one that are there at a second, each with the frame of its surface. */
  function readRivals(
    second: number,
    links: readonly Float64Array[],
  ): readonly (readonly [rival: IFluidRival, frame: Float64Array])[] {
    return rivals.flatMap((rival, index) => {
      const { during: { start, end }, surface } = rival;
      if (
        second < start || (second >= end && !(second === end && end >= until))
      )
        return [];
      const frame: Float64Array = borders[index];
      if (rival.bounded) surface.read(second, links, frame);
      return [[rival, frame] as const];
    });
  }

  const flowScratch: IFlowPoint[] = [];
  /** The share of a solid that the fluids before this one leave. */
  function leave(
    solid: IFlowSolid,
    second: number,
    links: readonly Float64Array[],
    before: ReturnType<typeof readRivals>,
  ): number {
    let rest: number = 1;
    for (const [{ bounded: ends, surface, solids: reached }, frame] of before) {
      if (rest === 0) break;
      if (!reached.has(solid)) continue;
      rest -= ends
        ? Math.min(rest, readShare(readFlowPoints(solid, links[body], second, frame, surface, width, flowScratch)))
        : rest;
    }
    return rest;
  }

  const streamSurface: Float64Array | null =
    own.wave !== null ? new Float64Array(FRAME) : null;
  /** The speed of the fluid at a place, over that of the frame or the wave that takes it along. */
  function stream(
    second: number,
    place: readonly number[],
  ): [number, number, number] {
    let taken: Float64Array = carrier;
    if (own.wave !== null && streamSurface !== null) {
      streamSurface.set(carrier);
      own.wave(second, place, streamSurface);
      taken = streamSurface;
    }
    const speed: [number, number, number] = readSpeed(taken, place);
    if (length === 0) return speed;
    const [dx, dy, dz]: readonly number[] = [0, 1, 2].map(
      (axis) => place[axis] - carrier[axis],
    );
    const [ex, ey, ez] = turnVector(carrier, meanFlow, 1 / length);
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
  /** Entry, the boundary between the two layers of cells, and exit of each solid at each surface. */
  const depths = (
    second: number,
    links: readonly Float64Array[],
    sign?: number,
  ): readonly number[] => {
    const pair = sign === undefined ? undefined : Math.floor(sign / 3);
    const selected = pair === undefined ? surfaces : [surfaces[Math.floor(pair / solids.length)]];
    return selected.flatMap((surface) => {
      surface.read(second, links, other);
      const parts = pair === undefined ? solids : [solids[pair % solids.length]];
      return parts.flatMap((solid) => {
        const points: readonly IFlowPoint[] = readFlowPoints(
          solid,
          links[body],
          second,
          other,
          surface,
          width,
          flowScratch,
        );
        let lowest: number = Infinity;
        let highest: number = -Infinity;
        for (const { height, span } of points) {
          lowest = Math.min(lowest, height - span);
          highest = Math.max(highest, height + span);
        }
        if (sign === undefined) return [lowest, readShare(points) - 0.5, highest];
        return [sign % 3 === 0 ? lowest : sign % 3 === 1 ? readShare(points) - 0.5 : highest];
      });
    });
  };
  const divided: boolean = surfaces.length > 0 && solids.length > 0;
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
    entry: bounded && divided
      ? (second, links): number =>
          depths(second, links).reduce((least, one, index) => (index % 3 === 0 ? Math.min(least, one) : least), Infinity)
      : null,
    seconds: [
      ...[size, law.surface, law.level ?? null].flatMap((curve) =>
        listFrameSeconds(curve, during.start, during.end),
      ),
      ...rivals.flatMap(({ during: { start, end } }) => [start, end]),
    ],
    signs: divided ? depths : null,
    act: (second, links, out): void => {
      const frames: Float64Array = links[body];
      const before: ReturnType<typeof readRivals> = readRivals(second, links);
      own.read(second, links, carrier);
      for (const solid of solids) {
        const { link, centre, volume } = solid;
        const rest: number = leave(solid, second, links, before);
        if (rest === 0) continue;
        const frame: Float64Array = frames.subarray(
          FRAME * link,
          FRAME * (link + 1),
        );
        const middle: [number, number, number] = readPoint(frame, 0, centre);
        const known: IAutoMovieRigFlow = stated[link].flow ?? {};
        const points: readonly IFlowPoint[] = bounded
          ? readFlowPoints(solid, frames, second, carrier, own, width, flowScratch)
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
