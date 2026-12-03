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

import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";

/*
 * Authored stance leg goals and fixed-foot preparation, without a pose solve.
 */
export namespace StrikingLegGoals {
  /*
   * Prepare one unchanged body, pair of feet and planted selection: each
   * foot's ankle, knee hint, attitude and bearing contact are read once.
   * Parameter body: The unchanged canonical body.
   * Parameter feet: The unchanged world ankle placements and rotations.
   * Parameter planted: The unchanged planted selection, both feet by default.
   * Returns: A reader of the two goals, a fresh record each, over the vectors
   * the preparation read.
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
    planted: Record<AutoMovieHumanSide, boolean> = { left: true, right: true },
  ): () => Pick<IAutoMovieMotionHumanPosture["limbs"], PrepareResult> {
    const left: ISeed = seed(body, "left", feet.left, planted.left);
    const right: ISeed = seed(body, "right", feet.right, planted.right);
    // Each goal owns its records, as the goals it replaces did.
    function own(seed: ISeed): IAutoMovieHumanLimbGoal {
      return goal(
        { ...seed.point },
        { ...seed.bend },
        { ...seed.rotation },
        seed.planted,
        seed.contact === undefined ? undefined : { ...seed.contact },
      );
    }
    return (): Pick<IAutoMovieMotionHumanPosture["limbs"], PrepareResult> => ({
      leftLeg: own(left),
      rightLeg: own(right),
    });
  }

  /* A pair of goals for feet with a fixed attitude and moving ankle points. */
  export function prepareLifted(
    body: IAutoMovieMotionHumanBody,
    feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
    sliding?: AutoMovieHumanSide,
  ): (
    rises: Record<AutoMovieHumanSide, number>,
    planted: Record<AutoMovieHumanSide, boolean>,
    slide?: ISlide,
  ) => Pick<IAutoMovieMotionHumanPosture["limbs"], PrepareResult> {
    const left = lift("left");
    const right = lift("right");
    const slidesLeft: boolean = sliding === "left";
    const slidesRight: boolean = sliding === "right";
    function lift(
      side: AutoMovieHumanSide,
    ): (
      rise: number,
      planted: boolean,
      slide: ISlide | undefined,
    ) => IAutoMovieHumanLimbGoal {
      const ankle: IAutoMovieVector3 = { ...feet[side].ankle };
      const rotation: IAutoMovieQuaternion = { ...feet[side].rotation };
      const offset: IAutoMovieVector3 = bendOffset(body, rotation);
      const contact: IAutoMovieVector3 = prepareHumanFootOffset(
        body,
        side,
        "mtp",
      )();
      return (rise, planted, slide): IAutoMovieHumanLimbGoal => {
        const point: IAutoMovieVector3 = {
          x: slide === undefined ? ankle.x : ankle.x + slide.x,
          y: rise === 0 ? ankle.y : ankle.y + rise,
          z: slide === undefined ? ankle.z : ankle.z + slide.z,
        };
        return goal(
          point,
          AutoMovieEngineVector3.add(point, offset),
          { ...rotation },
          planted,
          planted ? { ...contact } : undefined,
        );
      };
    }
    return (rises, planted, slide) => ({
      leftLeg: left(rises.left, planted.left, slidesLeft ? slide : undefined),
      rightLeg: right(
        rises.right,
        planted.right,
        slidesRight ? slide : undefined,
      ),
    });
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
    return AutoMovieEngineVector3.add(
      foot.ankle,
      bendOffset(body, foot.rotation),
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

  function bendOffset(
    body: IBendBody,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieVector3 {
    const toes: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      { x: 0, y: 0, z: 1 },
    );
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(toes, 0.5 * body.measure.shank),
      { x: 0, y: body.measure.shank, z: 0 },
    );
  }

  /*
   * One foot's fixed geometric snapshot.
   */
  function seed(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    foot: IAutoMovieMotionHumanFoot.IPlacement,
    bearing: boolean,
  ): ISeed {
    return {
      point: { ...foot.ankle },
      rotation: { ...foot.rotation },
      bend: bend(body, foot),
      planted: bearing,
      contact: bearing
        ? { ...prepareHumanFootOffset(body, side, "mtp")() }
        : undefined,
    };
  }

  /*
   * A private fixed-foot geometric snapshot; never a fitted pose or query
   * result.
   */
  interface ISeed {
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
 * The alternatives of `PrepareResult`'s site.
 */
type PrepareResult = "leftLeg" | "rightLeg";

interface ISlide {
  x: number;
  z: number;
}
