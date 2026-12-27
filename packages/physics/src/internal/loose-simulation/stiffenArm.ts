import type { ILooseSystem } from "./ILooseSystem";

/**
 * Let a rigid body that hangs on a pull resist a turn by it.
 *
 * It keeps a light body on a strong pull stable. A pull that presses towards the centre of
 * mass gets nothing, since it would push the system away from its answer.
 *
 * @param node Node of the rigid body.
 * @param arm From its centre of mass to the place of the pull, metres.
 * @param force Newtons on the body there.
 * @reference Tournier, Nesme, Gilles and Faure, Stable constrained dynamics, ACM TOG 34(4),
 *   2015, section 4: the geometric stiffness.
 */
export function stiffenArm(
  { elimination: { sizes, offsets }, values }: ILooseSystem,
  node: number,
  arm: readonly number[],
  force: readonly number[],
): void {
  const pull: number = arm[0] * force[0] +
    arm[1] * force[1] +
    arm[2] * force[2];
  if (pull <= 0) return;
  const square: number = arm[0] * arm[0] + arm[1] * arm[1] + arm[2] * arm[2];
  if (node < 0) return;
  // The turns are the last three of the six numbers of a body.
  const turns: number = offsets.get(node * sizes.length + node)! + 21;
  for (let row: number = 0; row < 3; ++row)
    for (let column: number = 0; column < 3; ++column)
      values[turns +
        6 * row +
        column] +=
        pull * ((row === column ? 1 : 0) -
        (arm[row] *
        arm[column]) / square);
}
