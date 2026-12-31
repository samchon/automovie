import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieVector3,
  IAutoMovieSweptCollision,
} from "@automovie/interface";

import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import { prepareClearance } from "../clearance/prepareClearance";
import { prepareClearanceGrounds } from "../clearance/prepareClearanceGrounds";
import { proveClearance } from "../clearance/proveClearance";

/**
 * Prove that two rigid bodies which slide and turn evenly keep within a depth, or give the
 * first sample that goes deeper.
 *
 * The share of the interval is the one parameter of the general proof of clearance, which
 * takes solids of any shape. Its first interval reads both ends, and each further one adds
 * the middle of an interval that was not clear yet.
 */
export function measureSweep(input: IAutoMovieSweptCollision.IProps): IAutoMovieSweptCollision.IResult {
  const { first, second, startSeconds, endSeconds, maxPenetration, tolerance, maxIntervals } = input;
  const seconds: number = endSeconds - startSeconds;
  let placed: number = 0;
  // The length of the interval can overflow, and no share of an infinite one is a second.
  const lasts: boolean = seconds > 0 && seconds < Infinity;
  if (
    first === null || second === null || !lasts || maxPenetration < 0 || tolerance <= 0
  )
    return defer(
      "unsupported-motion",
      "A body or its motion is not known, the interval has no length, the depth is below 0 or the tolerance is not above 0.",
      "Give both bodies with their motion, an interval with a length, a depth from 0 and a tolerance above 0.",
    );
  if (maxIntervals < 1)
    return defer("budget", "No interval may be examined.", "Allow at least one interval.");

  const bodies: readonly IAutoMovieSweptCollision.IBody[] = [first, second];
  const slides: readonly number[] = bodies.map(({ shift }) =>
    AutoMovieGeometryVector3.length(shift),
  );
  const turns: readonly number[] = bodies.map(({ turn }) =>
    AutoMovieGeometryVector3.length(turn),
  );
  const preparedResult = prepareClearance({
    links: bodies.map(({ solids }) => ({ parent: -1, line: null, solids })),
  });
  const prepared = preparedResult.value;
  /** Metres that a point of one body can go against the other. */
  const way: number = bodies.reduce((sum, _, k) => {
    const [x, y, z, radius]: readonly number[] = [...prepared.balls.slice(4 * k, 4 * k + 4)];
    return sum + slides[k]! +
      (turns[k] === 0 ? 0 : turns[k]! * (AutoMovieGeometryMath.hypot(x!, y!, z!) + radius!));
  }, 0);
  const provedResult = proveClearance(prepareClearanceGrounds()(prepared), {
    pairs: [{ type: "apart", a: 0, b: 1, gap: -maxPenetration }],
    domain: [{ from: 0, to: 1 }],
    place,
    vary: ([from], [to], out): void =>
      bodies.forEach((_, k) => out.set([slides[k]! * (to! - from!), turns[k]! * (to! - from!), 0], 3 * k)),
    bend: (_from, _to, out): void =>
      bodies.forEach((_, k) => out.set([slides[k]!, 0, turns[k]!, 0], 4 * k)),
    slack: tolerance,
    // Nothing goes further than the tolerance in this share, so a finer one tells no more.
    resolution: Float64Array.of(way < Infinity ? tolerance / Math.max(way, tolerance) : 1),
    until: "first",
    most: maxIntervals + 1,
  });
  const answer: AutoMoviePhysicsClearanceProof.IAnswer = provedResult.value[0]!;
  const inputErrors: readonly (Extract<IAutoMovieSweptCollision.IResult, { readonly success: false }>["errors"][number])[] = [
    ...(preparedResult.success ? [] : preparedResult.errors.map(asCollisionError)),
    ...(provedResult.success ? [] : provedResult.errors.map(asCollisionError)),
  ];

  const basis: IAutoMovieSweptCollision.IBody["basis"] = bodies.every(
    (body) => body.basis === "displayed",
  )
    ? "displayed"
    : "proxy";
  if (answer.type === "clear" && inputErrors.length === 0)
    return { success: true, value: { type: "clear", basis, compared: placed - 1 } };
  for (const { from, to, worst } of answer.spans)
    if (worst !== null)
      return {
        success: true,
        value: {
          type: basis === "proxy" ? "proxy" : "confirmed",
          seconds: secondsAt(worst.at),
          startSeconds: secondsAt(from),
          endSeconds: secondsAt(to),
          separation: worst.distance,
          point: AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(worst.pointA, worst.pointB), 0.5),
          compared: placed - 1,
        },
      };
  if (answer.type === "untested" || inputErrors.length > 0)
    return defer(
      "unsupported-motion",
      answer.reason ?? "No distance of these solids is known.",
      "Give each body a solid whose distance to the other one can be read, and a motion with a bound.",
      inputErrors,
    );
  return placed > maxIntervals
    ? defer(
        "budget",
        `The ${maxIntervals} intervals were used up.`,
        "Allow more intervals, or ask for a shorter time.",
      )
    : defer(
        "precision",
        "The bodies come so near to the allowed depth that the tolerance does not tell on which side they are.",
        "State another tolerance.",
      );

  function place([share]: Float64Array, out: Float64Array): void {
    ++placed;
    bodies.forEach(({ place: { position, rotation }, shift, turn }, k) => {
      const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
        position,
        AutoMovieGeometryVector3.scale(shift, share!),
      );
      const at = AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.fromAxisAngleVector(AutoMovieGeometryVector3.scale(turn, share!)),
        rotation,
      );
      out.set([x, y, z, at.x, at.y, at.z, at.w], 7 * k);
    });
  }

  function secondsAt([share]: Float64Array): number {
    return startSeconds + share! * seconds;
  }

  function defer(
    kind: IAutoMovieSweptCollision.Deferral,
    reason: string,
    fix: string,
    causes: readonly (Extract<IAutoMovieSweptCollision.IResult, { readonly success: false }>["errors"][number])[] = [],
  ): IAutoMovieSweptCollision.IResult {
    const compared: number = Math.max(placed - 1, 0);
    return {
      success: false,
      value: { type: "deferred", reason: kind, compared },
      errors: causes.length > 0
        ? causes
        : [
            {
              domain: "collision",
              severity: "error",
              path: "",
              kind,
              value: compared,
              expected: "Two bodies whose whole motion can be compared within the intervals",
              reason,
              fix,
            },
          ],
    };
  }

  function asCollisionError(
    err: {
      readonly segments: readonly (string | number)[];
      readonly path: string;
      readonly value: unknown;
      readonly expected: string;
      readonly reason: string;
      readonly fix: string;
    },
  ): Extract<IAutoMovieSweptCollision.IResult, { readonly success: false }>["errors"][number] {
    const path: string = err.segments.length > 0
      ? err.segments[0] === "links" && (err.segments[1] === 0 || err.segments[1] === 1)
        ? [err.segments[1] === 0 ? "first" : "second", ...err.segments.slice(2)].join(".")
        : err.segments.join(".")
      : err.path;
    return {
      domain: "collision",
      severity: "error",
      path,
      kind: "unsupported-motion",
      value: err.value,
      expected: err.expected,
      reason: err.reason,
      fix: err.fix,
    };
  }
}
