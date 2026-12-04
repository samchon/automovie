import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkLocomoteGroundContext } from "./IWalkLocomoteGroundContext";
import { type IWalkReachGround } from "../../compose/locomotion/IWalkReachGround";
import { WALK_DESCENT_START } from "./WALK_DESCENT_START";
import { WALK_LEG_ROCKER } from "../../compose/locomotion/WALK_LEG_ROCKER";
import { prepareWalkReachGround } from "../../compose/locomotion/prepareWalkReachGround";
import { prepareWalkReachPelvis } from "../../compose/locomotion/prepareWalkReachPelvis";

/*
 * A walk's pelvis at a second under its prepared lowering: the stances placed
 * under the lowered hips, a swinging foot's claim kept only as the mark that
 * it bears no stance.
 * Parameter context: What the settling reads of the walk's plan.
 * Returns: The settled pelvis and feet, read at the action second, the scheduled
 * feet there, how much the body is walking there, the pelvis's joint angles
 * there, the prepared lowering, metres, and each foot's prepared stance pitch,
 * degrees.
 */
export function prepareWalkLocomoteLoweringPlaced(
  context: IWalkLocomoteGroundContext,
  pelvis: ReturnType<typeof prepareWalkReachPelvis>,
  ground: ReturnType<typeof prepareWalkReachGround>,
): (
  t: number,
  feet: Feet,
  amount: number,
  hips: Hips,
  drop: number,
  pitches: Readonly<Record<AutoMovieHumanSide, number>>,
  film?: number,
) => IWalkReachGround {
  const flies: boolean = context.gait.swing > 1;
  // A swinging foot bears no stance; its claim's value is not read under a
  // prepared lowering.
  function swings({ swing }: Feet[AutoMovieHumanSide]): boolean {
    return swing !== undefined && (flies || swing.u >= WALK_DESCENT_START);
  }
  return (
    t: number,
    feet: Feet,
    amount: number,
    hips: Hips,
    drop: number,
    pitches: Readonly<Record<AutoMovieHumanSide, number>>,
    film?: number,
  ): IWalkReachGround => {
    const root: IAutoMovieVector3 = context.root(t, film);
    return ground(
      root,
      pelvis(root, context.steps.yaw(t), hips, feet),
      feet,
      {
        ...(swings(feet.left) ? { left: 0 } : {}),
        ...(swings(feet.right) ? { right: 0 } : {}),
      },
      WALK_LEG_ROCKER * amount,
      undefined,
      {},
      drop,
      pitches,
    );
  };
}

/*
 * The two scheduled feet at an action second.
 */
type Feet = Record<
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkFoot.IScheduled
>;

/*
 * The pelvis's three joint angles at an action second, degrees.
 */
type Hips = readonly [number, number, number];
