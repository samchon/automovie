import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarArea,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IRecordedDisturbance } from "../../internal/disturbance/internal/physical-balance/IRecordedDisturbance";
import { bindDisturbance } from "../../internal/disturbance/internal/physical-balance/bindDisturbance";
import { preparePhysicalBalanceDisturbanceSpan } from "../../internal/disturbance/internal/physical-balance/preparePhysicalBalanceDisturbanceSpan";
import type { PhysicalBalanceTypes as B } from "../../internal/disturbance/physics/dynamics/PhysicalBalanceTypes";
import { placementError } from "../../internal/inspection/placementError";

/** Timed capture-point response to a push against planted soles. */
export namespace AutoMoviePhysicsPhysicalBalance {
  export type IPrepareDisturbanceSpanInput = B.IPrepareDisturbanceSpanInput;
  export type IPrepareDisturbanceSpanFoot = B.IPrepareDisturbanceSpanFoot;
  export type IPrepareDisturbanceSpanSample = B.IPrepareDisturbanceSpanSample;
  /** Serializable path of the disturbed body. */
  export interface ISpan extends IRecordedDisturbance {
    /** Recoverable speed in metres per second when requested or needed to explain a refusal. */
    readonly maximumSpeed?: number;
  }

  /**
   * Solve ordered pushes and retain each support and swing transition.
   * Supplying an outcome request skips the speed search on success.
   */
  export function prepareDisturbanceSpan(
    input: IPrepareDisturbanceSpanInput,
    request?: { outcome?: "resist" | "drawn" | "absorb" | "step" | "fall" },
  ): IAutoMovieResult<ISpan, IAutoMovieConstraintError, null> {
    const { feet, velocity, center, mass, omega, maximumStep, gravity, floor, seconds, authored, reactionSeconds = 0 } = input;
    function fail(
      expected: string,
    ): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
      return {
        success: false,
        value: null,
        errors: [placementError("disturbance", seconds, expected)],
      };
    }
    if (!(mass > 0 &&
      omega > 0 &&
      maximumStep > 0 &&
      gravity > 0 &&
      center.y > floor &&
      reactionSeconds >= 0)
      || ![mass, omega, maximumStep, gravity, floor, seconds, reactionSeconds, ...Object.values(center),
        ...Object.values(velocity), ...Object.values(authored.position), ...Object.values(authored.velocity)].every(Number.isFinite)
      || input.pushes?.some((push) => !(push.seconds > seconds && Number.isFinite(push.seconds)
        && Object.values(push.velocity).every(Number.isFinite))))
      return fail("finite pushes in time order above the floor with positive mass, gravity, frequency and reach");
    if (feet.length < 2 || new Set(feet.map((foot) => foot.bone)).size !== feet.length ||
      feet.some(({ bone, frame: { origin, forward }, polygon, leg }) =>
        !bone || polygon.length < 3 || !(Math.hypot(forward.x, forward.z) > 0) ||
        !AutoMovieGeometryPlanarArea.measure(polygon) ||
        ![origin.x, origin.z, forward.x, forward.z].every(Number.isFinite) ||
        polygon.some(({ x, y }) => !(Number.isFinite(x) && Number.isFinite(y))) ||
        (leg && !(leg.length >= leg.height && leg.height >= 0 && Number.isFinite(leg.length)
          && Number.isFinite(leg.hip.x) && Number.isFinite(leg.hip.z)))))
      return fail("distinct planted soles with finite bearing points and reachable leg lengths");
    try {
      const record = preparePhysicalBalanceDisturbanceSpan(
        structuredClone(input),
      );
      if (
        !Number.isFinite(record.end) ||
        record.branches.some(({ time }) => !Number.isFinite(time))
      )
        return fail("a finite recovery time");
      const outcome = request?.outcome;
      const boundary = !request || record.branches.some(({ kind }) => kind === "fall") ||
        outcome === "fall" || (outcome === "step" && !record.swings.length) ||
        (outcome === "absorb" && !!record.swings.length);
      return {
        success: true,
        value: boundary
          ? { ...record, maximumSpeed: recoverySpeed(input) }
          : record,
      };
    } catch (error) {
      return fail(
        error instanceof Error ? error.message : "a solvable support polygon",
      );
    }
  }

  /** Bind once for many reads on the action clock. */
  export function bind(
    span: ISpan,
  ): (
    seconds: number,
  ) => IPrepareDisturbanceSpanSample {
    return bindDisturbance(span).sample;
  }

  /** Read a transported span at one action second. */
  export function sample(
    span: ISpan,
    seconds: number,
  ): IPrepareDisturbanceSpanSample {
    return bind(span)(seconds);
  }
}

// Beyond every sole extended by maximumStep, no reachable landing can
// contain the initial capture point. Bisect in the push direction down to
// one micrometre/second, retaining the successful side of the bracket.
function recoverySpeed(input: B.IPrepareDisturbanceSpanInput): number {
  const speed = Math.hypot(input.velocity.x, input.velocity.z);
  if (!speed) return 0;
  const x = input.velocity.x / speed;
  const z = input.velocity.z / speed;
  let far = 0;
  for (const { frame: { origin }, polygon } of input.feet)
    for (const point of polygon)
      far =
        Math.max(far, x * (origin.x - input.center.x) + z * (origin.z - input.center.z) + Math.hypot(point.x, point.y));
  const hi = (far + input.maximumStep) * input.omega;
  if (!Number.isFinite(hi)) return 0;
  return AutoMovieGeometryMath.bracketedBisection(
    (mid) => {
      const trial = preparePhysicalBalanceDisturbanceSpan({
        ...input,
        pushes: [],
        velocity: { x: x * mid, y: 0, z: z * mid },
      });
      return !trial.branches.some(({ kind }) => kind === "fall");
    },
    0,
    hi,
    1e-6,
    "lower",
  );
}
