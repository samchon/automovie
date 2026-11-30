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
 * A swing of any amplitude keeps its true amplitude and period for as long as
 * it swings, since the track reads the exact pendulum (#4329, G13). Before the
 * fix a large release was integrated step by step, its phase error growing with
 * every period, and a small one followed `θ0 cos(ω t)`, whose period falls
 * short of the true one by up to 0.5 %.
 *
 * Scenarios, for a body of ω = 2 rad/s on a hinge that turns 179 degrees each
 * way, swinging for 4000 s:
 *
 * 1. Released 90 degrees from rest, it is back at its release after 1, 100 and 900
 *    periods of `4 K(1/2) / ω`, `K(1/2) = 1.8540746773013719`, to 1e-9
 *    degrees.
 * 2. It passes rest a quarter period after each of those.
 * 3. Its rate, read as a central difference of its travel, obeys the energy
 *    integral `θ'^2 = 2 ω^2 cos θ` to 1e-6 of `ω^2` at a hundred seconds spread
 *    over the swing.
 * 4. Released 15 degrees from rest, it is back at its release after 1 and 300
 *    periods of Gauss's `2 π / (ω agm(1, cos(θ0 / 2)))`, to 1e-9 degrees, where
 *    the small-angle period `2 π / ω`, 0.43 % short, would have fallen more
 *    than a whole swing behind by the last.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepares real swing tracks on a built hinge and reads their travel at long times; an integrated or small-angle solution whose phase or energy drifts is caught.
 * @evidence contracts/development/testing.md#independent-expectations The large period comes from the published value of K(1/2), the small one from Gauss's arithmetic-geometric-mean period computed here, and the energy integral from the pendulum equation, all independent of the code's elliptic routine.
 * @evidence contracts/development/common.md#meaningful-documentation States the body, the releases, the defects they would have caught and the long-time invariants.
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

  // A small swing on Gauss's exact period.
  const small: AutoMovieArchetypeTrack.ITrack<"joint"> =
    AutoMovieArchetypeTrack.swing(hinge, "joint", {
      start: 0,
      release: 15,
      seconds: 4000,
      pendulum: { mass: 4 / 9.80665, moment: 1, arm: 1, rest: 0 },
    });
  let a: number = 1;
  let b: number = Math.cos((15 * Math.PI) / 180 / 2);
  for (let k: number = 0; k < 10; k++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  const gauss: number = (2 * Math.PI) / (omega * a);
  for (const n of [1, 300]) {
    const back: number = small.travel(n * gauss);
    if (!nclose(back, 15, 1e-9))
      findings.push(`a small swing after ${n} periods is at ${back}, not 15`);
  }
  TestValidator.equals("a swing does not drift", findings, []);
}
