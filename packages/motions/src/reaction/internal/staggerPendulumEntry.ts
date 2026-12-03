import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBalanceCentre } from "../../compose/internal/prepareHumanBalanceCentre";
import { StrikingTarget } from "../../striking/internal/StrikingTarget";
import { staggerBounds } from "./staggerBounds";
import { staggerKnots } from "./staggerKnots";
import { prepareHumanFootSole } from "../../posture/internal/prepareHumanFootSole";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * The entry geometry a stagger's pendulum starts from (`StaggerPendulum`),
 * prepared once from the body and the entry alone.
 */
export namespace staggerPendulumEntry {
  /*
   * The entry geometry a pendulum starts from.
   */
  export interface IFixed {
    /*
     * The pendulum's eigenfrequency, radians per second (`staggerBounds.omega`).
     */
    readonly w: number;

    /*
     * The entry's centre of mass, world metres.
     */
    readonly centre: IAutoMovieVector3;

    /*
     * The entry's root, world metres.
     */
    readonly root: IAutoMovieVector3;

    /*
     * The entry's heading's forward unit, world.
     */
    readonly forward: IAutoMovieVector3;

    /*
     * The entry's heading's unit across, to the body's left.
     */
    readonly across: IAutoMovieVector3;

    /*
     * The feet as the entry stands them.
     */
    readonly entered: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    >;

    /*
     * The narrowest the feet stand, ankle to ankle across the heading, side by
     * side with their outlines touching.
     */
    readonly width: number;

    /*
     * A sole's length along the heading.
     */
    readonly length: number;

    /*
     * The centre of mass's shift per sine of the trunk's pitch and roll on the
     * entry's feet, metres (`staggerKnots.bending`).
     */
    readonly bend: Record<"pitch" | "roll", IAutoMovieVector3>;

    /*
     * Each side's sole, read at a foot placement.
     */
    readonly soles: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanFootSole>
    >;

    /* Each entry sole placed against the floor in world metres. */
    readonly outlines: Readonly<Record<AutoMovieHumanSide, readonly IAutoMovieVector3[]>>;
  }

  /*
   * The entry's geometry a pendulum starts from, which depends on the body and
   * the entry alone: the frequency, the whole-body centre of mass (one full
   * forward-kinematics read), the root, the heading's axes, the feet, the
   * soles' narrowest side-by-side width and length, and the trunk's shift of
   * the centre of mass per sine of its tilt (`staggerKnots.bending`, three more
   * centre-of-mass reads).
   * Parameter body: The body.
   * Parameter entry: The posture the push meets.
   * Returns: The fixed geometry, shared by every pendulum of one search over
   * speeds and foot orders.
   */
  export function prepare(
    body: IAutoMovieMotionHumanActionContext["body"],
    entry: IAutoMovieMotionHumanActionContext["entry"],
  ): IFixed {
    const forward: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: entry.posture.yaw,
    })({ x: 0, y: 0, z: 1 });
    const across: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
    const entered: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = StrikingTarget.feet(entry);
    const soles: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanFootSole>
    > = {
      left: prepareHumanFootSole(body, "left"),
      right: prepareHumanFootSole(body, "right"),
    };
    const w: number = staggerBounds.omega(body);
    const centreOf: ReturnType<typeof prepareHumanBalanceCentre> =
      prepareHumanBalanceCentre(body);
    const centre: IAutoMovieVector3 = centreOf(entry.posture);
    const outlines: IFixed["outlines"] = {
      left: soles.left(entered.left),
      right: soles.right(entered.right),
    };
    return {
      w,
      centre,
      root: entry.posture.root,
      forward,
      across,
      entered,
      width: extent(outlines, entered, across),
      length: extent(outlines, entered, forward),
      bend: staggerKnots.bending(body, entry, centreOf),
      soles,
      outlines,
    };
  }

  /*
   * Each entry sole's ankle-relative extent along an axis, the larger of the
   * two.
   */
  function extent(
    outlines: IFixed["outlines"],
    entered: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
    axis: IAutoMovieVector3,
  ): number {
    return Math.max(
      ...(["left", "right"] as const).map(
        (side: AutoMovieHumanSide): number => {
          const along: number[] = outlines[side].map(
            (q: IAutoMovieVector3): number =>
              AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(q, entered[side].ankle), axis),
          );
          return Math.max(...along) - Math.min(...along);
        },
      ),
    );
  }
}
