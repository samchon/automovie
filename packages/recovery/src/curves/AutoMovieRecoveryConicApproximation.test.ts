import type {
  AutoMovieVector2Tuple,
  IAutoMovieConicApproximation,
  IAutoMovieCubicCriticalParameters,
  IAutoMoviePlanarCurveSource,
  IAutoMovieRegisteredConicArc,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieRecoveryConicApproximation as ConicApproximation } from "../index";

describe("AutoMovieRecoveryConicApproximation", (): void => {
  test(
    "cubicCriticalParameters preserves roots across parameter and geometric frames",
    (): void => {
      // The analytic cubic (u, (u - 1/3)?) has curvature numerator 6(u - 1/3).
      const alpha: number = 1 / 3;
      const controls: readonly [
        Readonly<AutoMovieVector2Tuple>,
        Readonly<AutoMovieVector2Tuple>,
        Readonly<AutoMovieVector2Tuple>,
        Readonly<AutoMovieVector2Tuple>,
      ] = [
        [0, -1 / 27],
        [1 / 3, 2 / 27],
        [2 / 3, -4 / 27],
        [1, 8 / 27],
      ];
      const before: string = JSON.stringify(controls);
      const critical: IAutoMovieCubicCriticalParameters =
        ConicApproximation.cubicCriticalParameters(controls);
      assert.equal(critical.zeroCurvature.length, 1, "one regular inflection");
      assert.ok(
        nclose(critical.zeroCurvature[0]!, alpha, 1e-12),
        "nondyadic analytic root",
      );
      assert.equal(critical.stationary.length, 0, "regular cubic not stationary");

      /** Exact analytic source under an affine parameter chart; no endpoint offset is used. */
      const source: (
        origin: number,
        width: number,
        height: number,
      ) => IAutoMoviePlanarCurveSource = (
        origin: number,
        width: number,
        height: number,
      ): IAutoMoviePlanarCurveSource => ({
        domain: { start: origin, end: origin + width },
        breaks: critical.zeroCurvature.map(
          (u: number): number => origin + width * u,
        ),
        closed: false,
        evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => {
          const u: number = (t - origin) / width;
          return [u, height * (u - alpha) ** 3];
        },
        derivative: (
          t: number,
          order: 1 | 2 | 3 | 4 | 5,
        ): Readonly<AutoMovieVector2Tuple> => {
          const u: number = (t - origin) / width;
          return order === 1
            ? [1 / width, (3 * height * (u - alpha) ** 2) / width]
            : order === 2
              ? [0, (6 * height * (u - alpha)) / width ** 2]
              : order === 3
                ? [0, (6 * height) / width ** 3]
                : [0, 0];
        },
      });

      for (const [origin, width, height] of [
        [0, 1, 1],
        [7, 4, 1],
        [0, 1, 1e-10],
      ] as const) {
        const curve: IAutoMoviePlanarCurveSource = source(origin, width, height);
        const beforeJet: Readonly<AutoMovieVector2Tuple> = curve.derivative(
          curve.breaks[0]!,
          2,
        );
        const fitted: IAutoMovieConicApproximation.IResult =
          ConicApproximation.approximateAhn(curve, {
            toleranceMm: 0.001,
            maximumArcs: 128,
            maximumDepth: 12,
          });
        assert.ok(
          fitted.success && fitted.type === "complete",
          "preprocessed inflection complete",
        );
        assert.ok(
          fitted.arcs.length >= 2 &&
            fitted.arcs.every(
              (arc: IAutoMovieRegisteredConicArc): boolean =>
                Number.isFinite(arc.weight) && arc.weight > 0,
            ),
          "finite positive conics",
        );
        let previous: number = origin;
        for (const arc of fitted.arcs) {
          assert.ok(nclose(arc.domain[0], previous, 0), "no missing source interval");
          assert.ok(
            arc.domain[1] <= curve.breaks[0]! || arc.domain[0] >= curve.breaks[0]!,
            "does not cross inflection",
          );
          previous = arc.domain[1];
        }
        assert.ok(nclose(previous, origin + width, 0), "covers full original domain");
        const afterJet: Readonly<AutoMovieVector2Tuple> = curve.derivative(
          curve.breaks[0]!,
          2,
        );
        assert.ok(
          nclose(beforeJet[0], afterJet[0], 0) &&
            nclose(beforeJet[1], afterJet[1], 0),
          "source second jet unchanged",
        );
        assert.equal(fitted.certified, false, "sampled fit not certified");
      }

      const arch: IAutoMovieCubicCriticalParameters = ConicApproximation.cubicCriticalParameters([
        [-2 / 3, 1 / 2],
        [-2 / 3, -1 / 6],
        [2 / 3, -1 / 6],
        [2 / 3, 1 / 2],
      ]);
      assert.equal(arch.zeroCurvature.length, 0, "arch regular curvature");
      assert.ok(
        arch.affineCritical.some((t: number): boolean => nclose(t, 0.5, 1e-12)),
        "arch affine extremum",
      );
      const cusp: IAutoMovieCubicCriticalParameters = ConicApproximation.cubicCriticalParameters([
        [-1 / 24, 1 / 8],
        [1 / 24, -1 / 24],
        [-1 / 24, -1 / 24],
        [1 / 24, 1 / 8],
      ]);
      assert.ok(
        cusp.zeroCurvature.some((t: number): boolean => nclose(t, 0.5, 1e-12)),
        "double curvature root retained",
      );
      assert.ok(
        cusp.stationary.some((t: number): boolean => nclose(t, 0.5, 1e-12)),
        "stationary velocity root retained",
      );
      const line: IAutoMovieCubicCriticalParameters = ConicApproximation.cubicCriticalParameters([
        [0, 0],
        [1, 1],
        [2, 2],
        [3, 3],
      ]);
      assert.equal(line.collinear, true, "line curvature continuum");
      assert.equal(line.zeroCurvature.length, 0, "line no isolated curvature roots");
      assert.equal(line.stationary.length, 0, "line no stationary source");

      /** Map all four coefficients without changing parameterization. */
      const transform: (
        point: Readonly<AutoMovieVector2Tuple>,
        mode: number,
      ) => Readonly<AutoMovieVector2Tuple> = (
        point: Readonly<AutoMovieVector2Tuple>,
        mode: number,
      ): Readonly<AutoMovieVector2Tuple> =>
        mode === 0
          ? [-point[1] + 2000, point[0] - 1000]
          : mode === 1
            ? [5 * point[0], 5 * point[1]]
            : [point[0], -point[1]];
      for (const mode of [0, 1, 2]) {
        const transformed: IAutoMovieCubicCriticalParameters =
          ConicApproximation.cubicCriticalParameters([
            transform(controls[0], mode),
            transform(controls[1], mode),
            transform(controls[2], mode),
            transform(controls[3], mode),
          ]);
        assert.ok(
          transformed.zeroCurvature.some((t: number): boolean =>
            nclose(t, alpha, 1e-10),
          ),
          "critical root frame invariance",
        );
        assert.ok(
          transformed.breaks.every(
            (t: number, i: number): boolean =>
              Number.isFinite(t) &&
              t > 0 &&
              t < 1 &&
              (i === 0 || t > transformed.breaks[i - 1]!),
          ),
          "critical candidates interior finite sorted",
        );
      }
      assert.equal(JSON.stringify(controls), before, "source controls unchanged");
    },
  );

  test(
    "cubicCriticalParameters distinguishes constant, straight, inflected, and cusped cubics",
    (): void => {
      // The S-curve has a linear curvature numerator with root 1/2. The cusp
      // has both velocity components zero at 1/2.
      const lead: string =
        "Critical parameters are binary64 polynomial-root candidates, not certified real-root enclosures; close multiple roots may remain unresolved.";
      const constant: IAutoMovieCubicCriticalParameters =
        ConicApproximation.cubicCriticalParameters([
          [2, 2],
          [2, 2],
          [2, 2],
          [2, 2],
        ]);
      assertParameters(
        constant,
        {
          breaks: [],
          zeroCurvature: [],
          affineCritical: [],
          stationary: [],
          collinear: true,
          diagnostics: [
            "Constant cubic: every parameter is stationary; no isolated critical parameters exist.",
          ],
        },
        "constant cubic",
      );

      const line: IAutoMovieCubicCriticalParameters =
        ConicApproximation.cubicCriticalParameters([
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
        ]);
      assert.equal(line.breaks.length, 0, "straight line has no isolated break");
      assert.equal(line.collinear, true, "straight line is collinear");
      assert.equal(line.diagnostics.length, 2, "straight line diagnostics");

      const inflection: IAutoMovieCubicCriticalParameters =
        ConicApproximation.cubicCriticalParameters([
          [0, 0],
          [1, 1],
          [2, -1],
          [3, 0],
        ]);
      assertParameters(
        inflection,
        {
          breaks: [0.5],
          zeroCurvature: [0.5],
          affineCritical: [],
          stationary: [],
          collinear: false,
          diagnostics: [lead],
        },
        "S-curve",
      );

      const cusp: IAutoMovieCubicCriticalParameters =
        ConicApproximation.cubicCriticalParameters([
          [0, 0],
          [1, 1],
          [0, 1],
          [1, 0],
        ]);
      assertParameters(
        cusp,
        {
          breaks: [0.5],
          zeroCurvature: [0.5],
          affineCritical: [0.5],
          stationary: [0.5],
          collinear: false,
          diagnostics: [lead],
        },
        "cusp",
      );
    },
  );

  test(
    "approximateAhn fits exact conics and owns its saved coefficients",
    (): void => {
      const options: IAutoMovieConicApproximation.IOptions =
        RecoveryConicSources.options();

      // The geometric oracle follows the analytic ellipse rather than comparing
      // the fitter with samples or coefficients copied from its own output.
      for (const [a, b] of [
        [1, 1],
        [12, 3],
      ] as const) {
        const ellipse: IAutoMoviePlanarCurveSource = {
          domain: { start: 0, end: Math.PI / 2 },
          breaks: [],
          closed: false,
          evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [
            a * Math.cos(t),
            b * Math.sin(t),
          ],
          derivative: (
            t: number,
            order: 1 | 2 | 3 | 4 | 5,
          ): Readonly<AutoMovieVector2Tuple> => [
            a * Math.cos(t + (order * Math.PI) / 2),
            b * Math.sin(t + (order * Math.PI) / 2),
          ],
        };
        const result: IAutoMovieConicApproximation.IResult =
          ConicApproximation.approximateAhn(ellipse, options);
        assert.equal(
          result.success ? result.type : "refused",
          "complete",
          "ellipse complete",
        );
        assert.equal(result.arcs.length, 1, "ellipse single conic");
        assert.equal(result.certified, false, "sample evidence is not a certificate");
        const arc: IAutoMovieRegisteredConicArc = result.arcs[0]!;
        assert.ok(nclose(arc.weight, Math.SQRT1_2, 1e-11), "ellipse fullness");
        for (let i: number = 0; i <= 97; ++i) {
          const q: Readonly<AutoMovieVector2Tuple> = evaluateRecoveryConicArc(
            arc,
            i / 97,
          );
          assert.ok(
            nclose((q[0] / a) ** 2 + (q[1] / b) ** 2, 1, 1e-11),
            "ellipse analytic locus",
          );
        }
      }
      const parabola: IAutoMoviePlanarCurveSource = {
        domain: { start: -1, end: 1 },
        breaks: [],
        closed: false,
        evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [t, t * t],
        derivative: (
          t: number,
          order: 1 | 2 | 3 | 4 | 5,
        ): Readonly<AutoMovieVector2Tuple> =>
          order === 1 ? [1, 2 * t] : order === 2 ? [0, 2] : [0, 0],
      };
      const parabolic: IAutoMovieConicApproximation.IResult =
        ConicApproximation.approximateAhn(parabola, options);
      assert.equal(
        parabolic.success ? parabolic.type : "refused",
        "complete",
        "parabola complete",
      );
      assert.equal(parabolic.arcs.length, 1, "parabola single conic");
      assert.ok(nclose(parabolic.arcs[0]!.weight, 1, 1e-12), "parabola weight");
      for (let i: number = 0; i <= 97; ++i) {
        const q: Readonly<AutoMovieVector2Tuple> = evaluateRecoveryConicArc(
          parabolic.arcs[0]!,
          i / 97,
        );
        assert.ok(nclose(q[1], q[0] * q[0], 1e-11), "parabola analytic locus");
      }
      const line: IAutoMoviePlanarCurveSource = RecoveryConicSources.line();
      const linear: IAutoMovieConicApproximation.IResult =
        ConicApproximation.approximateAhn(line, options);
      assert.equal(linear.success ? linear.type : "refused", "complete", "line complete");
      assert.equal(linear.arcs.length, 1, "line single primitive");
      assert.ok(nclose(linear.arcs[0]!.weight, 1, 0), "line unit weight");
      const scratch: [number, number] = [0, 0];
      const borrowed: IAutoMovieConicApproximation.IResult =
        ConicApproximation.approximateAhn(
          {
            domain: { start: 0, end: 1 },
            breaks: [],
            closed: false,
            evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => {
              scratch[0] = 2 * t;
              scratch[1] = 3 * t;
              return scratch;
            },
            derivative: (
              _t: number,
              order: 1 | 2 | 3 | 4 | 5,
            ): Readonly<AutoMovieVector2Tuple> => (order === 1 ? [2, 3] : [0, 0]),
          },
          options,
        );
      scratch[0] = 999;
      scratch[1] = 999;
      assert.equal(
        borrowed.success ? borrowed.type : "refused",
        "complete",
        "scratch tuple line complete",
      );
      assert.ok(
        nclose(borrowed.arcs[0]!.controls[0][0], 0, 0) &&
          nclose(borrowed.arcs[0]!.controls[2][1], 3, 0),
        "returned controls own their coordinates",
      );
    },
  );

  test(
    "approximateAhn preserves translated lines and distinct corner derivatives",
    (): void => {
      const options: IAutoMovieConicApproximation.IOptions =
        RecoveryConicSources.options();

      const line: IAutoMoviePlanarCurveSource = RecoveryConicSources.line();
      const translated: IAutoMovieConicApproximation.IResult =
        ConicApproximation.approximateAhn(
          {
            ...line,
            domain: { start: 0, end: 1 },
            evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [
              1e6 + 2 * t,
              -1e6 + 3 * t,
            ],
            derivative: (
              _t: number,
              order: 1 | 2 | 3 | 4 | 5,
            ): Readonly<AutoMovieVector2Tuple> => (order === 1 ? [2, 3] : [0, 0]),
          },
          options,
        );
      assert.equal(
        translated.success ? translated.type : "refused",
        "complete",
        "translated line complete",
      );
      assert.equal(translated.arcs.length, 1, "translated line same primitive count");
      assert.ok(
        nclose(translated.arcs[0]!.controls[0][0], 1e6, 0) &&
          nclose(translated.arcs[0]!.controls[2][1], -1e6 + 3, 0),
        "translated line source endpoints",
      );
      const leftSecondJets: string[] = [];
      const corner: IAutoMoviePlanarCurveSource = {
        domain: { start: -1, end: 1 },
        breaks: [0],
        closed: false,
        evaluate: (t: number): Readonly<AutoMovieVector2Tuple> =>
          t <= 0 ? [t, t * t] : [t, -t],
        derivative: (
          t: number,
          order: 1 | 2 | 3 | 4 | 5,
          side?: "left" | "right",
        ): Readonly<AutoMovieVector2Tuple> => {
          const left: boolean = t < 0 || (t === 0 && side === "left");
          if (t === 0 && order === 2) leftSecondJets.push(side ?? "none");
          return order === 1
            ? left
              ? [1, 2 * t]
              : [1, -1]
            : order === 2 && left
              ? [0, 2]
              : [0, 0];
        },
      };
      const cornered: IAutoMovieConicApproximation.IResult =
        ConicApproximation.approximateAhn(corner, options);
      assert.equal(
        cornered.success ? cornered.type : "refused",
        "complete",
        "corner complete",
      );
      assert.equal(cornered.arcs.length, 2, "corner exact primitives");
      assert.ok(
        nclose(cornered.arcs[0]!.controls[1][1], 0, 1e-12),
        "corner left tangent preserved",
      );
      assert.ok(
        nclose(cornered.arcs[1]!.controls[1][1], -0.5, 1e-12),
        "corner right tangent preserved",
      );
      assert.ok(
        leftSecondJets.includes("left") && leftSecondJets.includes("right"),
        "corner second-order incident jets",
      );
    },
  );

  test(
    "approximateAhn splits an inflection and bounds a reproducible convex fit in both directions",
    (): void => {
      const options: IAutoMovieConicApproximation.IOptions =
        RecoveryConicSources.options();
      const before: string = JSON.stringify(options);

      const cubic: IAutoMoviePlanarCurveSource = RecoveryConicSources.cubic();
      const inflected: IAutoMovieConicApproximation.IResult =
        ConicApproximation.approximateAhn(cubic, options);
      assert.equal(
        inflected.success ? inflected.type : "refused",
        "complete",
        "inflection complete",
      );
      assert.ok(
        inflected.arcs.length >= 2 &&
          inflected.arcs.every(
            (arc: IAutoMovieRegisteredConicArc): boolean =>
              arc.domain[1] <= 0 || arc.domain[0] >= 0,
          ),
        "inflection separated",
      );
      assert.ok(
        nclose(inflected.arcs[0]!.domain[0], -1, 0) &&
          nclose(inflected.arcs.at(-1)!.domain[1], 1, 0),
        "full inflection coverage",
      );
      assert.deepStrictEqual(cubic.breaks, [0], "the source break stays intact");

      const convex: IAutoMoviePlanarCurveSource = RecoveryConicSources.convex();
      const fitted: IAutoMovieConicApproximation.IResult =
        ConicApproximation.approximateAhn(convex, options);
      assert.equal(
        fitted.success ? fitted.type : "refused",
        "complete",
        "nonconic complete",
      );
      let previous: number = convex.domain.start;
      for (const arc of fitted.arcs) {
        assert.ok(nclose(arc.domain[0], previous, 0), "nonconic no source gap");
        for (let i: number = 0; i <= 97; ++i) {
          const t: number =
            arc.domain[0] + ((arc.domain[1] - arc.domain[0]) * i) / 97;
          const source: Readonly<AutoMovieVector2Tuple> = convex.evaluate(t);
          const conic: Readonly<AutoMovieVector2Tuple> = evaluateRecoveryConicArc(
            arc,
            i / 97,
          );
          assert.ok(
            measureRecoveryCurveNearest(
              source,
              (u: number): Readonly<AutoMovieVector2Tuple> =>
                evaluateRecoveryConicArc(arc, u),
              0,
              1,
            ) <= options.toleranceMm,
            "held-out source to conic",
          );
          assert.ok(
            measureRecoveryCurveNearest(
              conic,
              convex.evaluate,
              arc.domain[0],
              arc.domain[1],
            ) <= options.toleranceMm,
            "held-out conic to source",
          );
        }
        previous = arc.domain[1];
      }
      assert.ok(nclose(previous, convex.domain.end, 0), "nonconic reaches final endpoint");

      const repeated: IAutoMovieConicApproximation.IResult =
        ConicApproximation.approximateAhn(convex, options);
      assert.equal(
        repeated.success ? repeated.type : "refused",
        fitted.success ? fitted.type : "refused",
        "deterministic status",
      );
      assert.equal(repeated.arcs.length, fitted.arcs.length, "deterministic count");
      assert.equal(repeated.queries, fitted.queries, "deterministic source queries");
      for (const [i, arc] of repeated.arcs.entries())
        assert.ok(nclose(arc.weight, fitted.arcs[i]!.weight, 0), "deterministic weights");
      assert.equal(JSON.stringify(options), before, "options not mutated");
    },
  );

  test(
    "approximateAhn keeps a shallow stretch straight only within chord tolerance",
    (): void => {
      const options: IAutoMovieConicApproximation.IOptions =
        RecoveryConicSources.options();

      // The analytic stretch bends by about 2e-13 mm, below one ulp
      // near 1e6 mm, while the end tangents remain distinct.
      // Its chord still meets the declared fitting tolerance.
      const c: number = 1,
        d: number = 1e-3;
      const shallow: IAutoMoviePlanarCurveSource = {
        domain: { start: -0.5, end: 0.5 },
        breaks: [-d, d],
        closed: false,
        evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [
          1e6 + t,
          -1e6 + c * (t ** 4 / 12 - (d * d * t * t) / 2),
        ],
        derivative: (
          t: number,
          order: 1 | 2 | 3 | 4 | 5,
        ): Readonly<AutoMovieVector2Tuple> =>
          order === 1
            ? [1, c * (t ** 3 / 3 - d * d * t)]
            : order === 2
              ? [0, c * (t * t - d * d)]
              : order === 3
                ? [0, 2 * c * t]
                : order === 4
                  ? [0, 2 * c]
                  : [0, 0],
      };
      const flat: IAutoMovieConicApproximation.IResult =
        ConicApproximation.approximateAhn(shallow, options);
      assert.equal(
        flat.success ? flat.type : "refused",
        "complete",
        "near-flat stretch complete",
      );
      let reached: number = shallow.domain.start;
      for (const arc of flat.arcs) {
        assert.ok(nclose(arc.domain[0], reached, 0), "near-flat no source gap");
        for (let i: number = 0; i <= 97; ++i) {
          const t: number =
            arc.domain[0] + ((arc.domain[1] - arc.domain[0]) * i) / 97;
          assert.ok(
            measureRecoveryCurveNearest(
              shallow.evaluate(t),
              (u: number): Readonly<AutoMovieVector2Tuple> =>
                evaluateRecoveryConicArc(arc, u),
              0,
              1,
            ) <= options.toleranceMm,
            "near-flat held-out source to primitive",
          );
        }
        reached = arc.domain[1];
      }
      assert.ok(
        nclose(reached, shallow.domain.end, 0),
        "near-flat reaches final endpoint",
      );
      const middle: IAutoMovieRegisteredConicArc | undefined = flat.arcs.find(
        (arc: IAutoMovieRegisteredConicArc): boolean => arc.domain[0] === -d,
      );
      assert.ok(
        middle !== undefined && middle.domain[1] === d && middle.weight === 1,
        "near-flat middle is the collinear primitive",
      );
      // Lowering the tolerance makes this chord too far from the source.
      // at a tolerance under its middle's sagitta measured at unit scale.
      const unshifted: IAutoMovieConicApproximation.IResult =
        ConicApproximation.approximateAhn(
          {
            ...shallow,
            evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [
              t,
              c * (t ** 4 / 12 - (d * d * t * t) / 2),
            ],
          },
          { ...options, toleranceMm: 1e-14 },
        );
      assert.ok(
        unshifted.arcs
          .filter(
            (arc: IAutoMovieRegisteredConicArc): boolean =>
              arc.domain[0] >= -d && arc.domain[1] <= d,
          )
          .every(
            (arc: IAutoMovieRegisteredConicArc): boolean =>
              arc.maximumSampleErrorMm <= 1e-14,
          ),
        "curved stretch under a tighter tolerance is not a line",
      );
    },
  );

  test(
    "conic fitting reports refusals and retains the admitted prefix in a partial fit",
    (): void => {
      const options: IAutoMovieConicApproximation.IOptions =
        RecoveryConicSources.options();

      const cubic: IAutoMoviePlanarCurveSource = RecoveryConicSources.cubic();
      const convex: IAutoMoviePlanarCurveSource = RecoveryConicSources.convex();

      // Invalid contracts and inadequate budgets must not return default geometry.
      for (const invalid of [
        { ...options, maximumArcs: 0 },
        { ...options, maximumDepth: 0 },
        { ...options, maximumDepth: 53 },
        { ...options, toleranceMm: 0 },
      ]) {
        const refusal: IAutoMovieConicApproximation.IResult =
          ConicApproximation.approximateAhn(convex, invalid);
        assert.equal(
          refusal.success ? refusal.type : "refused",
          "refused",
          "invalid admission",
        );
        assert.equal(refusal.queries, 0, "admission invokes no callbacks");
      }
      const outsideBreak: IAutoMovieConicApproximation.IResult =
        ConicApproximation.approximateAhn(
          { ...convex, breaks: [convex.domain.end] },
          options,
        );
      assert.ok(
        !outsideBreak.success && outsideBreak.queries === 0,
        "a break outside the source domain refuses before sampling",
      );
      const throwing: IAutoMovieConicApproximation.IResult =
        ConicApproximation.approximateAhn(
          {
            ...convex,
            evaluate: (_t: number): Readonly<AutoMovieVector2Tuple> => {
              throw new Error("Source acquisition failed");
            },
          },
          options,
        );
      assert.equal(
        throwing.success ? throwing.type : "refused",
        "refused",
        "throwing source refused",
      );
      assert.ok(
        throwing.diagnostics.includes("Source acquisition failed"),
        "callback failure explained",
      );
      const exhausted: IAutoMovieConicApproximation.IResult =
        ConicApproximation.approximateAhn(
          { ...cubic, breaks: [] },
          { ...options, maximumArcs: 1 },
        );
      assert.equal(
        exhausted.success ? exhausted.type : "refused",
        "refused",
        "unsplit inflection refused",
      );
      assert.ok(
        exhausted.diagnostics.some((diagnostic: string): boolean =>
          diagnostic.includes("budget exhausted"),
        ),
        "budget limitation explained",
      );

      const mixed: IAutoMoviePlanarCurveSource = {
        domain: { start: 0, end: 2 },
        breaks: [1],
        closed: false,
        evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [
          Math.min(t, 1),
          0,
        ],
        derivative: (
          t: number,
          order: 1 | 2 | 3 | 4 | 5,
          side?: "left" | "right",
        ): Readonly<AutoMovieVector2Tuple> =>
          order === 1 && (t < 1 || (t === 1 && side === "left")) ? [1, 0] : [0, 0],
      };
      for (const approximate of [
        ConicApproximation.approximateAhn,
        ConicApproximation.approximateGhosh,
      ]) {
        const complete: IAutoMovieConicApproximation.IResult = approximate(
          RecoveryConicSources.line(),
          options,
        );
        const partial: IAutoMovieConicApproximation.IResult = approximate(mixed, {
          ...options,
          maximumArcs: 2,
          maximumDepth: 1,
        });
        if (
          !complete.success ||
          complete.type !== "complete" ||
          !partial.success ||
          partial.type !== "partial"
        )
          throw new Error("Expected separate complete and partial conic fits");
        const retained: readonly [
          IAutoMovieRegisteredConicArc,
          ...IAutoMovieRegisteredConicArc[],
        ] = partial.arcs;
        assert.ok(
          complete.arcs.length === 1 &&
            nclose(complete.arcs[0].domain[0], 0) &&
            nclose(complete.arcs[0].domain[1], 2),
          "complete line retains the full domain",
        );
        assert.ok(
          retained.length === 1 &&
            nclose(retained[0].domain[0], 0) &&
            nclose(retained[0].domain[1], 1),
          "partial fit retains only the moving interval",
        );
      }
    },
  );

  test(
    "approximateGhosh builds bitangent conics over oriented and split sources",
    (): void => {
      const options: IAutoMovieConicApproximation.IOptions = {
        toleranceMm: 0.0001,
        maximumArcs: 128,
        maximumDepth: 14,
      };
      for (const direction of [1, -1]) {
        const rx: number = direction === 1 ? 40 : 25;
        const ry: number = direction === 1 ? 20 : 25;
        const ellipse: IAutoMoviePlanarCurveSource = {
          domain: { start: 0, end: Math.PI / 2 },
          breaks: [],
          closed: false,
          evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [
            rx * Math.cos(t),
            direction * ry * Math.sin(t),
          ],
          derivative: (
            t: number,
            order: 1 | 2 | 3 | 4 | 5,
          ): Readonly<AutoMovieVector2Tuple> => [
            rx * Math.cos(t + (order * Math.PI) / 2),
            direction * ry * Math.sin(t + (order * Math.PI) / 2),
          ],
        };
        const result: IAutoMovieConicApproximation.IResult = ConicApproximation.approximateGhosh(
          ellipse,
          options,
        );
        assert.equal(
          result.success ? result.type : "refused",
          "complete",
          "ellipse complete",
        );
        assert.equal(result.arcs.length, 1, "one bitangent conic");
        assert.equal(result.certified, false, "sampled, not certified");
        const arc: IAutoMovieRegisteredConicArc = result.arcs[0]!;
        assert.ok(nclose(arc.weight, Math.SQRT1_2, 1e-6), "quarter-conic weight");
        for (let i: number = 0; i <= 97; ++i) {
          const p: Readonly<AutoMovieVector2Tuple> = ConicApproximation.evaluate(arc, i / 97);
          assert.ok(
            nclose((p[0] / rx) ** 2 + (p[1] / ry) ** 2, 1, 1e-6),
            "analytic implicit conic",
          );
        }
      }

      const exponential: IAutoMoviePlanarCurveSource = {
        domain: { start: 0, end: 0.8 },
        breaks: [0.3],
        closed: false,
        evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [t, Math.exp(t)],
        derivative: (
          t: number,
          order: 1 | 2 | 3 | 4 | 5,
        ): Readonly<AutoMovieVector2Tuple> => [order === 1 ? 1 : 0, Math.exp(t)],
      };
      const fit: IAutoMovieConicApproximation.IResult = ConicApproximation.approximateGhosh(
        exponential,
        options,
      );
      assert.equal(
        fit.success ? fit.type : "refused",
        "complete",
        "broken graph complete",
      );
      assert.ok(
        fit.arcs.every(
          (arc: IAutoMovieRegisteredConicArc): boolean =>
            !(arc.domain[0] < 0.3 && arc.domain[1] > 0.3),
        ),
        "no arc spans the break",
      );
      assert.deepStrictEqual(exponential.breaks, [0.3], "break list unchanged");

      const unbudgeted: IAutoMovieConicApproximation.IResult = ConicApproximation.approximateGhosh(
        exponential,
        { ...options, maximumArcs: 0 },
      );
      assert.ok(
        !unbudgeted.success || unbudgeted.type !== "complete",
        "a zero arc budget is not complete",
      );
    },
  );

  test(
    "displaceGhoshApproximation finds displacement along the supplied normal",
    (): void => {
      const found = ConicApproximation.displaceGhoshApproximation(
        { value: [1, 2, 4], normal: [0, 1, 0] },
        0.5,
      );
      assert.ok(found !== undefined && nclose(found, 2, 1e-12), "the larger root");
      const onConic = ConicApproximation.displaceGhoshApproximation(
        { value: [1, 0, 0], normal: [0, 1, 0] },
        0.5,
      );
      assert.ok(
        onConic !== undefined && nclose(onConic, 0, 1e-12),
        "already on the conic",
      );
      assert.equal(
        ConicApproximation.displaceGhoshApproximation(
          { value: [1, 2, 4], normal: [0, 0, 0] },
          0.5,
        ),
        undefined,
        "a zero normal",
      );
    },
  );
});

