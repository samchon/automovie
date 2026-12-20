import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

export function admitJointAxes({ axes, order }: IAutoMoviePhysicalJoint): boolean {
  const valid = (axis: string): boolean => axis === "x" || axis === "y" || axis === "z";
  if (order && (order.length !== 3 || !order.every(valid) || new Set(order).size !== 3)) return false;
  return new Set(axes.map((row) => row.axis)).size === axes.length && axes.every((row) => {
    const damping: number = row.passiveDamping ?? 0;
    return valid(row.axis) && row.minimum >= -Math.PI && row.minimum <= row.maximum && row.maximum <= Math.PI &&
      row.stiffness >= 0 && row.stiffness <= Number.MAX_VALUE && row.damping >= 0 && row.damping <= Number.MAX_VALUE &&
      row.maximumTorque > 0 && row.maximumTorque <= Number.MAX_VALUE &&
      (row.reverseTorque === undefined || (row.reverseTorque > 0 && row.reverseTorque <= Number.MAX_VALUE)) &&
      damping >= 0 && damping <= Number.MAX_VALUE && (!damping || 1 / damping <= Number.MAX_VALUE);
  });
}
