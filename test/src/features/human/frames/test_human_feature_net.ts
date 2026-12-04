import { AutoMovieEngineLoftRelief } from "@automovie/engine";
import {
  AutoMovieHumanFeatureNet,
  AutoMovieHumanFeatureTemplate as T,
} from "@automovie/human";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A relief net drawn from a feature template (`AutoMovieHumanFeatureNet`)
 * reproduces the template within the bound its spline approximation states.
 *
 * Fixture: a plane `z = 0` charted by `x = s` and `y = 4 t` (stations mm,
 * phases rad), a straight ridge along `x` from -30 to 30 mm, the bump of
 * height 2 mm and half width 4 mm, and a net over stations -45..45 and phases
 * -3..3 with controls 1 mm and 0.125 rad (0.5 mm) apart. Each control holds
 * the ridge at its Greville abscissa, which is Schoenberg's approximation:
 * since the uniform cubic's weights satisfy `sum B_i(x) (tau_i - x)^2 = h^2 /
 * 3` and reproduce linear functions, it stands within `h^2 |f''| / 6` of the
 * field along each chart direction. Along `s` the ridge is level on its
 * plateau (`|x| <= 26`); along `t` its bend is at most `16 * 6 h / b^2`
 * (`(1 - q^2)^3` bends by 6 at most, and `y = 4 t`). The bound there is
 * `0.125^2 * 16 * 6 * 2 / 16 / 6 = 0.03125` mm.
 *
 * Scenarios:
 *
 * 1. At 25 chart points over the ridge's plateau the net's height is the
 *    ridge's within 0.03125 mm.
 * 2. At 10 chart points more than two control spacings past the ridge's edge
 *    the net's height is exactly zero.
 * 3. The net's outer three rings are zero and its window is the one asked.
 * 4. Six controls a side, or a phase window of a whole turn, are refused.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public net through the engine's own relief evaluator against the template it was drawn from, with the tolerance derived from the spline's error bound; a net read at the wrong abscissae (shifted by a control), with non-zero rings or with a wrong scale is caught.
 */
export function test_human_feature_net(): void {
  const ridge: T.ITemplate = T.curve(
    [
      [-30, 0, 0],
      [0, 0, 0],
      [30, 0, 0],
    ],
    {
      name: "ridge",
      class: "pad",
      segment: "made",
      outward: [0, 0, 1],
      half: 4,
      height: 2,
    },
  );
  const at = (s: number, t: number): AutoMovieVector3Tuple => [s, 4 * t, 0];
  const props: AutoMovieHumanFeatureNet.IProps = {
    name: "made-net",
    templates: [ridge],
    at,
    stations: { start: -45, end: 45 },
    phases: { start: -3, end: 3 },
    rows: 93,
    columns: 51,
    axis: [0, 0, 1],
  };
  const net: IAutoMovieLoftRelief = AutoMovieHumanFeatureNet.create(props);
  const expected = (s: number, t: number): number => {
    const reading: T.IReading = T.read(ridge, at(s, t));
    return T.height(ridge, reading.x, reading.y);
  };
  const bound: number = (0.125 ** 2 * 16 * ((6 * 2) / 16)) / 6;

  // 1.
  for (const s of [-20, -7.3, 0, 12.5, 20])
    for (const t of [-0.9, -0.4, 0, 0.33, 0.75])
      TestValidator.predicate(
        `the net reproduces the ridge within its bound at station ${s} phase ${t}`,
        Math.abs(AutoMovieEngineLoftRelief.height(net, s, t)[0] - expected(s, t)) <= bound + 1e-12,
      );

  // 2.
  for (const s of [-20, 0, 20, -40, 40])
    for (const t of [-1.6, 1.6])
      TestValidator.equals(
        `the net is zero past the ridge at station ${s} phase ${t}`,
        AutoMovieEngineLoftRelief.height(net, s, t)[0],
        0,
      );

  // 3.
  const ring = (i: number, j: number): boolean => i < 3 || i >= 90 || j < 3 || j >= 48;
  TestValidator.predicate(
    "the net's outer three rings are zero",
    net.heights.every(
      (h: number, k: number): boolean => !ring(Math.floor(k / 51), k % 51) || h === 0,
    ),
  );
  TestValidator.equals(
    "the net's window",
    [net.stations, net.phases, net.rows, net.columns],
    [{ start: -45, end: 45 }, { start: -3, end: 3 }, 93, 51],
  );

  // 4.
  TestValidator.error("six controls a side are refused", () =>
    AutoMovieHumanFeatureNet.create({ ...props, rows: 6 }),
  );
  TestValidator.error("a phase window of a whole turn is refused", () =>
    AutoMovieHumanFeatureNet.create({
      ...props,
      phases: { start: 0, end: 2 * Math.PI },
    }),
  );
}