function assertParameters(
  actual: IAutoMovieCubicCriticalParameters,
  expected: IAutoMovieCubicCriticalParameters,
  label: string,
): void {
  // Both nonempty reference roots are dyadic. Allow rounding near t = 1/2.
  const tolerance: number = 1e-14;
  for (const key of [
    "breaks",
    "zeroCurvature",
    "affineCritical",
    "stationary",
  ] as const) {
    assert.equal(actual[key].length, expected[key].length, `${label}: ${key} count`);
    expected[key].forEach((value: number, i: number): void => {
      assert.ok(nclose(actual[key][i]!, value, tolerance), `${label}: ${key}[${i}]`);
    });
  }
  assert.equal(actual.collinear, expected.collinear, `${label}: collinearity`);
  assert.deepStrictEqual(
    actual.diagnostics,
    expected.diagnostics,
    `${label}: diagnostics`,
  );
}

/** Analytic planar sources and the budget the conic approximation tests share. */
namespace RecoveryConicSources {
  /** A 1e-5 mm tolerance within 128 arcs and depth 20. */
  export function options(): IAutoMovieConicApproximation.IOptions {
    return { toleranceMm: 1e-5, maximumArcs: 128, maximumDepth: 20 };
  }

  /** The line y = 2t + 3 on [0, 2]. */
  export function line(): IAutoMoviePlanarCurveSource {
    return {
      domain: { start: 0, end: 2 },
      breaks: [],
      closed: false,
      evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [t, 2 * t + 3],
      derivative: (
        _t: number,
        order: 1 | 2 | 3 | 4 | 5,
      ): Readonly<AutoMovieVector2Tuple> => (order === 1 ? [1, 2] : [0, 0]),
    };
  }

