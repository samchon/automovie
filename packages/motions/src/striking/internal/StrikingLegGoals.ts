import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFoot } from "../../posture/internal/HumanFoot";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";

/*
 * Authored stance leg goals and fixed-foot preparation, without a pose solve.
 */
export namespace StrikingLegGoals {
  /*
   * The original fresh goals, borrowing each supplied ankle and rotation.
   */
  export function read(
    body: IAutoMovieMotionHumanBody,
    feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
    planted: Record<AutoMovieHumanSide, boolean>,
  ): Pick<IAutoMovieMotionHumanPosture["limbs"], ReadResult> {
    const out: Pick<IAutoMovieMotionHumanPosture["limbs"], ReadOut> = {};
    for (const side of ["left", "right"] as const) {
      const foot: IAutoMovieMotionHumanFoot.IPlacement = feet[side];
      const hint: IAutoMovieVector3 = bend(body, foot);
      const bearing: boolean = planted[side];
      out[side === "left" ? "leftLeg" : "rightLeg"] = goal(
        foot.ankle,
        hint,
        foot.rotation,
        bearing,
        bearing ? humanFootOffset(body, side, "mtp") : undefined,
      );
    }
    return out;
  }

  /*
   * Prepare one unchanged body, pair of feet and planted selection.
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
    planted: Record<AutoMovieHumanSide, boolean>,
  ): () => Pick<IAutoMovieMotionHumanPosture["limbs"], PrepareResult> {
    let seeds: readonly ISeed[] | undefined;
    return (): Pick<IAutoMovieMotionHumanPosture["limbs"], PrepareResult2> => {
      if (seeds === undefined)
        seeds = (["left", "right"] as const).map(
          (side: AutoMovieHumanSide): ISeed => {
            const foot: IAutoMovieMotionHumanFoot.IPlacement = feet[side];
            const bearing: boolean = planted[side];
            return {
              side,
              point: { ...foot.ankle },
              rotation: { ...foot.rotation },
              bend: bend(body, foot),
              planted: bearing,
              contact: bearing
                ? { ...humanFootOffset(body, side, "mtp") }
                : undefined,
            };
          },
        );
      const out: Pick<IAutoMovieMotionHumanPosture["limbs"], PrepareOut> = {};
      for (const seed of seeds)
        out[seed.side === "left" ? "leftLeg" : "rightLeg"] = goal(
          { ...seed.point },
          { ...seed.bend },
          { ...seed.rotation },
          seed.planted,
          seed.contact === undefined ? undefined : { ...seed.contact },
        );
      return out;
    };
  }

  /*
   * A striking leg's knee hint: a shank above the ankle and half a shank ahead
   * along the foot's toes.
   * Parameter body: The body's shank.
   * Parameter foot: The placed foot.
   * Returns: The hint, world metres.
   */
  export function bend(
    body: IBendBody,
    foot: IAutoMovieMotionHumanFoot.IPlacement,
  ): IAutoMovieVector3 {
    const toes: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      foot.rotation,
      {
        x: 0,
        y: 0,
        z: 1,
      },
    );
    return AutoMovieEngineVector3.add(
      foot.ankle,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(toes, 0.5 * body.measure.shank),
        {
          x: 0,
          y: body.measure.shank,
          z: 0,
        },
      ),
    );
  }

  /*
   * A striking leg's goal: the ankle, its knee hint and the foot's attitude,
   * planted at its contact when the foot bears.
   * Parameter point: The ankle, world metres.
   * Parameter hint: The knee hint, world metres.
   * Parameter rotation: The foot's attitude.
   * Parameter planted: Whether the foot bears.
   * Parameter contact: The bearing contact's offset in the foot, metres.
   * Returns: The goal.
   */
  export function goal(
    point: IAutoMovieVector3,
    hint: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    planted: boolean,
    contact: IAutoMovieVector3 | undefined,
  ): IAutoMovieHumanLimbGoal {
    return {
      point,
      bend: hint,
      rotation,
      ...(planted ? { planted: true, contact } : {}),
    };
  }

  /** The `body` argument of `bend`. */
  export interface IBendBody {
    measure: Pick<IAutoMovieMotionHumanBody["measure"], "shank">;
  }

  /*
   * A private fixed-foot geometric snapshot; never a fitted pose or query
   * result.
   */
  interface ISeed {
    /*
     * Which original output goal this describes.
     */
    side: AutoMovieHumanSide;
    /*
     * Fixed world ankle, metres.
     */
    point: IAutoMovieVector3;
    /*
     * Fixed world foot rotation.
     */
    rotation: IAutoMovieQuaternion;
    /*
     * Original fixed world knee hint, metres.
     */
    bend: IAutoMovieVector3;
    /*
     * Original forefoot support selection.
     */
    planted: boolean;
    /*
     * Original MTP offset, only for a planted foot.
     */
    contact: IAutoMovieVector3 | undefined;
  }
}

/*
 * The alternatives of `PrepareOut`'s site.
 */
type PrepareOut = "leftLeg" | "rightLeg";

/*
 * The alternatives of `PrepareResult2`'s site.
 */
type PrepareResult2 = "leftLeg" | "rightLeg";

/*
 * The alternatives of `PrepareResult`'s site.
 */
type PrepareResult = "leftLeg" | "rightLeg";

/*
 * The alternatives of `ReadOut`'s site.
 */
type ReadOut = "leftLeg" | "rightLeg";

/*
 * The alternatives of `ReadResult`'s site.
 */
type ReadResult = "leftLeg" | "rightLeg";
