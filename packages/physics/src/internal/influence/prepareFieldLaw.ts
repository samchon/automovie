import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import { FRAME } from "./FRAME";
import { FRAME_GAPS } from "./FRAME_GAPS";
import type { IFrameBound } from "./IFrameBound";
import type { IFrameBounder } from "./IFrameBounder";
import type { IFrameGap } from "./IFrameGap";
import type { IFrameRates } from "./IFrameRates";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceBound } from "./IInfluenceBound";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import type { ILeverGap } from "./ILeverGap";
import type { IRateTime } from "./IRateTime";
import type { IRates } from "./IRates";
import { addRates } from "./addRates";
import { addWrench } from "./addWrench";
import { boundSize } from "./boundSize";
import { boundSizeRates } from "./boundSizeRates";
import { boundSpan } from "./boundSpan";
import { boundStray } from "./boundStray";
import { boundTurned } from "./boundTurned";
import { carryBound } from "./carryBound";
import { carryFrame } from "./carryFrame";
import { isFixedCurve } from "./isFixedCurve";
import { leverGap } from "./leverGap";
import { levelGap } from "./levelGap";
import { listFrameSeconds } from "./listFrameSeconds";
import { multiplyRates } from "./multiplyRates";
import { prepareFieldGap } from "./prepareFieldGap";
import { prepareFieldRates } from "./prepareFieldRates";
import { prepareFrameBound } from "./prepareFrameBound";
import { pushGap } from "./pushGap";
import { pushRates } from "./pushRates";
import { reachLink } from "./reachLink";
import { readPoint } from "./readPoint";
import { readSize } from "./readSize";
import { readSolidSphere } from "./readSolidSphere";
import { readVolumeBall } from "./readVolumeBall";
import { restBound } from "./restBound";
import { scaleRates } from "./scaleRates";
import { sizeTimes } from "./sizeTimes";
import { sumWrenchRates } from "./sumWrenchRates";
import { turnVector } from "./turnVector";
import { writeStillFrame } from "./writeStillFrame";

/**
 * Prepare a field that pulls each link by itself.
 *
 * It pulls at the centre of mass, so a body of several links is pulled apart and turned by a centre. Nearer
 * to it than the ball that has the volume of the link, the pull falls evenly to 0, as it does within a ball.
 *
 * @param body Place of the body in the request.
 * @param masses The mass of each link, kilograms.
 * @param volumeOf Gives the volume of a link, cubic metres.
 */
