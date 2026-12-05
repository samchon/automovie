import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { lean as humanLoadLean } from "../../../../../packages/motions/src/internal/assisted-transitions/human-load/lean";
import { prepareInertial } from "../../../../../packages/motions/src/internal/assisted-transitions/human-load/prepareInertial";
import { prepareSustained } from "../../../../../packages/motions/src/internal/assisted-transitions/human-load/prepareSustained";
import { tips as humanLoadTips } from "../../../../../packages/motions/src/internal/assisted-transitions/human-load/tips";
import { required as humanLoadRequired } from "../../../../../packages/motions/src/internal/assisted-transitions/human-load/required";

/** A force site at the hips. */
const HIPS: IAutoMovieMotionHumanSustainedForce["at"] = {
  type: "bone",
  bone: "hips",
  point: { x: 0, y: 0, z: 0 },
};

/**
 * `HumanLoad` computes balancing lean, inertial force in an accelerated frame,
 * tipping, required friction and active sustained forces. Tipping compares `h
 * |a| / g` with the half-base. Required friction divides the horizontal
 * acceleration magnitude by `g + a_y`.
 *
 * Scenarios:
 *
 * 1. 70 kg with its centre at 1 m holding 20 kg 0.5 m ahead leans back `asin(1 /
 *    7)`; a load its weight cannot balance gives none.
 * 2. An accelerated frame pushes a 70 kg body back by 70 times its acceleration.
 * 3. At 1 m over a 0.5 m half base, 6 m/s² tips and 4 m/s² does not.
 * 4. A level 5 m/s² needs `5 / g` of friction; falling freely, any is too little.
 * 5. The sum on `a` at 1 s is its two sustained forces' values, not its impulse
 *    nor `b`'s force.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The fixture separates balancing lean, inertial force, tipping, required friction, and aggregation of one subject's active sustained forces.
 * @evidence contracts/development/testing.md#behavioral-verification Runs `HumanLoad` operations on typed loads, accelerations and forces and checks physical components and absence for an infeasible lean. The sustained read also distinguishes an impulse and another actor.
 * @evidence contracts/development/testing.md#independent-expectations A 20 kg load half a metre ahead of a 70 kg body with centre at 1 m gives sine 1/7. Multiplying (1, 0, 2) by -70 gives inertial force (-70, 0, -140) N. A level (3, 0, 4) acceleration has norm 5 and needs 5/g friction.
 */
export function test_motions_perform_human_load(): void {
  const g: number = AutoMovieEngineGravity.STANDARD;
  TestValidator.predicate(
    "the lean",
    nclose(
      humanLoadLean({ mass: 70, height: 1, load: 20, ahead: 0.5 })!,
      (-Math.asin(1 / 7) * 180) / Math.PI,
      1e-12,
    ) &&
      humanLoadLean({ mass: 70, height: 1, load: 200, ahead: 0.5 }) === null,
  );
  const pushed: IAutoMovieMotionHumanSustainedForce = prepareInertial(
    "a",
    70,
    (): IAutoMovieVector3 => ({ x: 1, y: 0, z: 2 }),
    0,
    2,
  );
  TestValidator.predicate(
    "the inertial force",
    pushed.start === 0 &&
      pushed.end === 2 &&
      vclose(
        prepareSustained([pushed], "a")(1),
        { x: -70, y: 0, z: -140 },
        1e-12,
      ),
  );
  TestValidator.predicate(
    "tipping",
    humanLoadTips(6, 1, 0.5) && !humanLoadTips(4, 1, 0.5),
  );
  TestValidator.predicate(
    "the friction needed",
    nclose(humanLoadRequired({ x: 3, y: 0, z: 4 }), 5 / g, 1e-12) &&
      humanLoadRequired({ x: 1, y: -g, z: 0 }) === Infinity,
  );
  const forces: IAutoMovieMotionHumanForce[] = [
    {
      kind: "sustained",
      subject: "a",
      at: HIPS,
      start: 0,
      end: 2,
      force: { type: "constant", value: { x: 1, y: 0, z: 0 } },
    },
    {
      kind: "sustained",
      subject: "a",
      at: HIPS,
      start: 0.5,
      end: 1.5,
      force: {
        type: "rule",
        read: (seconds: number): IAutoMovieVector3 => ({
          x: 0,
          y: seconds,
          z: 0,
        }),
      },
    },
    {
      kind: "sustained",
      subject: "a",
      at: HIPS,
      start: 2,
      end: 3,
      force: { type: "constant", value: { x: 9, y: 9, z: 9 } },
    },
    {
      kind: "impulse",
      subject: "a",
      at: HIPS,
      time: 1,
      impulse: { x: 5, y: 5, z: 5 },
    },
    {
      kind: "sustained",
      subject: "b",
      at: HIPS,
      start: 0,
      end: 2,
      force: { type: "constant", value: { x: 7, y: 7, z: 7 } },
    },
  ];
  TestValidator.predicate(
    "the sum",
    vclose(
      prepareSustained(forces, "a")(1),
      { x: 1, y: 1, z: 0 },
      1e-12,
    ),
  );
}
