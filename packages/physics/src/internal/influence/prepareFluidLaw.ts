import type { IAutoMovieRigFlow, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { DRAG } from "./DRAG";
import { FRAME } from "./FRAME";
import type { IFlowPoint } from "./IFlowPoint";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFluidPull } from "./IFluidPull";
import type { IFluidRival } from "./IFluidRival";
import type { IFluidSurface } from "./IFluidSurface";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import type { INumberRates } from "./INumberRates";
import type { IRateTime } from "./IRateTime";
import type { IStreamShare } from "./IStreamShare";
import { SETTLES } from "./SETTLES";
import { actsAt } from "./actsAt";
import { addNumberRates } from "./addNumberRates";
import { addWrench } from "./addWrench";
import { isFixedCurve } from "./isFixedCurve";
import { listFlowParts } from "./listFlowParts";
import { listFrameSeconds } from "./listFrameSeconds";
import { prepareEntryBound } from "./prepareEntryBound";
import { prepareFluidGap } from "./prepareFluidGap";
import { prepareFluidRates } from "./prepareFluidRates";
import { preparePull } from "./preparePull";
import { prepareSoakRates } from "./prepareSoakRates";
import { readFlowPoints } from "./readFlowPoints";
import { readPoint } from "./readPoint";
import { readSpeed } from "./readSpeed";
import { readStream } from "./readStream";
import { readVolumeBall } from "./readVolumeBall";
import { turnVector } from "./turnVector";

/**
 * Prepare a fluid around the solids of one body.
 *
 * Each solid is borne at eight points by what they displace, and pushed at its middle by the
 * speed of that middle against the stream and the area that it shows. While it breaks the surface, a
 * damping settles it there.
 *
 * Against the volume `V` of the solid spread evenly over its extents, what lies below a plane surface misses by at most `V / 12`,
 * and its first moment along each axis by at most `V / 6` times the half extent there: `V / 8` since what lies in a part is taken
 * at the middle of the part, and `V / 24` for the volume that is missed.
 *
 * A centre pulls each part as the ball of its volume. With the half diagonal `e` of the part, the radius `R` of the ball and a
 * distance `d`, that misses the mean over the part by at most `4 / R²` and by `e² / (d - e)⁴` from `d > e`, both times its size.
 *
 * @param body Place of the body in the request.
 * @param solids The solids of the body that the fluid reaches.
 * @param rivals The fluids that fill their places before this one. It has what they leave of a solid.
 * @param until End of the time that is asked, which still belongs to a fluid that lasts to it.
 * @param pulls The fields that change its weight beside gravity.
 * @param vary The factor of its mean stream, which all bodies share, or `null` for 1.
 * @param width Metres of depth over which a face that lies level comes in at least, 0 where the
 *   second of its entry is a knot. Its change between two near states is bounded only above 0, where the state is not known
 *   beforehand.
 */
