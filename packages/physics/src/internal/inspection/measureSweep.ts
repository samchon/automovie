import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Quaternion,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type {
  IAutoMovieVector3,
  IAutoMovieSweptCollision as Sweep,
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
export function measureSweep(input: Sweep.IProps): Sweep.IResult {
  const { first, second, startSeconds, endSeconds, maxPenetration, tolerance, maxIntervals } = input;
  const seconds: number = endSeconds - startSeconds;
  let placed: number = 0;
  if (
    first === null || second === null ||
    !(seconds > 0 && seconds < Infinity) ||
    !(maxPenetration >= 0 && maxPenetration < Infinity) ||
    !(tolerance > 0 && tolerance < Infinity) ||
    ![first, second].every(isKnown)
  )
    return defer(
      "unsupported-motion",
      "A body, its motion, the interval, the depth or the tolerance is not given as finite numbers.",
      "Give both bodies with their motion, an interval with a length, a depth from 0 and a tolerance above 0.",
    );
  if (!(maxIntervals >= 1))
    return defer("budget", "No interval may be examined.", "Allow at least one interval.");

  const bodies: readonly Sweep.IBody[] = [first, second];
  const slides: readonly number[] = bodies.map(({ shift }) =>
    Vector.length(shift),
  );
  const turns: readonly number[] = bodies.map(({ turn }) =>
    Vector.length(turn),
  );
  const prepared = prepareClearance({
    links: bodies.map(({ solids }) => ({ parent: -1, line: null, solids })),
  }).value;
  /** Metres that a point of one body can go against the other. */
  const way: number = bodies.reduce((sum, _, k) => {
    const [x, y, z, radius]: readonly number[] = [...prepared.balls.slice(4 * k, 4 * k + 4)];
    return sum + slides[k]! +
      (turns[k] === 0 ? 0 : turns[k]! * (AutoMovieGeometryMath.hypot(x!, y!, z!) + radius!));
  }, 0);
  const answer: AutoMoviePhysicsClearanceProof.IAnswer = proveClearance(prepareClearanceGrounds()(prepared), {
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
  }).value[0]!;

  const basis: Sweep.IBody["basis"] = bodies.every(
    (body) => body.basis === "displayed",
  )
    ? "displayed"
    : "proxy";
  if (answer.type === "clear")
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
          point: Vector.scale(Vector.add(worst.pointA, worst.pointB), 0.5),
          compared: placed - 1,
        },
      };
  if (answer.type === "untested")
    return defer(
      "unsupported-motion",
      answer.reason ?? "No distance of these solids is known.",
      "Give each body a solid whose distance to the other one can be read, and a motion with a bound.",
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
      const { x, y, z }: IAutoMovieVector3 = Vector.add(
        position,
        Vector.scale(shift, share!),
      );
      const at = Quaternion.multiply(
        Quaternion.fromAxisAngleVector(Vector.scale(turn, share!)),
        rotation,
      );
      out.set([x, y, z, at.x, at.y, at.z, at.w], 7 * k);
    });
  }

  function secondsAt([share]: Float64Array): number {
    return startSeconds + share! * seconds;
  }

  function defer(
    kind: Sweep.Deferral,
    reason: string,
    fix: string,
  ): Sweep.IResult {
    const compared: number = Math.max(placed - 1, 0);
    return {
      success: false,
      value: { type: "deferred", reason: kind, compared },
      errors: [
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
}

function isKnown(
  { place: { position, rotation }, shift, turn }: Sweep.IBody,
): boolean {
  return [position, rotation, shift, turn].every((one) =>
    Object.values(one).every(Number.isFinite),
  );
}
