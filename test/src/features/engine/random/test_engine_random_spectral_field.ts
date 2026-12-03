import { AutoMovieEngineSpectralField } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieEngineSpectralField` draws travelling waves from a spectrum and
 * sums them in closed form.
 *
 * Scenarios:
 *
 * 1. One wave of amplitude 2 along +X at wavenumber 3, frequency 5 and phase
 *    0.4 reads `2 cos θ` with `θ = 3 x - 5 t + 0.4`, the slope `-6 sin θ`, the
 *    rate `10 sin θ` and the shift `-2 sin θ` along +X.
 * 2. A constant density of 4 over 1 to 3 radians per metre has variance 8, so
 *    the drawn squared amplitudes sum to 16.
 * 3. Waves come by increasing wavenumber within the band, carry the dispersion
 *    at theirs, and travel within the spread of the direction, level.
 * 4. A zero spread draws every wave along the direction.
 * 5. Equal seeds draw equal waves and other seeds other phases.
 */
export function test_engine_random_spectral_field(): void {
  // 1.
  const wave: AutoMovieEngineSpectralField.IWave = {
    amplitude: 2,
    vector: { x: 3, y: 0, z: 0 },
    frequency: 5,
    phase: 0.4,
  };
  const angle: number = 3 * 0.7 - 5 * 0.2 + 0.4;
  const read: AutoMovieEngineSpectralField.ISample =
    AutoMovieEngineSpectralField.prepareSample([wave])(
      { x: 0.7, y: 9, z: -4 },
      0.2,
    );
  TestValidator.predicate(
    "one wave reads its closed form",
    nclose(read.value, 2 * Math.cos(angle), 1e-12) &&
      nclose(read.rate, 10 * Math.sin(angle), 1e-12) &&
      vclose(
        read.gradient,
        { x: -6 * Math.sin(angle), y: 0, z: 0 },
        1e-12,
      ) &&
      vclose(read.shift, { x: -2 * Math.sin(angle), y: 0, z: 0 }, 1e-12),
  );

  // 2.
  const spectrum: AutoMovieEngineSpectralField.ISpectrum = {
    density: (): number => 4,
    dispersion: (wavenumber: number): number => 2 * wavenumber,
    lowest: 1,
    highest: 3,
    count: 12,
    direction: { x: 0, y: 0, z: 2 },
    spread: 30,
    seed: "gust",
  };
  const waves: AutoMovieEngineSpectralField.IWave[] =
    AutoMovieEngineSpectralField.draw(spectrum);
  TestValidator.equals("as many waves as asked", waves.length, 12);
  TestValidator.predicate(
    "the squared amplitudes sum to twice the variance",
    nclose(
      waves.reduce(
        (sum: number, one: AutoMovieEngineSpectralField.IWave): number =>
          sum + one.amplitude ** 2,
        0,
      ),
      16,
      1e-12,
    ),
  );

  // 3.
  const numbers: number[] = waves.map(
    (one: AutoMovieEngineSpectralField.IWave): number =>
      Math.hypot(one.vector.x, one.vector.y, one.vector.z),
  );
  TestValidator.predicate(
    "the wavenumbers increase within the band",
    numbers.every(
      (value: number, i: number): boolean =>
        value > (i === 0 ? 1 : numbers[i - 1]!) && value < 3,
    ),
  );
  TestValidator.predicate(
    "each wave carries its dispersion and stays in the level spread",
    waves.every(
      (one: AutoMovieEngineSpectralField.IWave, i: number): boolean =>
        nclose(one.frequency, 2 * numbers[i]!, 1e-12) &&
        nclose(one.vector.y, 0, 1e-12) &&
        one.vector.z / numbers[i]! >= Math.cos(Math.PI / 6) - 1e-12,
    ),
  );

  // 4.
  TestValidator.predicate(
    "no spread draws along the direction",
    AutoMovieEngineSpectralField.draw({ ...spectrum, spread: 0 }).every(
      (one: AutoMovieEngineSpectralField.IWave, i: number): boolean =>
        vclose(one.vector, { x: 0, y: 0, z: numbers[i]! }, 1e-12),
    ),
  );

  // 5.
  TestValidator.equals(
    "equal seeds draw equal waves",
    AutoMovieEngineSpectralField.draw(spectrum),
    waves,
  );
  TestValidator.predicate(
    "another seed draws other phases",
    AutoMovieEngineSpectralField.draw({ ...spectrum, seed: "lull" }).every(
      (one: AutoMovieEngineSpectralField.IWave, i: number): boolean =>
        one.phase !== waves[i]!.phase,
    ),
  );
}
