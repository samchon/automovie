import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import { FRAME_BLUR } from "./FRAME_BLUR";
import type { IFrameLoad } from "./IFrameLoad";
import type { IGapCase } from "./IGapCase";
import type { IInfluenceGap } from "./IInfluenceGap";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import type { IMovedFrame } from "./IMovedFrame";
import type { ITieWay } from "./ITieWay";
import { boundCurveMotion } from "./boundCurveMotion";
import { boundOver } from "./boundOver";
import { boundSize } from "./boundSize";
import { boundTieRange } from "./boundTieRange";
import { levelGap } from "./levelGap";
import { preparePointGap } from "./preparePointGap";
import { pushGap } from "./pushGap";
import { readSize } from "./readSize";
import { sizeTimes } from "./sizeTimes";

/**
 * Prepare how far the pull of a tie on one body can differ between two near states over a time.
 *
 * A tie that is taut in both pulls by the change of its strain and of the rate of that. One that may be slack in one of them
 * may also lose its whole pull, since its damping begins with a jump.
 *
 * The damping takes from every change of the speeds that makes the way longer. That is a loss where the body carries its
 * points whole and nothing else that the state moves carries one.
 *
 * Over a time the way, the directions, the length and the rates of all of them leave what is read at its begin. Each of these
 * factors counts with the greatest or least size that it can have by then.
 *
 * @param body Place of the body in the request.
 * @param own The points that the body carries.
 * @returns The bound, or `null` where nothing tells how far one of its points goes. It is Infinity over a time in which the length
 *   may come down to 0.
 */
