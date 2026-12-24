import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

export function admitJointAxes(
  { axes, order }: IAutoMoviePhysicalJoint,
): boolean {
  const valid = (axis: string): boolean => axis === "x" ||
    axis === "y" ||
    axis === "z";
  if (
    order &&
    (order.length !== 3 ||
    !order.every(valid) ||
    new Set(order).size !== 3)
  )
    return false;
  return new Set(axes.map((row) => row.axis)).size === axes.length && axes.every((
    row,
  ) => {
    const damping: number = row.passiveDamping ?? 0;
    // A subnormal passive damping overflows its reciprocal compliance 1 / damping.
    return valid(row.axis) && row.minimum >= -Math.PI && row.minimum <= row.maximum && row.maximum <= Math.PI &&
      row.stiffness >= 0 && row.damping >= 0 && row.maximumTorque > 0 &&
      (row.reverseTorque === undefined || row.reverseTorque > 0) &&
      damping >= 0 && (!damping || !AutoMovieGeometryMath.overflowsBinary64(1 / damping));
  });
}
