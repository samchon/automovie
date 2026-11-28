import {
  AutoMovieEngineLoftSectionBoundary,
  AutoMovieEngineLoftSectionLegacy,
  AutoMovieEngineLoftViewRead,
  AutoMovieEngineLoftViewSource,
} from "@automovie/engine";
import type {
  IAutoMovieLoftSectionBoundary,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieResult,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Physical station value/first/second, supplied independently of the
 * implementation algebra.
 */
type Scalar = readonly [number, number, number];

/**
 * Independent scalar-law and cap-support questions within the one final phase
 * unit.
 */
export namespace ConstructionLoftSectionBoundary {
  /**
   * Gather cap rounding, explicit scalar continuation and finite-capability
   * findings together.
   */
  export function observe(failures: string[], input: IAutoMovieViewPart): void {
    for (const [name, run] of [
      ["cap support", (): void => caps(failures, input)],
      ["scalar boundary", (): void => bridge(failures)],
      ["finite capability", (): void => finite(failures)],
    ] as const) {
      try {
        run();
      } catch (error: unknown) {
        failures.push(
          `${name}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }
}

/** Expanded quintic derivatives distinguish support from a rounded primal zero. */
function caps(failures: string[], input: IAutoMovieViewPart): void {
  const h: number = 2 ** -20;
  const y: number = 2 ** -20;

  // Keep the same tiny cap support in an admitted knot span: h/end=1/2
  // satisfies the existing 1e-6 relative spline-gap premise.
  const end: number = 2 * h;
  function outline(sign: number): IAutoMovieViewPart.IOutline {
    return {
      knots: [
        { site: "pole", station: 0, value: 0 },
        { site: "near", station: h, value: sign },
        { site: "end", station: end, value: sign },
      ],
    };
  }
  const constant: IAutoMovieViewPart.IOutline = {
    knots: [
      { site: "start", station: 0, value: 0.3 },
      { site: "end", station: end, value: 0.3 },
    ],
  };
  const part: IAutoMovieViewPart = {
    ...input,
    pole: "bottom",
    stations: [0, h, end],
    front: { positive: outline(1), negative: outline(-1) },
    side: { positive: outline(1), negative: outline(-1) },
    fullness: { kind: "shoulder", shoulder: constant },
  };
  const admitted: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieEngineLoftViewSource.create(part);
  if (admitted === null || admitted.source === null)
    throw new Error(
      `The cap fixture has no original scalar source: ${JSON.stringify(admitted?.diagnostics)}`,
    );
  const source: IAutoMovieLoftViewSource.ISource = admitted.source;
  const station: number = h * (1 - y);
  const reading: IAutoMovieResult<IAutoMovieLoftViewRead.IJets> =
    AutoMovieEngineLoftViewRead.jets(source, station);
  if (!reading.success) throw new Error(reading.reason);
  const difference: number = Math.SQRT2 - 1 - 0.3;
  const q: number = 10 * y ** 3 - 15 * y ** 4 + 6 * y ** 5;
  const first: number = -(30 * y ** 2 - 60 * y ** 3 + 30 * y ** 4) / h;
  const second: number = (60 * y - 180 * y ** 2 + 120 * y ** 3) / (h * h);
  check(
    reading.value.shoulders[0]!,
    [0.3 + q * difference, first * difference, second * difference],
    "near-far cap source2",
    failures,
  );
  const rounded: number =
    1 - (1 - y) ** 3 * (10 - 15 * (1 - y) + 6 * (1 - y) ** 2);
  if (Math.abs(rounded - q) <= 0.5 * q)
    failures.push(
      "The cap fixture no longer distinguishes the old rounded small weight.",
    );
  const malformed: IAutoMovieLoftViewSource.ISource = {
    ...source,
    caps: [
      { pole: 0, near: end, span: end },
      { pole: end, near: 0, span: end },
    ],
  };
  for (const read of [
    AutoMovieEngineLoftViewRead.values,
    AutoMovieEngineLoftViewRead.jets,
  ]) {
    const result: IAutoMovieResult<
      IAutoMovieLoftViewRead.IValues | IAutoMovieLoftViewRead.IJets
    > = read(malformed, h);
    if (result.success || !result.reason.includes("overlap"))
      failures.push(
        "Overlapping present cap supports lost their named admission failure.",
      );
  }
  const constantCap: IAutoMovieLoftViewSource.ISource = {
    ...malformed,
    caps: [
      { pole: 0, near: null, span: null },
      { pole: end, near: 0, span: end },
    ],
  };
  const ellipse: IAutoMovieResult<IAutoMovieLoftViewRead.IJets> =
    AutoMovieEngineLoftViewRead.jets(constantCap, h);
  if (!ellipse.success) throw new Error(ellipse.reason);
  check(
    ellipse.value.shoulders[0]!,
    [Math.SQRT2 - 1, 0, 0],
    "constant cap maximum",
    failures,
  );
}

/**
 * A zero-end-jet log/logit bridge has an independent expanded quintic closed
 * form.
 */
function bridge(failures: string[]): void {
  function inputs(
    extent: number,
    shoulder: number,
  ): IAutoMovieLoftViewRead.IJets {
    return {
      extents: Array.from({ length: 4 }, (): Scalar => [extent, 0, 0]),
      shoulders: Array.from({ length: 4 }, (): Scalar => [shoulder, 0, 0]),
    };
  }
  const a: IAutoMovieLoftSectionBoundary.IEnd = {
    station: 2,
    inputs: inputs(2, 0.3),
  };
  const b: IAutoMovieLoftSectionBoundary.IEnd = {
    station: 5,
    inputs: inputs(5, 0.6),
  };
  const made: IAutoMovieResult<IAutoMovieLoftSectionBoundary.IBridge> =
    AutoMovieEngineLoftSectionBoundary.create(a, b);
  if (!made.success) throw new Error(made.reason);
  for (const end of [a, b]) {
    const result: IAutoMovieResult<IAutoMovieLoftViewRead.IJets> =
      AutoMovieEngineLoftSectionBoundary.read(made.value, end.station);
    if (
      !result.success ||
      JSON.stringify(result.value) !== JSON.stringify(end.inputs)
    )
      failures.push(
        "A scalar bridge changed an exact retained endpoint tuple.",
      );
  }
  for (const u of [0.125, 0.5, 0.875]) {
    const q: number = 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
    const qs: number = (30 * u ** 2 - 60 * u ** 3 + 30 * u ** 4) / 3;
    const qss: number = (60 * u - 180 * u ** 2 + 120 * u ** 3) / 9;
    const dz: number = Math.log(5) - Math.log(2);
    const extent: number = Math.exp(Math.log(2) + dz * q);
    const du: number = Math.log(0.6 / 0.4) - Math.log(0.3 / 0.7);
    const shoulder: number =
      1 / (1 + Math.exp(-(Math.log(0.3 / 0.7) + du * q)));
    const result: IAutoMovieResult<IAutoMovieLoftViewRead.IJets> =
      AutoMovieEngineLoftSectionBoundary.read(made.value, 2 + 3 * u);
    if (!result.success) throw new Error(result.reason);
    check(
      result.value.extents[0]!,
      [extent, extent * dz * qs, extent * (dz * qss + (dz * qs) ** 2)],
      "log bridge",
      failures,
    );
    check(
      result.value.shoulders[0]!,
      [
        shoulder,
        shoulder * (1 - shoulder) * du * qs,
        shoulder *
          (1 - shoulder) *
          (du * qss + (1 - 2 * shoulder) * (du * qs) ** 2),
      ],
      "logit bridge",
      failures,
    );
  }
  const tiny: IAutoMovieResult<IAutoMovieLoftSectionBoundary.IBridge> =
    AutoMovieEngineLoftSectionBoundary.create(
      { ...a, station: 0 },
      { ...b, station: 1e-200 },
    );
  if (!tiny.success) throw new Error(tiny.reason);
  if (!AutoMovieEngineLoftSectionBoundary.values(tiny.value, 5e-201).success)
    failures.push("Finite scalar bridge values incorrectly require physical2.");
  if (AutoMovieEngineLoftSectionBoundary.read(tiny.value, 5e-201).success)
    failures.push("An unrepresentable physical bridge2 was admitted.");
}

/**
 * Required generated rows fail explicitly, independently of finite input
 * admission.
 */
function finite(failures: string[]): void {
  try {
    AutoMovieEngineLoftSectionLegacy.extend(
      [
        [1e308, 0],
        [1e308, 0],
        [0, 0],
      ],
      1,
      1,
      0,
    );
    failures.push("An overflowing basis extension value row was admitted.");
  } catch (error: unknown) {
    if (
      !(error instanceof Error) ||
      !error.message.includes("value row overflows")
    )
      failures.push("Basis extension overflow lost its named value failure.");
  }
}

/**
 * Compare independent closed values with a relative arithmetic budget, never a
 * sampled derivative.
 */
function check(
  actual: readonly number[],
  expected: readonly number[],
  name: string,
  failures: string[],
): void {
  if (
    actual.length !== expected.length ||
    actual.some(
      (value: number, q: number): boolean =>
        Math.abs(value - expected[q]!) >
        1e-9 * Math.max(1, Math.abs(expected[q]!)),
    )
  )
    failures.push(`${name}: actual ${actual}, expected ${expected}`);
}
