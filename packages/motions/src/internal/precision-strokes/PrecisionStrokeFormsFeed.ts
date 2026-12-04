import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPrecisionStrokeFormsFeed } from "./PrecisionStrokeForms";
import { PrecisionStrokeFormsAddress } from "./PrecisionStrokeFormsAddress";

/*
 * Where a ball must be at impact for a striker standing at a stance to play a
 * row at it: the inverse of the address (`PrecisionStrokeFormsAddress`), so a
 * scene aims the feed at the stroke instead of searching for a ball the
 * stroke can reach.
 *
 * On a level floor the address is equivariant under a horizontal translation
 * of the ball and the shot together: the ball moved by T is addressed from the
 * stance moved by T. So the address of a reference ball at the asked height
 * gives the stance's offset from that ball, and the ball the stance plays is
 * the reference moved by the difference between the asked stance and the
 * reference's. The shot's direction is read from the ball, which the first
 * round only estimates from the stance, so a second round re-reads it from the
 * ball the first found; the residual is far below the stroke's contact
 * tolerance.
 * Parameter props: The striker's body, the row, the hand, the facing, the stance,
 * the ball's height and radius, the shot's target and the implement as held.
 * Returns: The ball's centre at impact, world metres.
 * As the address refuses: a row no stroke registered, or a stance from
 * which no clear contact pose exists along the implement's line.
 */
export function PrecisionStrokeFormsFeed(
  props: IPrecisionStrokeFormsFeed,
): IAutoMovieVector3 {
  let ball: IAutoMovieVector3 = {
    x: props.at.x,
    y: props.height,
    z: props.at.z,
  };
  for (let round: number = 0; round < ROUNDS; ++round) {
    const direction: IAutoMovieVector3 = horizontal(ball, props.toward);
    // A reference ball over the stance, its shot along the same direction.
    const reference: IAutoMovieVector3 = {
      x: props.at.x,
      y: props.height,
      z: props.at.z,
    };
    const stance: IAutoMovieVector3 = PrecisionStrokeFormsAddress({
      body: props.body,
      row: props.row,
      side: props.side,
      yaw: props.yaw,
      ball: reference,
      radius: props.radius,
      toward: {
        x: reference.x + direction.x,
        y: props.toward.y,
        z: reference.z + direction.z,
      },
      ...(props.held === undefined ? {} : { held: props.held }),
    });
    ball = {
      x: reference.x + props.at.x - stance.x,
      y: props.height,
      z: reference.z + props.at.z - stance.z,
    };
  }
  return ball;
}

/*
 * The horizontal unit direction from a point to the shot's target.
 */
function horizontal(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieVector3 {
  const x: number = to.x - from.x;
  const z: number = to.z - from.z;
  const length: number = Math.hypot(x, z);
  return { x: x / length, y: 0, z: z / length };
}

/*
 * The rounds the shot's direction is re-read from the ball found.
 */
const ROUNDS: number = 2;
