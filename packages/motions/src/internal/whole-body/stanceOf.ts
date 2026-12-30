import type { IAutoMovieStagingNumber } from "@automovie/interface";

import type { IAutoMovieMotionBend } from "../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionPose } from "../../primitives/act/IAutoMovieMotionPose";
import type { IShown } from "../expression/IShown";
import { bendsOf } from "./bendsOf";
import type { floorWays } from "./floorWays";
import { standsOn } from "./standsOn";

/**
 * Hips, chest, feet and joints of a position, as the wishes of one moment. What its arms and hands
 * do is a further statement.
 *
 * @param carries Further bodies whose weight counts with that of the body.
 */
export function stanceOf(
  who: standsOn.IStanding,
  { over, bears, hips, leans, chest = bears === undefined && leans === undefined
    ? hips
    : null, feet = [], bends = {} }: stanceOf.IPose,
  carries?: readonly string[],
  standing = standsOn(who),
): stanceOf.IStance {
  const { hipsAt, massOver, chestAt, trunkAt } = standing;
  // The centre of mass over what bears it carries an upright trunk, unless the position says another one.
  const lean: IAutoMovieStagingNumber | null = leans !== undefined
    ? leans
    : bears === undefined || chest !== null
      ? null
      : 0;
  const placed = hips ?? (bears === undefined ? null : OPEN_HIPS);
  return {
    root: placed === null ? null : hipsAt(placed, over),
    named: [
      ...(bears === undefined ? [] : [massOver(bears, carries)]),
      ...(chest === null ? [] : [chestAt(chest, over)]),
      ...(lean === null ? [] : [trunkAt(lean)]),
      ...feet,
    ],
    bends: bendsOf(who.body, bends),
  };
}
export namespace stanceOf {
  /** How the body is, whatever its arms and hands do. */
  export interface IPose extends Omit<floorWays.IPosition, "name" | "arrives" | "arms" | "hands" | "sets" | "leans" | "bends"> {
    readonly leans?: IAutoMovieStagingNumber | null;
    readonly bends?: IShown<IAutoMovieStagingNumber>;
  }

  /** What is wished then. Each joint gives way to the root and the frames, and to those before it. */
  export interface IStance extends Pick<
    IAutoMovieMotionPose,
    "root" | "named"
  > {
    readonly bends: readonly IAutoMovieMotionBend[];
  }
}

/** Hips that face ahead, wherever they are. */
const OPEN_HIPS = { x: null, y: null, z: null } as const;