export function prepareTieGap(
  law: AutoMoviePhysicsInfluencePreparing.ILaw.ITie,
  body: number,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  own: readonly (readonly [point: number, load: IFrameLoad])[],
  read: (second: number, links: readonly Float64Array[]) => ITieWay,
): {
  readonly varies: IInfluenceLaw["varies"];
  readonly range: NonNullable<IInfluenceLaw["parts"]>["range"];
} | null {
  const frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = [law.a, ...law.over, law.b];
  const bounders: NonNullable<ReturnType<typeof preparePointGap>>[] = [];
  for (const frame of frames) {
    const bounder: ReturnType<typeof preparePointGap> = preparePointGap(frame, bodies);
    if (bounder === null) return null;
    bounders.push(bounder);
  }
  const { body: number }: AutoMoviePhysicsInfluencePreparing.IBody = bodies[body]!;
  const held = own.map(([point, { ways }]) => ({
    point,
    share: ways.reduce((sum, way) => sum + way.share, 0) * (1 + SPARE),
  }));
  const [stretch, damping]: readonly [number, number] = [Math.abs(law.stretch), Math.abs(law.damping)];
  const value: Float64Array = new Float64Array(1);
  const rate: Float64Array = new Float64Array(1);
  return { varies, range: law.breaks === null ? null : range };

  function range(given: IGapCase): readonly [number, number] {
    const { points }: ITieWay = read(given.second, given.links);
    return boundTieRange(law, given, bounders.map((bounder, index) => bounder(given, points[index]!)));
  }

  function varies(given: IGapCase): IInfluenceGap {
    const { second, to, length: seconds, links } = given;
    const times: number = readSize(law.size, second);
    const { most: largest, greatest }: ReturnType<typeof boundSize> = boundSize(law.size, second, to);
    const { points, directions, excess, tension }: ITieWay = read(second, links);
    const spots = bounders.map((bounder, point) => bounder(given, points[point]!));
    /** How far the direction of each part differs, and how far it turns over the time. */
    const [turns, swings]: readonly [number[], number[]] = [[], []];
    let [way, blur, drift, slip]: [number, number, number, number] = [0, 0, 0, 0];
    /** Metres and metres per second of the whole way at the begin, how far both leave that, and its greatest rate. */
    let [long, goes, gains, fastest]: [number, number, number, number] = [0, 0, 0, 0];
    for (let part: number = 0; part + 1 < points.length; ++part) {
      const [a, b]: readonly [Float64Array, Float64Array] = [points[part]!, points[part + 1]!];
      const [p, q]: readonly [IMovedFrame, IMovedFrame] = [spots[part]!, spots[part + 1]!];
      const apart: number = (p.moved.place + q.moved.place) * (1 + SPARE);
      /** Error of the way that is read. */
      const loose: number = FRAME_BLUR * (p.moved.reach + q.moved.reach);
      const both: number = (p.goes.speed + q.goes.speed) * (1 + SPARE);
      const went: number = sizeTimes(both, seconds) * (1 + SPARE);
      const span: number = upperHypot3(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!);
      const least: number = span * (1 - SPARE) - went - loose;
      const turn: number = turnOf(apart, least - apart);
      const swing: number = turnOf(went, least);
      const passes: number = upperHypot3(b[12]! - a[12]!, b[13]! - a[13]!, b[14]! - a[14]!);
      const pulls: number = (p.goes.acceleration + q.goes.acceleration) * (1 + SPARE);
      const fast: number = boundOver(passes, pulls, seconds, both);
      turns.push(turn);
      swings.push(swing);
      way = (way + apart) * (1 + SPARE);
      blur = (blur + loose) * (1 + SPARE);
      drift = (drift + sizeTimes(turn, fast) + p.moved.drift + q.moved.drift) * (1 + SPARE);
      slip = (slip + p.moved.slip + q.moved.slip) * (1 + SPARE);
      long = (long + span) * (1 + SPARE);
      goes = (goes + went) * (1 + SPARE);
      gains = (gains + Math.min(sizeTimes(swing, fast) + sizeTimes(pulls, seconds), 2 * fast)) * (1 + SPARE);
      fastest = (fastest + fast) * (1 + SPARE);
    }
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(law.length, second, "right", value, rate);
    const winder: ReturnType<typeof boundCurveMotion> = boundCurveMotion(law.length, second, to);
    /** Metres by which the length can leave that at the begin. */
    const winds: number = sizeTimes(winder.speed, seconds) * (1 + SPARE);
    if (greatest === 0 || (excess + goes + winds + way + blur) * (1 + SPARE) <= 0) return levelGap(0);
    const shortest: number = seconds === 0 ? value[0]! : value[0]! - winds - 2 * SPARE * winder.reach;
    if (shortest <= 0) return levelGap(Infinity);

    /** Greatest rate of the length, over the length. */
    const wound: number = upperDiv(boundOver(Math.abs(rate[0]!), winder.acceleration, seconds, winder.speed), shortest);
    /** Changes of what the strain and its rate give, newtons. */
    const strained: number = (
      sizeTimes(stretch, way / shortest) +
      sizeTimes(damping, drift / shortest + sizeTimes(way / shortest, wound))
    ) * (1 + SPARE);
    const damped: number = sizeTimes(damping, slip / shortest) * (1 + SPARE);
    const begun: number = Math.max(0, tension) * (1 + SPARE) + (seconds === 0 ? 0 : tighten());
    const isDecided: boolean = way === 0 || excess - goes - winds - way - blur > 0;
    const placed: number = isDecided ? strained : begun + strained;
    // The size has to stay above 0 all the time.
    const isLoss: boolean = 2 * times - largest > 0 && law.damping >= 0 && frames.every((frame, point) =>
      (frame.type === "link" && frame.body === number) || spots[point]!.moved.slip === 0);
    let sum: IInfluenceGap = levelGap(0);
    for (const { point, share } of held) {
      const [last, next]: readonly [number, number] = [3 * point - 3, 3 * point];
      const along = (at: number, axis: number): number => directions[at + axis] ?? 0;
      const kink: number = upperHypot3(
        along(next, 0) - along(last, 0),
        along(next, 1) - along(last, 1),
        along(next, 2) - along(last, 2),
      );
      const bend: number = ((turns[point - 1] ?? 0) + (turns[point] ?? 0)) * (1 + SPARE);
      const swung: number = ((swings[point - 1] ?? 0) + (swings[point] ?? 0)) * (1 + SPARE);
      /** The greatest difference of both directions there, in either state. */
      const most: number = Math.min(2, (kink + swung + bend) * (1 + SPARE));
      const factor: number = greatest * share * (1 + SPARE);
      const sped: number = sizeTimes(factor, sizeTimes(damped, most)) * (1 + SPARE);
      sum = pushGap(
        sum,
        spots[point]!.lever(),
        sizeTimes(factor, sizeTimes(begun + strained + damped, most)) * (1 + SPARE),
        {
          placed: sizeTimes(factor, sizeTimes(placed, most) + sizeTimes(begun, bend)) * (1 + SPARE),
          sped,
          driven: isLoss ? 0 : sped,
        },
      );
    }
    return sum;

    /**
     * Bound how far the pull of the state that is read can grow over the time, before its size and as if a slack tie pulled too.
     *
     * It is `stretch (w / l - 1) + damping (w' / l - w l' / l²)` with the way `w` and the length `l`. Each factor changes by itself,
     * with the others at their greatest.
     */
    function tighten(): number {
      const longest: number = (long + goes) * (1 + SPARE);
      /** Greatest change of `1 / l`, times the least length. */
      const eased: number = winds / shortest;
      const winding: number = sizeTimes(winder.acceleration, seconds);
      return (
        sizeTimes(stretch, goes / shortest + sizeTimes(longest / shortest, eased)) +
        sizeTimes(
          damping,
          gains / shortest +
            sizeTimes(fastest / shortest, eased) +
            sizeTimes(goes / shortest, wound) +
            sizeTimes(longest / shortest, Math.min(winding / shortest, 2 * wound) + sizeTimes(2 * wound, eased)),
        )
      ) * (1 + SPARE);
    }
  }
}

/** Bound how far the direction between two points turns while the way between them changes by some metres and stays above others. */
function turnOf(apart: number, least: number): number {
  if (apart === 0) return 0;
  return least > 0 ? Math.min(2, upperDiv(apart, least)) : 2;
}
