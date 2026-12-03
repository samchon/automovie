import { AutoMovieEngineMotionChain } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Pin the transverse envelope and phase travel along unequal links.
 *
 * Scenarios:
 *
 * 1. A 2 Hz, 4 m wave carries its crest to each leading point at 8 m/s.
 * 2. The terminal crest changes the last link's chord length.
 * 3. The prepared readers reuse the envelope measured at all endpoints.
 *
 */
export function test_engine_motion_chain_wave_envelope(): void {
  const distances: readonly number[] = [0, 1, 2.5, 4, 5];
  const amplitudes: readonly number[] = [0, 0.2, 0.35, 0.1, 0.45];
  const sampled: number[] = [];
  const result = AutoMovieEngineMotionChain.wave({
    type: "transverse",
    links: [1, 1.5, 1.5, 1],
    wavelength: 4,
    frequency: 2,
    plane: { x: 0, y: 1, z: 0 },
    amplitude: (distance: number): number => {
      sampled.push(distance);
      return amplitudes[distances.indexOf(distance)]!;
    },
  });
  if (!result.success) throw new Error(result.fix);
  const wave = result.value;
  const tolerance: number = 1e-12;

  TestValidator.predicate("phase speed is 8 m/s toward the tail", () =>
    nclose(wave.speed, 8, tolerance),
  );
  // The head reaches quarter phase at 1/8 s. Add each station's travel time.
  const crestSeconds: readonly number[] = [1 / 8, 1 / 4, 7 / 16, 5 / 8];
  for (const [index, time] of crestSeconds.entries()) {
    const crest: number = amplitudes[index]!;
    const z: number = -distances[index]!;
    TestValidator.predicate(
      `link ${index} reaches its envelope at the crest`,
      () =>
        vclose(wave.at(time)[index]!.position, { x: 0, y: crest, z }, tolerance) &&
        vclose(
          wave.at(time + 1 / 4)[index]!.position,
          { x: 0, y: -crest, z },
          tolerance,
        ),
    );
  }

  TestValidator.predicate(
    "the tail crest lengthens the final chord",
    () =>
      nclose(wave.stretch(3 / 4)[3]!, Math.hypot(1, 0.45), tolerance) &&
      nclose(wave.stretch(7 / 8)[3]!, Math.hypot(1, 0.1), tolerance),
  );
  TestValidator.predicate(
    "the envelope is read once per endpoint",
    () =>
      sampled.length === distances.length &&
      sampled.every((distance, index) =>
        nclose(distance, distances[index]!, tolerance),
      ),
  );
}
