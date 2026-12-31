import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { carryBound } from "../influence/carryBound";
import type { IFlightBody } from "./IFlightBody";

/**
 * Bound how fast the root goes from how fast its centre of mass does.
 *
 * The root lies away from the centre by a lever that turns with the body, and that changes where the links move against
 * each other. Neither the movement nor the shape may have a knot between the two seconds.
 *
 * @param centre How fast the centre of mass goes and the body turns over that time.
 */
export function boundRoot(
  body: IFlightBody,
  centre: AutoMoviePhysicsInfluencePreparing.IPace,
  from: number,
  to: number,
): AutoMoviePhysicsInfluencePreparing.IPace {
  const shape: Float64Array = new Float64Array(15);
  body.read(from, shape);
  const { speed, acceleration }: ReturnType<NonNullable<IFlightBody["boundCentre"]>> = body.stands(from, to)
    ? { speed: 0, acceleration: 0 }
    : body.boundCentre?.(from, to) ?? { speed: Infinity, acceleration: Infinity };
  return carryBound(
    { ...centre, reach: 0 },
    {
      reach: upperSum(
        upperHypot3(shape[0]!, shape[1]!, shape[2]!),
        upperProduct(speed, upperSum(to, -from)),
      ),
      speed,
      acceleration,
      turning: 0,
      twist: 0,
    },
  );
}
