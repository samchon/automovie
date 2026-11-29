import {
  type AutoMovieArchetype,
  AutoMovieArchetypeBuilder,
  AutoMovieArchetypeDrawSession,
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeTrack,
} from "@automovie/archetypes";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * A large swing keeps its amplitude and period for as long as it swings, since
 * the track reads the exact pendulum instead of integrating it (#4329, G13).
 * Before the fix a release above `SMALL` was integrated step by step, and its
 * phase error grew with every period.
 *
 * Scenarios, for a body of ω = 2 rad/s released 90 degrees from rest on a hinge
 * that turns 179 degrees each way, swinging for 4000 s:
 *
 * 1. It is back at its release after 1, 100 and 900 periods of `4 K(1/2) / ω`,
 *    `K(1/2) = 1.8540746773013719`, to 1e-9 degrees.
 * 2. It passes rest a quarter period after each of those.
 * 3. Its rate, read as a central difference of its travel, obeys the energy
 *    integral `θ'^2 = 2 ω^2 cos θ` to 1e-6 of `ω^2` at a hundred seconds spread
 *    over the swing.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a real swing track on a built hinge and reads its travel at long times; an integrated or approximate solution whose phase or energy drifts is caught.
 * @evidence contracts/development/testing.md#independent-expectations The period comes from the published value of K(1/2) and the energy integral from the pendulum equation, independent of the code's elliptic routine.
 * @evidence contracts/development/common.md#meaningful-documentation States the body, the release, the defect it would have caught and the long-time invariants.
 */
export function test_archetypes_core_track_swing_exact(): void {
  const findings: string[] = [];
  const hinge: AutoMovieArchetype<"joint", never> =
    new AutoMovieArchetypeBuilder<"joint", never>({
      name: "swing mechanism",
      material: "steel",
      draw: new AutoMovieArchetypeDrawSession<never>(
        "swing mechanism",
        {},
        undefined,
      ),
    })
      .box("body", { x: 1, y: 1, z: 1 }, { x: 0, y: -0.5, z: 0 })
      .affordance({
        id: "joint",
        kind: "hinge",
        extent: null,
        parts: ["body"],
        travel: 179,
        reverse: 179,
        frame: AutoMovieArchetypeFrame.facing(
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 0, z: 1 },
        ),
      })
      .build(1);
  const omega: number = 2;
  const track: AutoMovieArchetypeTrack.ITrack<"joint"> =
    AutoMovieArchetypeTrack.swing(hinge, "joint", {
      start: 0,
      release: 90,
      seconds: 4000,
      pendulum: { mass: 4 / 9.80665, moment: 1, arm: 1, rest: 0 },
    });
  const period: number = (4 * 1.8540746773013719) / omega;
  for (const n of [1, 100, 900]) {
    const back: number = track.travel(n * period);
    if (!nclose(back, 90, 1e-9))
      findings.push(`after ${n} periods the swing is at ${back}, not 90`);
    const through: number = track.travel(n * period + period / 4);
    if (!nclose(through, 0, 1e-9))
      findings.push(`a quarter after ${n} periods it is at ${through}, not 0`);
  }
  const h: number = 1e-6;
  for (let k: number = 1; k <= 100; k++) {
    const t: number = k * 19.37;
    const theta: number = (track.travel(t) * Math.PI) / 180;
    const rate: number =
      (((track.travel(t + h) - track.travel(t - h)) / (2 * h)) * Math.PI) / 180;
    if (
      !nclose(
        rate * rate,
        2 * omega * omega * Math.cos(theta),
        1e-6 * omega * omega,
      )
    )
      findings.push(`energy drifts at ${t} s`);
  }
  TestValidator.equals("a large swing does not drift", findings, []);
}
