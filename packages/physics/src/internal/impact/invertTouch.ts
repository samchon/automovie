import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IFinding } from "../findings/IFinding";
import type { IImpactBody } from "./IImpactBody";
import type { IImpactContact } from "./IImpactContact";
import { STILL } from "./STILL";
import { readMassCentre } from "./readMassCentre";
import { solveDiskFriction } from "./solveDiskFriction";
import { solveSymmetric } from "./solveSymmetric";
import { solveTouch } from "./solveTouch";
import { tellImpact } from "./tellImpact";

/** What both do before a touch, along its normal and its own directions. */
interface IArrival {
  /** Speed of `b` against `a` along the normal, below 0 while they come nearer. */
  readonly closing: number;

  /** The same across the normal. */
  readonly slip: readonly [number, number];
}

/** Least share of the greatest mobility across the normal that is tried as a slip left for each unit of the push. */
const LEAST: number = 1 / 16;

/**
 * Find the speed across a touch from which the body `b` leaves as wanted.
 *
 * The push follows from the mass of `b` and the change of its speed. It must turn `b` as
 * wanted and lie inside the friction. What the touch does at the end is known then, so
 * its speeds before follow from the mobility at the touch without a search: across the
 * normal from the friction at the end, along it from the push that stopped both, whose
 * own friction is known once the speed across is.
 *
 * A push outside the friction is replaced by the nearest one inside, which has the same share
 * along the normal. A turning that this push does not give stays as the push makes it.
 *
 * Such a push lies on the rim of the friction, where any slip against it may be left at the end.
 * Where a push across the normal moves both along it too, both may stop at a smaller push already
 * before friction has turned the slip, and then the touch ends there. So the least slip
 * is taken, by doubling, from which the touch itself gives this push. With a great one the friction
 * keeps its direction, and one push alone stops both.
 *
 * Where the other side carries mass far from the line of the push, friction may drive its
 * point away along the normal. Then the surfaces would have to part already before a touch
 * that ends in this push, and no arrival gives it.
 *
 * @param target The body `b`, with what the declared pushes did to it.
 * @param axes Normal and the two directions across it.
 * @param origin The common point of moments of `b`, metres.
 * @param told What is wrong. It is added to.
 * @returns Speed of `b` against `a` along each axis before the touch, or `null` when no arrival
 *   gives a push along the normal.
 */
