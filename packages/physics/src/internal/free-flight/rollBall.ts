import { AutoMovieGeometryVectorsOperations as Vec } from "@automovie/geometry";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactContact } from "../impact/IImpactContact";
import { prepareContact } from "../impact/prepareContact";
import { readSliding } from "../impact/readSliding";
import { solveTouch } from "../impact/solveTouch";
import { spanTouch } from "../impact/spanTouch";
import { FRAME } from "../influence/FRAME";
import { readMoveFrame } from "../influence/readMoveFrame";
import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { STATE } from "./STATE";
import { holdRoot } from "./holdRoot";
import { prepareArc } from "./prepareArc";
import { preparePatch } from "./preparePatch";
import { readGap } from "./readGap";
import { readPassing } from "./readPassing";
import { readPull } from "./readPull";
import { rollOnLevel } from "./rollOnLevel";
import { writeRoot } from "./writeRoot";

/** Share of a step below which its end counts as that of the whole one. */
const WHOLE: number = 1 / 1024;

/**
 * Move a ball for one step on a solid that bears it.
 *
 * The surface first ends what would press the ball into it. Friction against its slip turns the ball until the slip
 * is gone. From then on it rolls, and the push that lies ahead of the touch slows it until it rests. Within a
 * step each of these is one constant rate, so the step ends exactly where the kind changes, and on an even floor the
 * whole way is the known formula.
 *
 * Surface and direction are read anew in each step. So a slope, a round ground, an edge and a floor that moves are no
 * other cases, and a ball that is too fast for a crest flies off it.
 *
 * What slides or spins has the friction of a touch in motion. What keeps a roll has that of one at
 * rest, because the lowest point of a ball that rolls stands still.
 *
 * @param still Speed that counts as none, metres per second.
 * @returns `null` when the ball leaves the surface.
 * @reference [pooltool](https://github.com/ekiefl/pooltool): the kinds of movement of a ball and their order
 */