  /** The cubic y = t³ on [-1, 1], its inflection at 0 supplied as a break. */
  export function cubic(): IAutoMoviePlanarCurveSource {
    return {
      domain: { start: -1, end: 1 },
      breaks: [0],
      closed: false,
      evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [t, t ** 3],
      derivative: (
        t: number,
        order: 1 | 2 | 3 | 4 | 5,
      ): Readonly<AutoMovieVector2Tuple> =>
        order === 1
          ? [1, 3 * t * t]
          : order === 2
            ? [0, 6 * t]
            : order === 3
              ? [0, 6]
              : [0, 0],
    };
  }

  /** The convex nonconic y = t² + 0.1·t³ on [0, 1]. */
  export function convex(): IAutoMoviePlanarCurveSource {
    return {
      domain: { start: 0, end: 1 },
      breaks: [],
      closed: false,
      evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [
        t,
        t * t + 0.1 * t ** 3,
      ],
      derivative: (
        t: number,
        order: 1 | 2 | 3 | 4 | 5,
      ): Readonly<AutoMovieVector2Tuple> =>
        order === 1
          ? [1, 2 * t + 0.3 * t * t]
          : order === 2
            ? [0, 2 + 0.6 * t]
            : order === 3
              ? [0, 0.6]
              : [0, 0],
    };
  }
}