export function prepareFieldLaw(
  law: AutoMoviePhysicsInfluencePreparing.ILaw.IField,
  body: number,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  masses: readonly number[],
  readAxes: IFrameReader,
  volumeOf: (link: number) => number,
): IInfluenceLaw {
  const { body: number, links: own }: AutoMoviePhysicsInfluencePreparing.IBody = bodies[body]!;
  const { statement, during, size, even, central, in: axes } = law;
  const frame: Float64Array = new Float64Array(FRAME);
  const reached: readonly number[] = [...own.keys()].filter(
    (link) => reachLink(law, number, link)?.length !== 0,
  );
  /** The radius of the ball with the volume of each link that a centre pulls. */
  const balls: ReadonlyMap<number, number> = new Map(
    central === 0
      ? []
      : reached.map((link) => [link, readVolumeBall(volumeOf(link))] as const),
  );
  // On the link that carries the field the offset is a constant in
  // link axes. Subtract there, before a large translation can erase it.
  // Coincident centres give zero by the same convention as act below.
  const carried = axes.type === "link" && axes.body === number && balls.has(axes.link)
    ? localPull(axes.link, axes.at.position) : null;
  function localPull(link: number, source: IAutoMovieVector3) {
    const centre = own[link]!.centre;
    const x = source.x - centre.x, y = source.y - centre.y, z = source.z - centre.z;
    const far = Math.max(balls.get(link)!, Math.hypot(x, y, z));
    const direction = far === 0 ? { x: 0, y: 0, z: 0 } : { x: x / far, y: y / far, z: z / far };
    const peak = x === 0 && y === 0 && z === 0 ? 0
      : upperProduct(boundTurned(direction), upperDiv(upperDiv(Math.abs(central), far), far));
    return { link, direction, far, peak, total: upperSum(peak, even ? boundTurned(even) : 0) };
  }
  /** Include the size before division when an unscaled acceleration could overflow. */
  function magnitude(share: number, mass: number, far: number): number {
    const strength = central * share * mass;
    return Number.isFinite(strength) && strength !== 0
      ? strength / far / far
      : (central / far) * (share / far) * mass;
  }
  const borders: readonly (readonly [link: number, radius: number])[] = [...balls].filter(
    ([, radius]) => radius > 0,
  );
  const spheres: readonly (readonly [link: number, x: number, y: number, z: number, radius: number])[] = [...balls].flatMap((
    [link, ball],
  ) =>
    (ball > 0 ? [] : own[link].solids.map(readSolidSphere).flatMap((sphere) => (sphere ? [[link, ...sphere] as const] : []))));
  const axesBound: IFrameBounder | null = central === 0 ? null : prepareFrameBound(axes, bodies);
  /** Bound the size of the whole force. A centre pulls no link stronger than at the border of its ball. */
  function prepareForce(): IInfluenceBound | null {
    // Nothing tells how near the centre comes to a link without a volume.
    if (axesBound === null && balls.size > borders.length) return null;
    const evenly: number = even
      ? upperProduct(boundTurned(even), reached.reduce((sum, link) => upperSum(sum, masses[link]!), 0))
      : 0;
    const spot: Float64Array = new Float64Array(FRAME);
    const pulled = [...balls].map(([link, ball]) => {
      const position: IAutoMovieVector3 = own[link]!.centre;
      const at: Float64Array = new Float64Array(FRAME);
      writeStillFrame({ position, rotation: { x: 0, y: 0, z: 0, w: 1 } }, at, 0);
      return { link, ball, at, rest: restBound(position) };
    });
    return (from, to, links, bounds) => {
      const { greatest } = boundSize(size, from, to);
      if (greatest === 0) return 0;
      let sum: number = evenly;
      if (pulled.length > 0) {
        if (axesBound !== null) readAxes(from, links, frame);
        const centre: IFrameBound | null = axesBound && axesBound.read(from, to, bounds);
        const seconds: number = upperSum(to, -from);
        for (const { link, ball, at, rest } of pulled) {
          if (link === carried?.link) {
            sum = upperSum(sum, upperProduct(masses[link]!, carried.peak));
            continue;
          }
          let near: number = ball;
          if (centre !== null) {
            carryFrame(links[body], FRAME * link, at, 0, spot, 0);
            near = Math.max(near, boundSpan(frame, spot, centre, carryBound(bounds(body, link), rest), seconds).least);
          }
          const peak = near < Infinity ? upperDiv(upperDiv(Math.abs(central), near), near) : Infinity;
          sum = upperSum(sum, upperProduct(masses[link]!, peak * (1 + SPARE)));
        }
      }
      return upperProduct(greatest, sum) * (1 + SPARE);
    };
  }
  /** Bound the depth where the speed of the centre has a bound. */
  function prepareBound(): IInfluenceBound | null {
    if (axesBound === null) return null;
    const spot: Float64Array = new Float64Array(FRAME);
    const middles = spheres.map(([link, x, y, z, radius]) => {
      const position: IAutoMovieVector3 = { x, y, z };
      const at: Float64Array = new Float64Array(FRAME);
      writeStillFrame({ position, rotation: { x: 0, y: 0, z: 0, w: 1 } }, at, 0);
      return { link, radius, at, rest: restBound(position) };
    });
    return (from, to, links, bounds) => {
      readAxes(from, links, frame);
      const centre: IFrameBound = axesBound.read(from, to, bounds);
      const seconds: number = upperSum(to, -from);
      let deepest: number = -Infinity;
      for (const { link, radius, at, rest } of middles) {
        carryFrame(links[body], FRAME * link, at, 0, spot, 0);
        const { least } = boundSpan(frame, spot, centre, carryBound(bounds(body, link), rest), seconds);
        deepest = Math.max(deepest, upperSum(radius, -least));
      }
      return deepest;
    };
  }
  /** Bound the change between two near states over a time. No speed enters the pull. */
  function prepareVariation(pull: ReturnType<typeof prepareFieldGap>): IInfluenceLaw["varies"] {
    return pull && ((given) => {
      const read: ReturnType<typeof pull> = pull(given);
      return reached.reduce((sum, link) => {
        const { centre } = own[link]!;
        const place: [number, number, number] = readPoint(given.links[body]!, FRAME * link, centre);
        const moved: IFrameGap = FRAME_GAPS.carry(given.gaps(body, link), FRAME_GAPS.stay(centre));
        const goes: IFrameBound = carryBound(given.bounds(body, link), restBound(centre));
        const fixed = link === carried?.link
          ? upperProduct(carried.total, boundSize(size, given.second, given.to).greatest) : null;
        const { size: most, change } = fixed === null
          ? read(place, moved.place, balls.get(link) ?? 0, goes.speed)
          : { size: fixed, change: upperProduct(fixed, moved.turn) };
        const lever: ILeverGap = leverGap(given, place, null, boundStray(given, body, link, centre));
        return pushGap(sum, lever, sizeTimes(most, masses[link]!) * (1 + SPARE), {
          placed: sizeTimes(change, masses[link]!) * (1 + SPARE),
          sped: 0,
          driven: 0,
        });
      }, levelGap(0));
    });
  }
  /** Bound the rates where the frame of the field has some. */
  function prepareRates(pull: ReturnType<typeof prepareFieldRates>): IInfluenceLaw["rates"] {
    return pull && ((time) => {
      const { begun, ended, links }: IRateTime = time;
      const read: ReturnType<typeof pull> = pull(time);
      return sumWrenchRates(reached, (sums) => {
        for (const link of reached) {
          const { centre } = own[link]!;
          const moved: IFrameRates = links(body, link);
          const lever: IRates = scaleRates(moved.turn, upperHypot3(centre.x, centre.y, centre.z));
          const force: IRates = link === carried?.link
            ? scaleRates(multiplyRates(boundSizeRates(size, time.from, time.to), moved.turn), carried.total)
            : read({
              from: readPoint(begun[body]!, FRAME * link, centre),
              to: readPoint(ended[body]!, FRAME * link, centre),
              goes: addRates(moved.place, lever),
            }, balls.get(link) ?? 0);
          sums.set(link, pushRates(sums.get(link)!, lever, scaleRates(force, masses[link]!)));
        }
      });
    });
  }
  const rates = prepareRates(prepareFieldRates(law, bodies, readAxes));
  const varies = prepareVariation(prepareFieldGap(law, bodies, readAxes));
  // The linear interior meets the inverse-square exterior at their
  // common maximum. No location or rate of the centre is needed there.
  // A point has no such bound, however small the interval.
  let enclosure: IInfluenceLaw["enclosure"];
  if ((!rates || !varies) && borders.length > 0 && borders.length === reached.length) {
    const uniform = even ? boundTurned(even) : 0;
    const sizeAt = (scale: number, radius: number) => upperProduct(scale, upperSum(
      uniform, upperDiv(upperDiv(Math.abs(central), radius), radius) * (1 + SPARE),
    ));
    enclosure = {
      rates: rates ?? prepareRates(({ from, to }) => {
        const scale = boundSize(size, from, to).greatest;
        return (_, ball) => ({ terms: [0, 0, 0, 0, 0, 0], rest: sizeAt(scale, ball) });
      })!,
      varies: varies ?? prepareVariation(({ second, to }) => {
        const scale = boundSize(size, second, to).greatest;
        return (_, _moved, ball) => {
          const size = sizeAt(scale, ball);
          return { size, change: 2 * size, strays: 2 * size };
        };
      })!,
    };
  }
  return {
    statement, during, links: reached, doubts: reached.map(() => 0), entry: null, parts: null, rates, varies,
    ...(enclosure && { enclosure }),
    // The linear interior and inverse-square exterior meet with different
    // derivatives. End the cubic there on both entry and exit.
    signs: borders.length === 0 ? null : (second, links, sign): readonly number[] => {
      readAxes(second, links, frame);
      return (sign === undefined ? borders : [borders[sign]]).map(([link, radius]) => {
        const [x, y, z] = readPoint(links[body], FRAME * link, own[link].centre);
        return AutoMovieGeometryMath.hypot(x - frame[0], y - frame[1], z - frame[2]) - radius;
      });
    },
    even: central === 0 && !size && axes.type === "moves" && isFixedCurve(axes.move.attitude),
    seconds: [size, axes].flatMap((curve) => listFrameSeconds(curve, during.start, during.end)),
    inside: spheres.length === 0 ? null : {
      read: (second, links): readonly [link: number, depth: number] => {
        readAxes(second, links, frame);
        return spheres.reduce<readonly [link: number, depth: number]>((
          deepest,
          [link, x, y, z, radius],
        ) => {
          const [px, py, pz] = readPoint(links[body], FRAME * link, { x, y, z });
          const dx: number = px - frame[0];
          const dy: number = py - frame[1];
          const dz: number = pz - frame[2];
          const depth: number = radius - Math.sqrt(dx * dx + dy * dy + dz * dz);
          return depth > deepest[1] ? [link, depth] : deepest;
        }, [-1, -Infinity]);
      },
      bound: prepareBound(),
    },
    force: prepareForce(),
    act: (second, links, out): void => {
      const share: number = readSize(size, second);
      if (share === 0) return;
      if (even || !carried || reached.length > 1) readAxes(second, links, frame);
      for (const link of reached) {
        const place: [number, number, number] = readPoint(links[body], FRAME * link, own[link].centre);
        const mass: number = masses[link];
        if (even)
          addWrench(links[body], link, place, turnVector(frame, even, share * mass), out);
        const ball: number | undefined = balls.get(link);
        if (ball === undefined) continue;
        if (link === carried?.link) {
          if (carried.peak > 0) {
            const force = turnVector(links[body]!.subarray(FRAME * link), carried.direction, magnitude(share, mass, carried.far));
            addWrench(links[body], link, place, force, out);
          }
          continue;
        }
        const x = frame[0]! - place[0], y = frame[1]! - place[1], z = frame[2]! - place[2];
        // The centre itself has no direction and gives nothing.
        if (x === 0 && y === 0 && z === 0) continue;
        const far = Math.max(ball, Math.hypot(x, y, z));
        // The cube can overflow or vanish even for a unit acceleration.
        const pull = magnitude(share, mass, far);
        addWrench(links[body], link, place, [x / far * pull, y / far * pull, z / far * pull], out);
      }
    },
  };
}
