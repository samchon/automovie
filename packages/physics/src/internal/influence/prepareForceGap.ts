import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { SPARE } from "../free-flight/SPARE";
import { FRAME } from "./FRAME";
import { FRAME_GAPS } from "./FRAME_GAPS";
import type { IFrameBounder } from "./IFrameBounder";
import type { IFrameGap } from "./IFrameGap";
import type { IFrameLoad } from "./IFrameLoad";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceGap } from "./IInfluenceGap";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import { addGap } from "./addGap";
import { boundSize } from "./boundSize";
import { boundTurned } from "./boundTurned";
import { chainFrameBound } from "./chainFrameBound";
import { levelGap } from "./levelGap";
import { preparePointGap } from "./preparePointGap";
import { pushGap } from "./pushGap";
import { sizeTimes } from "./sizeTimes";

/**
 * Prepare how far a force or an impulse at a frame can differ between two near states over a time.
 *
 * At the same second it only turns with the axes in which it is stated. No speed enters it.
 *
 * @param law The force in newtons, or the impulse in newton seconds.
 * @returns The bound, or `null` where nothing tells how far the frame or the axes go.
 */
export function prepareForceGap(
  { size, force, moment, at, in: axes }: Pick<AutoMoviePhysicsInfluencePreparing.ILaw.IForce, "size" | "force" | "moment" | "at" | "in">,
  { ways }: IFrameLoad,
  readPlace: IFrameReader,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  anyDirection: boolean = false,
): IInfluenceLaw["varies"] {
  const placed: ReturnType<typeof preparePointGap> = preparePointGap(at, bodies);
  const turned: IFrameBounder<IFrameGap> | null = chainFrameBound(axes, bodies, FRAME_GAPS);
  if (!turned && !anyDirection) return null;
  /** What the body carries of the push at most. */
  const share: number = ways.reduce((sum, way) => sum + way.share, 0) * (1 + SPARE);
  // The move reader normalizes its quaternion. Aimed axes can flip, but
  // both orientations are rotations even across that discontinuity.
  const rotation = axes.type === "moves" || (axes.type === "made" && axes.rule?.type === "aimed");
  const push: number = sizeTimes(share, boundTurned(force, rotation));
  const twist: number = moment ? sizeTimes(share, boundTurned(moment, rotation)) : 0;
  if (placed === null) {
    // A pure couple has the same moment about every origin. Even if
    // the frame switches carrier, each share lies between zero and one.
    if (!anyDirection || force.x !== 0 || force.y !== 0 || force.z !== 0) return null;
    return ({ second, to }) => ({
      force: levelGap(0).force,
      moment: { placed: 2 * sizeTimes(twist, boundSize(size, second, to).greatest), sped: 0, driven: 0 },
    });
  }
  return (given) => {
    const { second, to, links, gaps } = given;
    const { greatest: times }: ReturnType<typeof boundSize> = boundSize(size, second, to);
    if (times === 0) return levelGap(0);
    const place: Float64Array = new Float64Array(FRAME);
    readPlace(second, links, place);
    // A caller can place told axes from its own moving state. Without
    // a frame bound both vectors can point in opposite directions.
    const turn = turned ? turned.read(second, to, gaps).turn : 2;
    const pushed: number = sizeTimes(times, push) * (1 + SPARE);
    const all: IInfluenceGap = pushGap(
      levelGap(0),
      placed(given, place).lever(),
      pushed,
      { placed: sizeTimes(turn, pushed), sped: 0, driven: 0 },
    );
    return {
      force: all.force,
      moment: addGap(all.moment, { placed: sizeTimes(turn, sizeTimes(times, twist)), sped: 0, driven: 0 }),
    };
  };
}