/**
 * A registered rational quadratic arc's point at `u`, by independent Bernstein
 * evaluation of its saved controls and weight.
 */
function evaluateRecoveryConicArc(
  arc: IAutoMovieRegisteredConicArc,
  u: number,
): Readonly<AutoMovieVector2Tuple> {
  const weights: readonly [number, number, number] = [
    (1 - u) ** 2,
    2 * arc.weight * u * (1 - u),
    u * u,
  ];
  const denominator: number = weights[0] + weights[1] + weights[2];
  return [
    (weights[0] * arc.controls[0][0] +
      weights[1] * arc.controls[1][0] +
      weights[2] * arc.controls[2][0]) /
      denominator,
    (weights[0] * arc.controls[0][1] +
      weights[1] * arc.controls[1][1] +
      weights[2] * arc.controls[2][1]) /
      denominator,
  ];
}

/**
 * The distance from `q` to the nearest point of a curve on `[a, b]`.
 *
 * An independent geometric oracle: scan the complete parameter interval, then
 * refine its best cell by ternary search. Small analytic arcs have no rapid
 * oscillation, so the 128-cell scan identifies the nearest basin.
 */
function measureRecoveryCurveNearest(
  q: Readonly<AutoMovieVector2Tuple>,
  evaluate: (t: number) => Readonly<AutoMovieVector2Tuple>,
  a: number,
  b: number,
): number {
  function separation(t: number): number {
    const p: Readonly<AutoMovieVector2Tuple> = evaluate(t);
    return Math.hypot(q[0] - p[0], q[1] - p[1]);
  }
  let index: number = 0;
  let best: number = Infinity;
  for (let i: number = 0; i <= 128; ++i) {
    const value: number = separation(a + ((b - a) * i) / 128);
    if (value < best) {
      best = value;
      index = i;
    }
  }
  let low: number = a + ((b - a) * Math.max(0, index - 1)) / 128;
  let high: number = a + ((b - a) * Math.min(128, index + 1)) / 128;
  for (let i: number = 0; i < 64; ++i) {
    const left: number = (2 * low + high) / 3;
    const right: number = (low + 2 * high) / 3;
    if (separation(left) < separation(right)) high = right;
    else low = left;
  }
  return Math.min(best, separation((low + high) / 2));
}