export function invertTouch(
  wanted: AutoMoviePhysicsImpact.IWanted,
  target: IImpactBody,
  contact: IImpactContact,
  axes: readonly [Vector, Vector, Vector],
  point: Vector,
  origin: Vector,
  told: IFinding[],
): readonly [number, number, number] | null {
  const { mass, centre, linear, angular } = readMassCentre(target, origin);
  const asked: Vector = V.scale(V.subtract(wanted.linear, linear), mass);
  const [along, aside, over]: readonly number[] = axes.map((axis) =>
    V.dot(asked, axis),
  );
  const rubbed: number = Math.sqrt(aside * aside + over * over);
  const { friction, restitution, stated, normal, values, coupling, direction: [cosine, sine] } = contact;
  const slides: boolean = !(along >
    0) ||
    rubbed > friction * along * (1 +
    STILL);
  if (slides && !(along > 0)) {
    tellSlide(false);
    return null;
  }
  /** Tell by how much the push misses the friction, and whether the nearest one is taken. */
  function tellSlide(taken: boolean): void {
    const angle: number = Math3.degrees(
      Math3.atan2(rubbed, along) - (friction === Infinity ? Math.PI / 2 : Math3.atan2(friction, 1)),
    );
    told.push(tellImpact(
      "missed", angle, "A departure that a push inside the friction of the touch gives",
      `The push that this departure needs lies ${angle.toPrecision(4)} degrees outside the friction of touch ${wanted.touch}. ${taken ? "The nearest push inside it is taken." : along > 0 ? "No arrival gives the nearest push inside it, so the wish is left out." : "It pulls, so the wish is left out."}`,
      "Turn the normal of the touch toward the change of speed that is wanted, give the pair more friction, or ask for another departure.",
    ));
  }
  const share: number = slides ? (friction * along) / rubbed : 1;
  const [x, y]: readonly [number, number] = [share * aside, share * over];
  const push: Vector = slides
    ? V.addScaled(V.addScaled(V.scale(axes[0], along), axes[1], x), axes[2], y)
    : asked;

  const arm: Vector = V.subtract(point, origin);
  const turned: Vector = V.cross(arm, push);
  const change: Float64Array = solveSymmetric(
    target.mass,
    Float64Array.of(turned.x, turned.y, turned.z, push.x, push.y, push.z),
  );
  const spin: Vector = V.add(
    angular,
    V.create(change[0], change[1], change[2]),
  );
  if (wanted.angular && !slides) {
    const goal: Vector = V.scale(wanted.angular, Math3.radians(1));
    const reach: number = V.distance(point, centre);
    const greatest: number = Math.max(
      V.length(goal),
      V.length(angular),
      reach > 0 ? V.length(wanted.linear) / reach : 0,
    );
    if (V.distance(goal, spin) > STILL * greatest) {
      const given: Vector = V.scale(spin, Math3.degrees(1));
      told.push(tellImpact(
        "missed", [given.x, given.y, given.z], "A turning that the push at this point gives",
        `The push that gives the wanted speed at touch ${wanted.touch} turns the body otherwise than wanted. The speed is given, and the turning is that of the push.`,
        "Move the point of the touch, or leave the turning free.",
      ));
    }
  }

  const across: readonly [number, number] = [
    cosine * x + sine * y,
    cosine * y - sine * x,
  ];
  const first: number = along / (1 + restitution);
  /** The arrival after which a slip of this size for each unit of the push across is left. */
  function arrive(left: number): IArrival {
    const slip: readonly [number, number] = [
      -(coupling[0] * along + (values[0] + left) * across[0]),
      -(coupling[1] * along + (values[1] + left) * across[1]),
    ];
    const { push: held } = solveDiskFriction(
      values,
      [slip[0] + coupling[0] * first, slip[1] + coupling[1] * first],
      friction * first,
    );
    return {
      slip,
      closing: stated
        ? -(normal * along + coupling[0] * across[0] + coupling[1] * across[1]) / (1 + restitution)
        : -(normal * first + coupling[0] * held[0] + coupling[1] * held[1]),
    };
  }
  function turnBack(
    { closing, slip }: IArrival,
  ): readonly [number, number, number] {
    return [
      closing,
      cosine * slip[0] - sine * slip[1],
      sine * slip[0] + cosine * slip[1],
    ];
  }
  if (slides) {
    for (
      let [count, left]: [number, number] = [0, 0];
      count <= TRIES;
      ++count, left = Math.max(LEAST * values[0], 2 * left)
    ) {
      const arrival: IArrival = arrive(left);
      if (!(arrival.closing < 0)) continue;
      const before: readonly [number, number, number] = turnBack(arrival);
      const stopped: readonly number[] = solveTouch(
        contact,
        before,
        stated ? -restitution * arrival.closing : 0,
        null,
      );
      const given: readonly number[] = stated
        ? stopped
        : solveTouch(contact, before, 0, (1 + restitution) * stopped[0]);
      if (
        ![along, x, y].every((value, k) => Math.abs(given[k] - value) <= STILL * along)
      )
        continue;
      tellSlide(true);
      return before;
    }
    tellSlide(false);
    return null;
  }
  const arrival: IArrival = arrive(0);
  const { closing } = arrival;
  if (!(closing < 0)) {
    told.push(tellImpact(
      "missed", closing, "A push that ends an approach",
      `Before a touch that gives this departure the surfaces of touch ${wanted.touch} would part at ${closing.toPrecision(4)} m/s, so they never meet. The wish is left out.`,
      "Ask for a departure nearer to the normal of the touch, or strike with a link whose mass lies nearer behind the touch.",
    ));
    return null;
  }
  return turnBack(arrival);
}

/** How often that slip is doubled. At the end the slip of the touch itself is a ten-millionth of it. */
const TRIES: number = 28;