export function prepareFluidLaw(
  law: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
  body: number,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  solids: readonly IFlowSolid[],
  own: IFluidSurface,
  rivals: readonly IFluidRival[],
  until: number,
  gravity: IAutoMovieVector3,
  pulls: readonly IFluidPull[],
  vary: IStreamShare | null,
  width: number,
): IInfluenceLaw {
  const { links: stated }: AutoMoviePhysicsInfluencePreparing.IBody = bodies[body]!;
  const { statement, during, size, density, viscosity, bounded } = law;
  const pull: ReturnType<typeof preparePull> = preparePull(gravity, pulls, until);
  const centres: readonly IFluidPull[] = pulls.filter(({ law: { central } }) => central !== 0);
  /** The radius of the ball with the volume of each part that is borne by itself. Only a centre asks for it. */
  const balls: ReadonlyMap<IFlowSolid, number> = new Map(
    centres.length === 0 ? [] : solids.map((solid) => [solid, readVolumeBall(bounded ? solid.volume / 8 : solid.volume)] as const),
  );
  /** The balls that each centre can pull. Its pull bends where it comes into one of them. */
  const pulled = centres.map(({ during: acts, read, links: held }) => ({
    acts,
    read,
    frame: new Float64Array(FRAME),
    spots: solids.flatMap((solid) =>
      (solid.volume > 0 && held.has(solid.link)
        ? (bounded ? listFlowParts(solid) : [solid.centre]).map((spot) => ({ link: solid.link, spot, ball: balls.get(solid)! }))
        : []),
    ),
  }));
  const carrier: Float64Array = new Float64Array(FRAME);
  // Sum the displaced cells as one wrench before adding it to a force
  // already on the link. Otherwise that force rounds once per wet cell.
  const prior = new Float64Array(6);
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
      if (!actsAt(rival.during, second, until)) return [];
      const frame: Float64Array = borders[index];
      if (rival.bounded) rival.surface.read(second, links, frame);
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
    return readStream(law, vary, second, carrier, taken, place);
  }

  const reached: readonly number[] = [
    ...new Set(solids.map(({ link }) => link)),
  ];
  const surfaces: readonly IFluidSurface[] = bounded
    ? [own]
    : rivals.flatMap(({ bounded: ends, surface }) => (ends ? [surface] : []));
  const projected: boolean = width === 0 && surfaces.some(({ wave }) => wave !== null);
  // Each cell's half height contains three absolute projections. At a wave
  // they change sign independently. Split there so the bounds need not
  // carry an entire corner of the absolute value as an unknown remainder.
  const perCell: number = 3;
  const stride: number = projected ? 3 + 8 * perCell : 3;
  /** Entry, the boundary between the two layers of cells, and exit of each solid at each surface. */
  const depths = (
    second: number,
    links: readonly Float64Array[],
    sign?: number,
    entryOnly: boolean = false,
  ): readonly number[] => {
    const pair = sign === undefined ? undefined : Math.floor(sign / stride);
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
        if (entryOnly) return [lowest];
        const index: number | undefined = sign === undefined ? undefined : sign % stride;
        if (index !== undefined && index < 3)
          return [index === 0 ? lowest : index === 1 ? readShare(points) - 0.5 : highest];
        const row: number[] = [lowest, readShare(points) - 0.5, highest];
        if (projected) {
          const frame = links[body]!.subarray(FRAME * solid.link, FRAME * (solid.link + 1));
          if (index !== undefined) {
            const plane = points[Math.floor((index - 3) / perCell)]!.surface;
            const axis = turnVector(frame, solid.axes[(index - 3) % perCell]!, 1);
            return [axis[0]! * plane[4]! + axis[1]! * plane[7]! + axis[2]! * plane[10]!];
          }
          const axes = solid.axes.map((axis) => turnVector(frame, axis, 1));
          for (const { surface: plane } of points)
            for (const axis of axes)
              row.push(axis[0]! * plane[4]! + axis[1]! * plane[7]! + axis[2]! * plane[10]!);
        }
        return row;
      });
    });
  };
  const divided: boolean = surfaces.length > 0 && solids.length > 0;
  /** Metres from each centre to the borders of the balls that it pulls, 1 while its field does not act. */
  function borderOf(second: number, links: readonly Float64Array[], sign?: number): readonly number[] {
    let start = 0;
    return pulled.flatMap(({ acts, read, frame, spots }) => {
      const index = sign === undefined ? undefined : sign - start;
      start += spots.length;
      if (index !== undefined && (index < 0 || index >= spots.length)) return [];
      const chosen = index === undefined ? spots : [spots[index]!];
      if (chosen.length === 0 || !actsAt(acts, second, until)) return chosen.map(() => 1);
      read(second, links, frame);
      return chosen.map(({ link, spot, ball }) => {
        const [x, y, z]: readonly number[] = readPoint(links[body]!, FRAME * link, spot);
        return sizeOf([x! - frame[0]!, y! - frame[1]!, z! - frame[2]!]) - ball;
      });
    });
  }
  const deeps: number = stride * surfaces.length * solids.length;
  const isPulled: boolean = pulled.some(({ spots }) => spots.length > 0);
  const soakRates = prepareSoakRates(law.surface, law.level ?? null, own, bounded, body, bodies, width);
  // Between two readings the absolute slope of a wave can greatly exceed
  // its mean slope. Use both endpoints and bound the departure from their
  // chord. The surface alone decides entry only away from beds and shores.
  const depth = own.wave && !own.volume && soakRates ? (time: IRateTime): readonly [number, number] => {
    const { soak } = soakRates(time);
    let least: number = -Infinity;
    let greatest: number = -Infinity;
    for (const solid of solids)
      for (const { span, water } of soak(solid).parts) {
        const wet: INumberRates = addNumberRates(span, water.height, -1, time.seconds);
        least = Math.max(least, wet.least);
        greatest = Math.max(greatest, wet.greatest);
      }
    return [least, greatest];
  } : undefined;
  // At the root origin the rotational velocity vanishes. In a stationary
  // medium the remaining drag is a nonpositive scalar times root velocity.
  // A preceding fluid can only reduce the displaced volume.
  let buoyancy: number | undefined;
  if (
    !bounded && pulls.length === 0 && own.wave === null && !law.level &&
    law.surface.type === "moves" && isFixedCurve(law.surface.move.place) &&
    isFixedCurve(law.surface.move.attitude) &&
    law.flow.x === 0 && law.flow.y === 0 && law.flow.z === 0 &&
    density >= 0 && viscosity >= 0 &&
    reached.every((link) => {
      const { moves, flow } = stated[link]!;
      const atRoot = moves === null || (isFixedCurve(moves.place) &&
        moves.place.coefficients[0] === 0 && moves.place.coefficients[4] === 0 &&
        moves.place.coefficients[8] === 0);
      return atRoot &&
        (flow?.lift ?? 0) === 0 && (flow?.drag ?? DRAG) >= 0;
    }) &&
    solids.every(({ centre }) => centre.x === 0 && centre.y === 0 && centre.z === 0)
  ) {
    const g: number = upperHypot3(gravity.x, gravity.y, gravity.z);
    buoyancy = 0;
    for (const { volume } of solids)
      if (volume > 0)
        buoyancy = upperSum(buoyancy, upperProduct(upperProduct(density, volume), g));
  }
  return {
    statement,
    during,
    links: reached,
    even: false,
    ...(buoyancy !== undefined && { buoyancy }),
    parts: null,
    inside: null,
    // Its push has no size without the speed of the body, which only a movement that is known gives.
    force: null,
    rates: prepareFluidRates(law, body, bodies, solids, reached, soakRates, rivals, until, gravity, pulls, balls, vary, width),
    varies: width > 0
      ? prepareFluidGap(law, body, bodies, solids, own, rivals, until, pulls, pull, balls, vary, width)
      : null,
    doubts: reached.map((link) =>
      stated[link].flow?.drag === undefined ? 1 : 0,
    ),
    entry: bounded && divided
      ? {
          read: (second, links): number =>
            depths(second, links, undefined, true).reduce((least, one) => Math.min(least, one), Infinity),
          bound: () => prepareEntryBound(law, body, bodies, solids, own),
          depth,
        }
      : null,
    seconds: [size, law.surface, law.level ?? null].flatMap((curve) =>
      listFrameSeconds(curve, during.start, during.end),
    ),
    signs: !isPulled
      ? divided ? depths : null
      : (second, links, sign): readonly number[] => {
          if (sign === undefined) return [...depths(second, links), ...borderOf(second, links)];
          return sign < deeps ? depths(second, links, sign) : borderOf(second, links, sign - deeps);
        },
    act: (second, links, out): void => {
      const frames: Float64Array = links[body];
      const before: ReturnType<typeof readRivals> = readRivals(second, links);
      own.read(second, links, carrier);
      /** Read where the first solid displaces something. */
      let weigh: ReturnType<typeof pull> | undefined;
      let active = -1;
      function finishLink(): void {
        if (active < 0) return;
        for (let axis = 0; axis < 6; ++axis)
          out[active + axis] += prior[axis]!;
      }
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
        if (active !== 6 * link) {
          finishLink();
          active = 6 * link;
          for (let axis = 0; axis < 6; ++axis) {
            prior[axis] = out[active + axis]!;
            out[active + axis] = 0;
          }
        }

        if (density > 0 && volume > 0 && !bounded) {
          const weight: number = -density * volume * share;
          weigh ??= pull(second, links);
          addWrench(
            frames,
            link,
            middle,
            weigh(link, middle, balls.get(solid) ?? 0).map((one) => weight * one),
            out,
          );
        }
        for (const { place, share: part, span, surface } of points) {
          const mass: number = ((share / wet) * part * density * volume) / 8;
          if (mass === 0) continue;
          weigh ??= pull(second, links);
          const weight: readonly number[] = weigh(link, place, balls.get(solid) ?? 0);
          // A block that is in by the depth `d` swings with the root of `g / d`.
          const depth: number = 4 * span * wet;
          const brake: number = depth > 0 && wet < 1 && known.settles !== 0
            ? 8 *
              wet *
              (1 - wet) *
              (known.settles ?? SETTLES) *
              Math.sqrt(sizeOf(weight) / depth)
            : 0;
          if (brake === 0) {
            addWrench(frames, link, place, weight.map((one) => -mass * one), out);
            continue;
          }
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
        if (viscosity !== 0 || (density !== 0 && (known.drag !== 0 || (known.lift ?? 0) !== 0)))
          pushSolid(solid, known, share, second, frames, middle, out);
      }
      finishLink();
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
