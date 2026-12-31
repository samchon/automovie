import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigMass,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";
import type { IFinding } from "../findings/IFinding";
import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";
import type { ICarriedMass } from "./ICarriedMass";
import { listMassFaults } from "./listMassFaults";

/**
 * Measure how what a link carries resists turning about an axis through the
 * link's origin.
 *
 * Projects the inertia about the common centre on the axis and adds the mass
 * times the squared distance of the centre from the axis.
 *
 * @param carried What the link carries, in its own frame.
 * @reference Goldstein, Poole and Safko, Classical Mechanics, 3rd ed.,
 *   Addison-Wesley, 2002, Ch. 5: inertia tensor projection and the
 *   parallel-axis theorem.
 */
export function measureTurningInertia(
  producer: string,
  { link, axis }: Pick<AutoMoviePhysicsBeamMechanics.ISubtreeInertiaProps, "axis" | "link">,
  carried: ICarriedMass,
): IAutoMovieStagingResult<number | null, null> {
  const { mass } = carried;
  const faults: readonly IFinding[] = mass === null ? listMassFaults(carried) : [];
  const length: number = AutoMovieGeometryMath.hypot(axis.x, axis.y, axis.z);
  // The length of a long axis can overflow, and then it scales to no direction.
  const usable: boolean = length > 0 && length < Infinity;
  const findings: readonly IFinding[] = usable
    ? faults
    : [
        createFinding(
          producer, "range", [axis.x, axis.y, axis.z],
          "a nonzero hinge axis", `The axis on "${link}" has no usable direction.`,
          "Give a nonzero direction in the link frame.",
        ),
        ...faults,
      ];
  if (!usable || mass === null) return answerWith(null, findings);
  const value: number = turningInertia(mass, AutoMovieGeometryVector3.scale(axis, 1 / length));
  // Composing and projecting the masses can overflow.
  if (value < Infinity) return { success: true, value };
  return answerWith(null, [createFinding(
    producer, "range", null, "a representable turning inertia",
    `What link "${link}" carries has a turning inertia outside the numerical range.`,
    "Check the inertia tensors, distances and mass units.",
  )]);
}

function turningInertia(
  { mass, centre, moments, products }: IAutoMovieRigMass,
  axis: IAutoMovieVector3,
): number {
  const { x, y, z } = axis;
  const own: number =
    moments.x * x * x +
    moments.y * y * y +
    moments.z * z * z +
    2 * (products.x * y * z + products.y * z * x + products.z * x * y);
  const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(axis, centre);
  // A rod has no inertia about itself, and rounding can put that zero below 0.
  return Math.max(0, own) + mass * AutoMovieGeometryVector3.dot(arm, arm);
}