export function rollBall(
  given: IFlightCase,
  solid: number,
  state: Float64Array,
  start: number,
  end: number,
  still: number,
  patches: Map<number, (press: number) => number>,
): IRoll | null {
  const { body, mass, solids, outside, near } = given;
  const other: AutoMoviePhysicsFlight.ISolid = solids[solid];
  const response = other.response as AutoMoviePhysicsImpact.IResponse;
  const radius: number = given.ball!;
  const sliding: number = readSliding(response);
  const shape: Float64Array = new Float64Array(15);
  body.read(start, shape);
  const inertia: number = (shape[6] + shape[7] + shape[8]) / 3;
  if (
    end - start > PICTURE &&
    shape[0] === 0 &&
    shape[1] === 0 &&
    shape[2] === 0
  ) {
    const level = rollOnLevel(
      given,
      solid,
      state,
      start,
      end,
      still,
      inertia,
      sliding,
    );
    if (level) return level;
  }
  const cached = patches.get(solid);
  const wide = cached ?? preparePatch(response, radius);
  if (!cached) patches.set(solid, wide);
  const frame: Float64Array = new Float64Array(FRAME);

  /** Speed of the lowest point against the solid, and that of the solid there. */
  function pass(
    own: Float64Array,
    second: number,
    normal: readonly number[],
  ): { readonly slip: readonly number[]; readonly speed: readonly number[] } {
    const arm: readonly number[] = normal.map((one) => -radius * one);
    const spin: readonly [number, number, number] = Vec.cross(own.subarray(10, 13), arm);
    const at: Float64Array = own.slice();
    for (let axis: number = 0; axis < 3; ++axis) {
      at[axis] += arm[axis];
      at[7 + axis] += spin[axis];
    }
    const slip: readonly number[] = readPassing(other, second, at);
    return { slip, speed: slip.map((one, axis) => at[7 + axis] - one) };
  }

  /** @param stops Whether the slip or the roll ends with this step. */
  function attempt(
    most: number,
    stops: "slip" | "roll" | "spin" | null,
  ): IRoll | null {
    const { length, pull, twist } = readPull(given, state, start, most);
    const to: number = end - start - length < WHOLE * length
      ? end
      : start + length;
    const free: Float64Array = new Float64Array(STATE);
    prepareArc({ state, start, end: to, pull, twist }).read(to, free);
    const touch: IFlightTouch = readGap(
      given,
      holdRoot(writeRoot(body, to, free, 1), to),
      solid,
      to,
    );
    const { gap, normal } = touch;
    if (gap === Infinity) return null;
    const [nVec, t1Vec, t2Vec] = spanTouch({
      x: normal[0],
      y: normal[1],
      z: normal[2],
    });
    const n: readonly [number, number, number] = [nVec.x, nVec.y, nVec.z];
    const t1: readonly [number, number, number] = [t1Vec.x, t1Vec.y, t1Vec.z];
    const t2: readonly [number, number, number] = [t2Vec.x, t2Vec.y, t2Vec.z];
    const flat = (one: ArrayLike<number>): readonly number[] => {
      const over: number = Vec.dot(one, n);
      return [0, 1, 2].map((axis) => one[axis] - over * n[axis]);
    };
    const [before, after] = [
      pass(state, start, n),
      pass(free, to, n),
    ];
    const closing: number = Vec.dot(after.slip, n);
    const press: number = -mass * closing;
    const supported = press > 0;
    if (!supported) return null;
    readMoveFrame(other, to, frame, 0);
    const turned: number = Vec.dot(frame.subarray(15, 18), n);

    // Friction ends the slip, or takes from it what it can, via the shared impact contact solver.
    const s1: number = Vec.dot(after.slip, t1);
    const s2: number = Vec.dot(after.slip, t2);
    const pace: number = Math.sqrt(s1 * s1 + s2 * s2);
    const slid: boolean = Vec.norm(flat(before.slip)) > still;
    const tangential: number = 1 / mass + (radius * radius) / inertia;
    const needed: number = pace / tangential;
    const coeff: number = slid ? sliding : response.friction;
    const slides: boolean = needed > coeff * press && stops !== "slip";
    if (
      slid &&
      !slides &&
      stops === null &&
      needed < (1 -
      WHOLE) * sliding * press
    )
      return attempt((length * needed) / (sliding * press), "slip");
    const block: Float64Array = Float64Array.of(
      1 / mass,
      0,
      0,
      0,
      tangential,
      0,
      0,
      0,
      tangential,
    );
    const contact: IImpactContact = prepareContact(0, block, 0, {
      friction: stops === "slip" ? Infinity : coeff,
      restitution: 0,
      stated: response.stated,
    });
    const [pn, pt1, pt2] = solveTouch(contact, [closing, s1, s2], 0, null);
    const speed: number[] = [0, 1, 2].map(
      (axis) => free[7 + axis] + (pn * n[axis] + pt1 * t1[axis] + pt2 * t2[axis]) / mass,
    );
    let spin: readonly number[] = flat(free.subarray(10, 13)).map(
      (one, axis) => one + (radius * (pt2 * t1[axis] - pt1 * t2[axis])) / inertia,
    );

    // The push ahead of the touch slows the roll. Slower than it takes in a step the ball rests.
    let kind: AutoMoviePhysicsFlight.IStretch["kind"] = "slides";
    let stands: boolean = false;
    if (!slides) {
      const began: number = Vec.norm(
        flat([0, 1, 2].map((axis) => state[7 + axis] - before.speed[axis])),
      );
      const roll: readonly number[] = flat(
        speed.map((one, axis) => one - after.speed[axis]),
      );
      const fast: number = Vec.norm(roll);
      const loss: number = (pn * other.rolling) / radius /
        (mass + inertia / (radius * radius));
      stands = stops === "roll" || fast <= loss;
      if (
        stands &&
          !slid &&
          began > still &&
          stops === null &&
          began < (1 -
          WHOLE) * (began - fast +
          loss)
      )
        return attempt((length * began) / (began - fast + loss), "roll");
      if (!slid) kind = stands && began <= still ? "rests" : "rolls";
      const share: number = stands ? 0 : 1 - loss / fast;
      const kept: readonly number[] = roll.map((one) => share * one);
      for (let axis: number = 0; axis < 3; ++axis)
        speed[axis] += kept[axis] - roll[axis];
      spin = Vec.cross(n, kept).map((one) => one / radius);
    }

    // A touch with a known firmness is a disk, whose friction brakes a spin about the normal.
    const about: number = Vec.dot(free.subarray(10, 13), n) - turned;
    const brake: number = ((2 /
      3) *
      sliding *
      pn *
      wide(pn / length)) /
      inertia;
    if (kind === "rests" && Math.abs(about) * radius > still) {
      kind = "spins";
      if (stops === null && Math.abs(about) < (1 - WHOLE) * brake)
        return attempt((length * Math.abs(about)) / brake, "spin");
    }
    const left: number = stops === "spin"
      ? 0
      : Math.sign(about) * Math.max(0, Math.abs(about) - brake);
    const last: Float64Array = Float64Array.of(
      ...speed,
      ...spin.map((one, axis) => one + (turned + left) * n[axis]),
    );

    // Where nothing changes any more one step holds all that is left.
    if (
      stands && (kind === "rests" ||
        (kind === "spins" &&
        brake === 0)) && !outside && Math.abs(gap) <= near && Vec.norm(state.subarray(7, 10)) === 0
      && standsWithin(other, start, end)
    )
      return {
        kind,
        touch,
        way: prepareArc({ state, start, end, pull: [0, 0, 0], twist: [0, 0, 0] }),
      };
    const seconds: number = to - start;
    // The speeds at both ends give the way. What it still misses of the surface is laid under it.
    const reached: readonly number[] = [0, 1, 2].map(
      (axis) => state[axis] + (seconds * (state[7 + axis] + last[axis])) / 2 - free[axis],
    );
    const miss: number = -(gap + Vec.dot(reached, n));
    const rate = (at: number): readonly [number, number, number] => [0, 1, 2].map(
      (axis) => (last[at + axis] - state[7 + at + axis]) / seconds,
    ) as unknown as readonly [number, number, number];
    return {
      kind,
      touch,
      way: prepareArc({
        state,
        start,
        end: to,
        pull: rate(0),
        twist: rate(3),
        shift: [miss * n[0], miss * n[1], miss * n[2]],
      }),
    };
  }
  return attempt(Math.min(PICTURE, end - start), null);
}

/** One step of a ball on a surface. */
interface IRoll {
  readonly way: IFlightWay;
  readonly kind: AutoMoviePhysicsFlight.IStretch["kind"];

  /** Where it lies at the end of the step. */
  readonly touch: IFlightTouch;
}
