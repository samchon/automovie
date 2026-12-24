import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as MathOps,
} from "@automovie/geometry";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieResult,
  IAutoMovieTrajectoryIntegrationError,
} from "@automovie/interface";

import { integrateMotionTrajectoryDynamics } from "../motion-trajectory/integration/integrateMotionTrajectoryDynamics";
import type { IHangingShape } from "./IHangingShape";
import type { IShapedPendulum } from "./IShapedPendulum";
import type { IShapedPendulumProps } from "./IShapedPendulumProps";

/**
 * Prepare the swing of a body that changes its shape about a fixed level axis.
 *
 * Only weight turns the body about the axis, so its whole angular momentum
 * `L = inertia * rate + momentum` obeys
 * `dL/dt = -g * moment * sin(angle + bearing)` and never jumps, while the rate
 * does when the shape's speed jumps. The state is the angle and `L` over the
 * entered inertia, integrated once between knots under error control. A shape
 * that never changes is solved exactly by `preparePendulum`.
 *
 * @returns The swing, or the integrator's refusal.
 */
export function prepareShapedPendulum(
  props: IShapedPendulumProps,
): IAutoMovieResult<IShapedPendulum, IAutoMovieTrajectoryIntegrationError, null> {
  const { start, end, shape } = props;
  const entered: IHangingShape = shape(start, false);
  const scale: number = entered.inertia;
  const turn = (body: IHangingShape, momentum: number): number =>
    (scale * momentum - body.momentum) / body.inertia;

  const spans: IAutoMovieIntegrateMotionTrajectory.ITrajectory[] = [];
  const bottoms: number[] = [];
  let state: readonly number[] = [
    props.angle,
    props.rate + entered.momentum / scale,
  ];
  let from: number = start;
  for (const to of [...props.knots, end]) {
    const begin: number = from;
    // Inside a span the shape's speed is continuous, so the limit from before
    // is the value itself everywhere but at the span's first instant.
    const read = (second: number): IHangingShape => shape(
      Math.min(second, to),
      second > begin,
    );
    const solved = integrateMotionTrajectoryDynamics({
      start: begin,
      end: to,
      x0: state,
      // Radians and radians per second for each step: a tenth of a micrometre
      // a metre from the axis.
      tolerance: { relative: 0, absolute: 1e-7 },
      f(second, [angle, momentum]) {
        const body: IHangingShape = read(second);
        return { dx: [turn(body, momentum!), (-Gravity.STANDARD * body.moment * Math.sin(angle! + body.bearing)) / scale] };
      },
    });
    if (!solved.success)
      return { success: false, value: null, errors: solved.errors };
    const span: IAutoMovieIntegrateMotionTrajectory.ITrajectory = solved.value;
    const phase = (second: number): number => span.at(second).x[0]! +
      read(second).bearing;
    const { times } = span;
    let before: number = phase(times[0]!);
    for (let i: number = 1; i < times.length; ++i) {
      const after: number = phase(times[i]!);
      const last: number = Math.floor(Math.max(before, after) / (2 * Math.PI));
      for (
        let n: number = Math.ceil(Math.min(before, after) / (2 * Math.PI));
        n <= last;
        ++n
      ) {
        const below: number = 2 * Math.PI * n;
        // A step that begins at the bottom left it to the step before.
        if (before !== below)
          bottoms.push(MathOps.bracketedRoot((second) => phase(second) - below, times[i - 1]!, times[i]!, 1e-9));
      }
      before = after;
    }
    spans.push(span);
    state = span.at(to).x;
    from = to;
  }

  return {
    success: true,
    value: {
      bottoms,
      at(second, left) {
        let i: number = 0;
        while (
          i < spans.length - 1 && (left ? second > spans[i]!.end : second >= spans[i]!.end)
        )
          ++i;
        const [angle, momentum] = spans[i]!.at(second).x;
        return { angle: angle!, rate: turn(shape(second, left), momentum!) };
      },
    },
  };
}
