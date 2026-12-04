import type {
  AutoMovieVector3Tuple,
  IAutoMovieAffineBoxBound,
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryChartBatch,
  IAutoMovieRecoveryChartBoxSolve,
  IAutoMovieRecoveryChartControlRelations,
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartFitRows,
  IAutoMovieRecoveryChartMap,
  IAutoMovieRecoveryDiskChart,
  IAutoMovieRecoveryImageInput,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryOrderedLineage,
  IAutoMovieRecoverySectionsInput,
  IAutoMovieRecoverySlabObservation,
  IAutoMovieRecoverySourceLineage,
  IAutoMovieRecoveryTrackLinkage,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import {
  throwsError,
} from "../../../../test/src/features/internal/throwsError";
import {
  createRecoveryConflictingSceneFixture,
} from "../../../../tooling/test-runner/src/support/recovery/createRecoveryConflictingSceneFixture";
import {
  createRecoveryMapInput,
} from "../../../../tooling/test-runner/src/support/recovery/createRecoveryMapNumericalFixture";
import {
  createRecoverySceneInput,
} from "../../../../tooling/test-runner/src/support/recovery/createRecoverySceneNumericalFixture";
import {
  recoveryImageFixture,
} from "../../../../tooling/test-runner/src/support/recovery/recoveryImageFixture";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieRecoveryChartFit,
  AutoMovieRecoveryChartMap,
  AutoMovieRecoveryObservation,
  AutoMovieRecoveryOrderedLineage,
  AutoMovieRecoveryShape,
} from "../index";

describe("AutoMovieRecoveryObservation", (): void => {
  describe("registered sources and image observations", (): void => {
    test("preserves observation controls without carrying mesh storage", (): void => {
      const input: IAutoMovieRecoveryInput = {
        verticesMm: [[0, 0, 0]],
        triangles: [[0, 0, 0]],
        axis: [0, 0, 1],
        reference: [1, 0, 0],
        stepMm: 2,
        toleranceMm: 0.1,
        chordToleranceMm: 0.05,
        maxSections: 8,
        maxSpans: 16,
        exactCoordinateAliases: true,
        sourceOrientationSign: -1,
        cornerDegrees: 30,
        criticalPolicy: "boundary-regular-path-v1",
      };
      const {
        verticesMm: _vertices,
        triangles: _triangles,
        ...policy
      }: IAutoMovieRecoveryInput = input;
      assert.deepStrictEqual(
        AutoMovieRecoveryObservation.createObservationPolicy(input),
        policy,
        "with a critical policy",
      );
      const { criticalPolicy: _critical, ...plain }: IAutoMovieRecoveryInput =
        input;
      const {
        criticalPolicy: _policy,
        ...plainPolicy
      }: ReturnType<typeof AutoMovieRecoveryObservation.createObservationPolicy> = policy;
      assert.deepStrictEqual(
        AutoMovieRecoveryObservation.createObservationPolicy(plain),
        plainPolicy,
        "without one",
      );
    });

    test("round-trips finite and unavailable numerical diagnostics distinctly", (): void => {
      assert.deepStrictEqual(
        [
          AutoMovieRecoveryObservation.encodeDiagnosticNumber(3.5),
          AutoMovieRecoveryObservation.encodeDiagnosticNumber(-0.25),
        ],
        [3.5, -0.25],
        "finite values",
      );
      assert.equal(
        AutoMovieRecoveryObservation.encodeDiagnosticNumber(Number.MAX_VALUE) ===
          Number.MAX_VALUE &&
          AutoMovieRecoveryObservation.encodeDiagnosticNumber(-Number.MAX_VALUE) ===
            -Number.MAX_VALUE &&
          Object.is(AutoMovieRecoveryObservation.encodeDiagnosticNumber(-0), -0),
        true,
        "finite extremes and signed zero are kept",
      );
      const overflow: number = 1e308 * 10;
      assert.deepStrictEqual(
        [
          AutoMovieRecoveryObservation.encodeDiagnosticNumber(overflow),
          AutoMovieRecoveryObservation.encodeDiagnosticNumber(-overflow),
        ],
        ["+Infinity", "-Infinity"],
        "overflowed values",
      );
      assert.deepStrictEqual(
        JSON.parse(
          JSON.stringify([
            AutoMovieRecoveryObservation.encodeDiagnosticNumber(NaN),
            null,
          ]),
        ),
        ["NaN", null],
        "computed NaN survives a JSON round trip independently of an unavailable value",
      );
    });

    test("applies normalized reflected Gaussian smoothing and derivatives", (): void => {
      // Half-sample reflection at the border means the same sampled weights
      // multiply the mirrored pixel values.

      const constant: Float64Array = new Float64Array(12).fill(5);
      const blurred: Float64Array = AutoMovieRecoveryObservation.filterImageGaussian(
        constant,
        4,
        3,
        2,
      );
      const slope: Float64Array = AutoMovieRecoveryObservation.filterImageGaussian(
        constant,
        4,
        3,
        2,
        "x",
      );
      assert.equal(
        Array.from(blurred).every((value: number): boolean =>
          nclose(value, 5, 1e-12),
        ),
        true,
        "a constant chart stays constant",
      );
      assert.equal(
        Array.from(slope).every((value: number): boolean =>
          nclose(value, 0, 1e-12),
        ),
        true,
        "a constant chart has no slope",
      );

      const impulse: Float64Array = new Float64Array(81);
      impulse[4 * 9 + 4] = 1;
      let total: number = 0;
      for (let k: number = -4; k <= 4; k++) total += Math.exp(-0.5 * k * k);
      const g0: number = 1 / total;
      const g1: number = Math.exp(-0.5) / total;
      const centre: Float64Array = AutoMovieRecoveryObservation.filterImageGaussian(
        impulse,
        9,
        9,
        1,
      );
      const derivative: Float64Array = AutoMovieRecoveryObservation.filterImageGaussian(
        impulse,
        9,
        9,
        1,
        "x",
      );
      assert.equal(
        nclose(centre[4 * 9 + 4]!, g0 * g0, 1e-12),
        true,
        "the impulse response at the centre",
      );
      assert.equal(
        nclose(derivative[4 * 9 + 5]!, -g0 * g1, 1e-12),
        true,
        "the derivative beside the impulse",
      );
    });

    test("borrows registered triangle buffers and preserves millimetre coordinates", (): void => {
      // The source geometry is already registered in millimetres; applying the
      // supplied registration matrix again would move the triangle.

      type Input = Parameters<typeof AutoMovieRecoveryObservation.prepareInput>[0];
      function makeInput(): Input {
        return {
          registration: {
            units: "mm",
            frame: "registered-triangle",
            handedness: "right-handed",
            sourceToRegistered: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 4, 5, 6, 1],
            evaluatedPose: "fixed",
            componentPolicy: "all-evaluated",
            uncertainty: ["visibility is caller supplied"],
          },
          verticesMm: [
            [4, 5, 6],
            [7, 5, 6],
            [4, 7, 6],
          ],
          triangles: [[0, 1, 2]],
          policy: {
            axis: [0, 1, 0],
            reference: [1, 0, 0],
            stepMm: 1,
            toleranceMm: 0.01,
            chordToleranceMm: 0.01,
            maxSections: 16,
            maxSpans: 16,
            exactCoordinateAliases: false,
            sourceOrientationSign: 1,
            cornerDegrees: 45,
          },
        };
      }
      const input: Input = makeInput();
      const original: string = JSON.stringify(input);
      const admitted: ReturnType<typeof AutoMovieRecoveryObservation.prepareInput> =
        AutoMovieRecoveryObservation.prepareInput(input);
      assert.equal(
        admitted.type,
        "complete",
        "registered triangle admitted",
      );
      assert.equal(admitted.success, true);
      assert.equal(
        admitted.value.observation.verticesMm === input.verticesMm &&
          admitted.value.observation.triangles === input.triangles &&
          admitted.value.registration === input.registration,
        true,
        "coordinates and topology are borrowed without a second transform",
      );
      assert.deepStrictEqual(
        JSON.stringify(input),
        original,
        "registration and geometry stay unchanged",
      );
    });

    test("observes fixed-background RGB support and refuses invalid masks", (): void => {
      /** An independently authored malformed pixel or camera input. */
      interface RecoveryImageMutation {
        name: string;
        make: (value: IAutoMovieRecoveryImageInput) => void;
        reason: string;
      }

      const input: IAutoMovieRecoveryImageInput = recoveryImageFixture();
      const result: ReturnType<typeof AutoMovieRecoveryObservation.observeImages> =
        AutoMovieRecoveryObservation.observeImages(input);
      assert.equal(
        result.type,
        "complete",
        "supported image observation completes",
      );
      assert.equal(result.success, true);
      for (const view of result.value.views) {
        assert.equal(view.rows.length, 400, "every occupied row retained");
        assert.equal(
          nclose(view.rows[0].yMm, 0.125) && nclose(view.rows.at(-1)!.yMm, 99.875),
          true,
          "row chart preserves physical pixel centres",
        );
        assert.equal(
          nclose(view.quantizationMm, 0.125),
          true,
          "quantization remains conditional half pitch",
        );
      }
      const first: (typeof result.value.views)[number]["rows"][number] =
        result.value.views[0].rows[0];
      const t: number = first.yMm / 100;
      const radius: number = 18 + 8 * t - 12 * t * t + 5 * t * t * t;
      const centre: number = 2 - 4 * t + 2 * t * t;
      assert.equal(
        Math.abs(first.lowerMm - (centre - radius)) <= 0.125 &&
          Math.abs(first.upperMm - (centre + radius)) <= 0.125,
        true,
        "left and right supports locate analytic pixel cells",
      );
      result.value.views[0].camera.principalPointPx[0] = 999;
      assert.equal(
        input.views[0].camera.principalPointPx[0],
        128,
        "result camera metadata does not alias input",
      );
      const threshold: IAutoMovieRecoveryImageInput = recoveryImageFixture();
      threshold.background.threshold = 210;
      assert.equal(
        AutoMovieRecoveryObservation.observeImages(threshold).type,
        "complete",
        "foreground includes exact threshold",
      );
      threshold.background.threshold = 211;
      assert.equal(
        AutoMovieRecoveryObservation.observeImages(threshold).type,
        "refused",
        "adjacent colour below threshold stays background",
      );
      const diagonal: IAutoMovieRecoveryImageInput = recoveryImageFixture();
      for (const view of diagonal.views) {
        view.rgb8.fill(240);
        for (let row: number = 100; row < 104; row++)
          view.rgb8[3 * (row * view.width + row)] = 0;
      }
      assert.equal(
        AutoMovieRecoveryObservation.observeImages(diagonal).type,
        "complete",
        "diagonal occupied cells retain eight-connected support",
      );
      for (const channel of [1, 2]) {
        for (const view of diagonal.views) {
          view.rgb8.fill(240);
          for (let row: number = 100; row < 104; row++)
            view.rgb8[3 * (row * view.width + row) + channel] = 220;
        }
        assert.equal(
          AutoMovieRecoveryObservation.observeImages(diagonal).type,
          "complete",
          `exact threshold in channel ${channel} establishes foreground`,
        );
      }
      const tiny: IAutoMovieRecoveryImageInput = {
        ...input,
        background: { rgb: [0, 127, 255], threshold: 20 },
        budget: { maxPixels: 108, maxViews: 3, maxRows: 12 },
        views: input.views.map(
          (view: (typeof input.views)[number]): (typeof input.views)[number] => ({
            ...view,
            width: 6,
            height: 6,
            rgb8: new Uint8Array(108),
            camera: { ...view.camera, principalPointPx: [3, 5] },
          }),
        ),
      };
      for (let channel: number = 0; channel < 3; channel++) {
        for (const view of tiny.views)
          for (let at: number = 0; at < view.rgb8.length; at += 3)
            view.rgb8.set(tiny.background.rgb, at);
        for (const distance of [0.5, 20, 20.5, 255]) {
          tiny.background.threshold = distance;
          for (let value: number = 0; value < 256; value++) {
            for (const view of tiny.views)
              for (let row: number = 1; row <= 4; row++)
                for (let column: number = 1; column <= 4; column++)
                  view.rgb8[3 * (row * 6 + column) + channel] = value;
            assert.deepStrictEqual(
              AutoMovieRecoveryObservation.observeImages(tiny).type,
              Math.abs(value - tiny.background.rgb[channel]) >= distance
                ? "complete"
                : "refused",
              `channel ${channel}, byte ${value}, threshold ${distance} follows the declared distance predicate`,
            );
          }
        }
      }
      const variants: RecoveryImageMutation[] = [
        {
          name: "empty",
          make: (value: IAutoMovieRecoveryImageInput): void => {
            value.views[0].rgb8.fill(240);
          },
          reason: "insufficient-support",
        },
        {
          name: "border",
          make: (value: IAutoMovieRecoveryImageInput): void => {
            value.views[0].rgb8[0] = 0;
          },
          reason: "clipped-foreground",
        },
        {
          name: "hole",
          make: (value: IAutoMovieRecoveryImageInput): void => {
            value.views[0].rgb8.fill(
              240,
              3 * (100 * 256 + 128),
              3 * (100 * 256 + 129),
            );
          },
          reason: "unsupported-support",
        },
        {
          name: "missing row",
          make: (value: IAutoMovieRecoveryImageInput): void => {
            value.views[0].rgb8.fill(240, 3 * 100 * 256, 3 * 101 * 256);
          },
          reason: "unsupported-support",
        },
        {
          name: "disconnected consecutive rows",
          make: (value: IAutoMovieRecoveryImageInput): void => {
            const view: (typeof value.views)[number] = value.views[0];
            view.rgb8.fill(240);
            for (let row: number = 100; row < 108; row++) {
              const first: number = row < 104 ? 50 : 180;
              for (let column: number = first; column < first + 20; column++)
                view.rgb8[3 * (row * view.width + column)] = 0;
            }
          },
          reason: "invalid-pixel-support",
        },

        {
          name: "pixel budget",
          make: (value: IAutoMovieRecoveryImageInput): void => {
            value.budget.maxPixels = 1;
          },
          reason: "budget-exhausted",
        },
        {
          name: "row budget",
          make: (value: IAutoMovieRecoveryImageInput): void => {
            value.budget.maxRows = 10;
          },
          reason: "budget-exhausted",
        },
        {
          name: "view budget",
          make: (value: IAutoMovieRecoveryImageInput): void => {
            value.budget.maxViews = 2;
          },
          reason: "invalid-capture",
        },
        {
          name: "truncated RGB view",
          make: (value: IAutoMovieRecoveryImageInput): void => {
            value.views[0].rgb8 = value.views[0].rgb8.subarray(0, -1);
          },
          reason: "invalid-capture: RGB8 length",
        },
        {
          name: "background channel above a byte",
          make: (value: IAutoMovieRecoveryImageInput): void => {
            value.background.rgb[0] = 256;
          },
          reason: "invalid-capture: fixed RGB background",
        },
        {
          name: "background threshold above a byte",
          make: (value: IAutoMovieRecoveryImageInput): void => {
            value.background.threshold = 256;
          },
          reason: "invalid-capture: fixed RGB background",
        },
        {
          name: "missing object identity",
          make: (value: IAutoMovieRecoveryImageInput): void => {
            value.objectId = " ";
          },
          reason: "invalid-capture: named object",
        },
        {
          name: "duplicate view identity",
          make: (value: IAutoMovieRecoveryImageInput): void => {
            value.views[1].id = value.views[0].id;
          },
          reason: "invalid-capture: distinct view identities",
        },
      ];
      const unrefused: string[] = [];
      for (const variant of variants) {
        const malformed: IAutoMovieRecoveryImageInput = recoveryImageFixture();
        variant.make(malformed);
        const refusal: ReturnType<
          typeof AutoMovieRecoveryObservation.observeImages
        > = AutoMovieRecoveryObservation.observeImages(malformed);
        if (
          refusal.success ||
          refusal.type !== "refused" ||
          !refusal.diagnostics.some((message: string): boolean =>
            message.includes(variant.reason),
          )
        )
          unrefused.push(
            `${variant.name}: ${refusal.type} ${refusal.diagnostics.join(" ")}`,
          );
      }
      assert.deepStrictEqual(
        unrefused,
        [],
        "invalid captures retain their admission causes",
      );
      for (const invalid of [0, -1]) {
        const malformed: IAutoMovieRecoveryImageInput = recoveryImageFixture();
        malformed.budget.maxPixels = invalid;
        assert.equal(
          AutoMovieRecoveryObservation.observeImages(malformed).type,
          "refused",
          `invalid pixel budget ${invalid} refuses before scanning`,
        );
      }
      for (const invalid of [0, -1]) {
        const malformed: IAutoMovieRecoveryImageInput = recoveryImageFixture();
        malformed.budget.maxViews = invalid;
        assert.equal(
          AutoMovieRecoveryObservation.observeImages(malformed).type,
          "refused",
          `invalid view budget ${invalid} refuses before scanning`,
        );
      }
      for (const invalid of [0, -1]) {
        const malformed: IAutoMovieRecoveryImageInput = recoveryImageFixture();
        malformed.budget.maxRows = invalid;
        assert.equal(
          AutoMovieRecoveryObservation.observeImages(malformed).type,
          "refused",
          `invalid row budget ${invalid} refuses before scanning`,
        );
      }
      for (const offset of [1e20, Number.MAX_VALUE]) {
        const overflow: IAutoMovieRecoveryImageInput = recoveryImageFixture();
        overflow.views[0].camera.principalPointPx[0] = offset;
        assert.equal(
          AutoMovieRecoveryObservation.observeImages(overflow).type,
          "refused",
          "unrepresentable metric chart refuses",
        );
      }
      const underflow: IAutoMovieRecoveryImageInput = recoveryImageFixture();
      underflow.views[0].camera.pixelPitchMm = Number.MIN_VALUE;
      assert.equal(
        AutoMovieRecoveryObservation.observeImages(underflow).type,
        "refused",
        "metre pitch underflow refuses",
      );
      const controller: AbortController = new AbortController();
      controller.abort();
      assert.equal(
        AutoMovieRecoveryObservation.observeImages(input, {
          cancelled: (): boolean => controller.signal.aborted,
        }).type,
        "cancelled",
        "pre-aborted observation is cancelled",
      );
      assert.equal(
        AutoMovieRecoveryObservation.observeImages(input, {
          onProgress: (): void => {
            throw new Error("observer failure");
          },
        }).type,
        "failed",
        "progress failure remains failed",
      );
    });
  });

  describe("mesh lineage", (): void => {
    test("preserves acquisition lineage separately from source-free geometry", (): void => {
      const input: Parameters<typeof AutoMovieRecoveryObservation.observeMesh>[0] =
        {
          verticesMm: [
            [0, 0, 0],
            [3, 0, 0],
            [0, 0, 3],
            [0, 3, 0],
          ],
          triangles: [
            [0, 3, 1],
            [0, 2, 3],
            [0, 1, 2],
            [1, 3, 2],
          ],
          axis: [0, 1, 0],
          reference: [1, 0, 0],
          stepMm: 1,
          toleranceMm: 0.01,
          chordToleranceMm: 0.01,
          maxSections: 32,
          maxSpans: 32,
          exactCoordinateAliases: false,
          sourceOrientationSign: 1,
          cornerDegrees: 45,
        };
      const before: string = JSON.stringify(input);
      const baseline: ReturnType<typeof AutoMovieRecoveryObservation.observeMesh> =
        AutoMovieRecoveryObservation.observeMesh(input);
      const records: IAutoMovieRecoverySourceLineage[] = [];
      const observed: ReturnType<typeof AutoMovieRecoveryObservation.observeMesh> =
        AutoMovieRecoveryObservation.observeMesh(input, {
          onSourceLineage: (record: IAutoMovieRecoverySourceLineage): void => {
            records.push({
              ...record,
              sourceTriangleIds: [...record.sourceTriangleIds],
            });
          },
        });
      if (
        ((!baseline.success || baseline.type !== "complete") &&
          (!baseline.success || baseline.type !== "partial")) ||
        ((!observed.success || observed.type !== "complete") &&
          (!observed.success || observed.type !== "partial"))
      )
        throw new Error(
          "Generic tetrahedron observation must publish coefficients",
        );
      assert.deepStrictEqual(
        JSON.stringify(observed.value),
        JSON.stringify(baseline.value),
        "observer leaves source-free result unchanged",
      );
      assert.deepStrictEqual(
        JSON.stringify(input),
        before,
        "source arrays remain unchanged",
      );
      const interior: IAutoMovieRecoverySourceLineage[] = records.filter(
        (record: IAutoMovieRecoverySourceLineage): boolean =>
          record.coordinateMm > 0 && record.coordinateMm < 3,
      );
      assert.equal(interior.length > 0, true, "interior cuts deliver lineage");
      for (const record of interior) {
        assert.deepStrictEqual(
          [...record.sourceTriangleIds].sort(
            (a: number, b: number): number => a - b,
          ),
          [0, 1, 3],
          "original side ordinals survive",
        );
        assert.equal(
          record.publication.success
            ? record.publication.type
            : record.publication.type,
          "closed",
          "interior cut is closed",
        );
        if (!record.publication.success || record.publication.type !== "closed")
          throw new Error("Closed tetrahedron cut expected");
        const section: (typeof observed.value.loft.sections)[number] | undefined =
          observed.value.loft.sections.find(
            (candidate: (typeof observed.value.loft.sections)[number]): boolean =>
              candidate.coordinateMm === record.coordinateMm,
          );
        assert.deepStrictEqual(
          section?.loops[record.publication.loopIndex]?.curve.name,
          record.publication.curveName,
          "lineage names its published curve",
        );
      }
      const open: Parameters<typeof AutoMovieRecoveryObservation.observeMesh>[0] = {
        ...input,
        verticesMm: [
          [0, 0, 0],
          [3, 0, 0],
          [0, 3, 0],
        ],
        triangles: [[0, 1, 2]],
      };
      const openRecords: IAutoMovieRecoverySourceLineage[] = [];
      const opened: ReturnType<typeof AutoMovieRecoveryObservation.observeMesh> =
        AutoMovieRecoveryObservation.observeMesh(open, {
          onSourceLineage: (record: IAutoMovieRecoverySourceLineage): void => {
            openRecords.push(record);
          },
        });
      if (
        (!opened.success || opened.type !== "complete") &&
        (!opened.success || opened.type !== "partial")
      )
        throw new Error("Open triangle must retain its partial observation");
      assert.equal(
        openRecords.some(
          (record: IAutoMovieRecoverySourceLineage): boolean =>
            record.publication.success && record.publication.type === "open",
        ),
        true,
        "open contours deliver lineage",
      );
      for (const record of openRecords) {
        if (!record.publication.success || record.publication.type !== "open")
          continue;
        assert.deepStrictEqual(
          record.sourceTriangleIds,
          [0],
          "open source face ordinal",
        );
        const report: (typeof opened.value.reports)[number] | undefined =
          opened.value.reports.find(
            (candidate: (typeof opened.value.reports)[number]): boolean =>
              candidate.coordinateMm === record.coordinateMm,
          );
        assert.deepStrictEqual(
          report?.open[record.publication.reportIndex]?.curve.name,
          record.publication.curveName,
          "lineage names its open report",
        );
      }
      const failedRecords: IAutoMovieRecoverySourceLineage[] = [];
      AutoMovieRecoveryObservation.observeMesh(
        { ...input, maxSpans: 1 },
        {
          onSourceLineage: (record: IAutoMovieRecoverySourceLineage): void => {
            failedRecords.push(record);
          },
        },
      );
      assert.equal(
        failedRecords.some(
          (record: IAutoMovieRecoverySourceLineage): boolean =>
            !record.publication.success &&
            record.publication.type === "failed" &&
            record.publication.diagnostic.length > 0,
        ),
        true,
        "local fitting failure retains lineage",
      );
      let delivered: number = 0;
      const failed: ReturnType<typeof AutoMovieRecoveryObservation.observeMesh> =
        AutoMovieRecoveryObservation.observeMesh(input, {
          onSourceLineage: (): void => {
            delivered++;
            throw new Error("lineage observer failed");
          },
        });
      assert.equal(
        failed.type,
        "failed",
        "callback exception fails observation",
      );
      assert.deepStrictEqual(
        failed.diagnostics,
        ["lineage observer failed"],
        "observer exception remains visible",
      );
      assert.equal(delivered, 1, "failed callback stops delivery");
      assert.equal(failed.success, false);
      assert.equal("value" in failed, false, "failed observer publishes no value");
      const during: AbortController = new AbortController();
      const cancelled: ReturnType<typeof AutoMovieRecoveryObservation.observeMesh> =
        AutoMovieRecoveryObservation.observeMesh(input, {
          cancelled: (): boolean => during.signal.aborted,
          onSourceLineage: (): void => {
            delivered++;
            during.abort();
          },
        });
      assert.equal(
        cancelled.type,
        "cancelled",
        "callback abort cancels observation",
      );
      assert.equal(delivered, 2, "abort stops further delivery");
      assert.equal(cancelled.success, false);
      assert.equal("value" in cancelled, false, "cancelled observation publishes no value");
      const preaborted: ReturnType<
        typeof AutoMovieRecoveryObservation.observeMesh
      > = AutoMovieRecoveryObservation.observeMesh(input, {
        cancelled: (): boolean => during.signal.aborted,
        onSourceLineage: (): void => {
          delivered++;
        },
      });
      assert.equal(
        preaborted.type,
        "cancelled",
        "pre-abort preserves cancellation",
      );
      assert.equal(delivered, 2, "pre-abort delivers no lineage");
    });

    test("retains fixed-plane components, frames and Hermite geometry", (): void => {
      const vertices: IAutoMovieRecoverySectionsInput["verticesMm"] = [
        [0, 0, 0],
        [3, 0, 0],
        [0, 0, 3],
        [0, 3, 0],
      ];
      const triangles: IAutoMovieRecoverySectionsInput["triangles"] = [
        [0, 3, 1],
        [0, 2, 3],
        [0, 1, 2],
        [1, 3, 2],
      ];
      const input: IAutoMovieRecoverySectionsInput = {
        name: "two-components",
        coordinatesMm: [2, 0.5, -1, 3],
        verticesMm: [
          ...vertices,
          ...vertices.map(
            (p: [number, number, number]): [number, number, number] => [
              p[0] + 10,
              p[1],
              p[2],
            ],
          ),
        ],
        triangles: [
          ...triangles,
          ...triangles.map(
            (t: [number, number, number]): [number, number, number] => [
              t[0] + 4,
              t[1] + 4,
              t[2] + 4,
            ],
          ),
        ],
        axis: [0, 2, 0],
        reference: [2, 0, 0],
        toleranceMm: 0.01,
        maxSpans: 32,
        exactCoordinateAliases: false,
        sourceOrientationSign: 1,
        cornerDegrees: 45,
      };
      const before: string = JSON.stringify(input);
      const lineage: IAutoMovieRecoverySourceLineage[] = [];
      const observed: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(input, {
        curveFormat: "hermite",
        onSourceLineage: (record: IAutoMovieRecoverySourceLineage): void => {
          lineage.push(record);
        },
      });
      if (
        (!observed.success || observed.type !== "complete") &&
        (!observed.success || observed.type !== "partial")
      )
        throw new Error("Named tetrahedron cuts must retain observations");
      assert.equal(observed.type, "partial", "selected contact remains partial");
      assert.deepStrictEqual(
        observed.value.sections.map(
          (section: (typeof observed.value.sections)[number]): number =>
            section.coordinateMm,
        ),
        [...input.coordinatesMm],
        "only requested cuts in original order",
      );
      assert.deepStrictEqual(
        observed.value.sections.map(
          (section: (typeof observed.value.sections)[number]): number =>
            section.loops.length,
        ),
        [2, 2, 0, 0],
        "both components survive",
      );
      assert.deepStrictEqual(
        observed.value.axis,
        input.axis,
        "original nonunit axis retained",
      );
      const normal = observed.value.frame.n;
      const expectedNormal: readonly number[] = [0, 1, 0];
      assert.equal(
        normal.length === expectedNormal.length &&
          normal.every((value, at) =>
            nclose(value, expectedNormal[at]!, 0),
          ),
        true,
        "actual normal is normalized",
      );
      assert.deepStrictEqual(
        JSON.stringify(input),
        before,
        "source input unchanged",
      );
      assert.equal(
        observed.value.reports[3]!.isolatedContactsMm.length === 2,
        true,
        "two isolated apex contacts retained",
      );
      assert.equal(
        lineage
          .filter(
            (record: IAutoMovieRecoverySourceLineage): boolean =>
              record.coordinateMm === 3,
          )
          .every(
            (record: IAutoMovieRecoverySourceLineage): boolean =>
              !record.publication.success &&
              record.publication.type === "degenerate",
          ),
        true,
        "tangent lineage remains degenerate",
      );
      for (const section of observed.value.sections) {
        for (const loop of section.loops) {
          assert.equal(loop.curve.type, "cubicHermite", "Hermite basis is actual");
          assert.equal(
            loop.curve.name.startsWith("two-components."),
            true,
            "collection names every contour",
          );
          assert.equal(
            loop.curve.phaseIntervals.every((h: number): boolean => h > 0),
            true,
            "actual physical phase widths",
          );
          for (const span of loop.curve.spans)
            assert.equal(
              nclose(span.start[1], section.coordinateMm, 1e-12) &&
                nclose(span.end[1], section.coordinateMm, 1e-12),
              true,
              "section endpoints stay on requested physical plane",
            );
        }
      }
      const interiorLineage: IAutoMovieRecoverySourceLineage[] = lineage.filter(
        (record: IAutoMovieRecoverySourceLineage): boolean =>
          record.coordinateMm === 0.5,
      );
      assert.equal(interiorLineage.length, 2, "one lineage per component");
      assert.deepStrictEqual(
        [...interiorLineage[0]!.sourceTriangleIds].sort(
          (a: number, b: number): number => a - b,
        ),
        [0, 1, 3],
        "first component original side faces",
      );
      assert.deepStrictEqual(
        [...interiorLineage[1]!.sourceTriangleIds].sort(
          (a: number, b: number): number => a - b,
        ),
        [4, 5, 7],
        "second component original side faces",
      );
      const exactLineage: IAutoMovieRecoverySourceLineage[] = [];
      const singlePlane: IAutoMovieRecoverySectionsInput = {
        ...input,
        coordinatesMm: [0.5],
      };
      const curveOnly: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(singlePlane, {
        curveFormat: "hermite",
      });
      const exact: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(
        { ...singlePlane, includeExactSourceLineage: true },
        {
          curveFormat: "hermite",
          onSourceLineage: (record: IAutoMovieRecoverySourceLineage): void => {
            exactLineage.push(record);
          },
        },
      );
      if (
        ((!curveOnly.success || curveOnly.type !== "complete") &&
          (!curveOnly.success || curveOnly.type !== "partial")) ||
        ((!exact.success || exact.type !== "complete") &&
          (!exact.success || exact.type !== "partial"))
      )
        throw new Error(
          "Single-plane exact lineage must retain its coefficient publication",
        );
      assert.deepStrictEqual(
        exact.value,
        curveOnly.value,
        "exact retention adds no curve or plane",
      );
      assert.deepStrictEqual(
        [...(exactLineage[0]!.exactSourceTriangleIds ?? [])].sort(
          (a: number, b: number): number => a - b,
        ),
        [0, 1, 3],
        "single-plane exact first component",
      );
      assert.deepStrictEqual(
        [...(exactLineage[1]!.exactSourceTriangleIds ?? [])].sort(
          (a: number, b: number): number => a - b,
        ),
        [4, 5, 7],
        "single-plane exact second component",
      );
      const frame = exact.value.frame;
      const originalIds: number[] = input.triangles.map(
        (_face, i): number => 10 * (i + 1),
      );
      function selection(
        ids: readonly number[],
      ): IAutoMovieRecoveryOrderedLineage.IInput {
        return {
          name: input.name,
          sourceIdentity: "fixed-source",
          sourceSelectionIdentity: "fixed-selection",
          verticesMm: input.verticesMm,
          triangles: input.triangles,
          axis: input.axis,
          reference: input.reference,
          exactCoordinateAliases: input.exactCoordinateAliases,
          originalTriangleIds: ids,
          savedSections: [
            {
              coordinateMm: 0.5,
              sourceIdentity: "fixed-source",
              sourceSelectionIdentity: "fixed-selection",
              observationIdentity: "fixed-observation",
              frame,
              exactCoordinateAliases: input.exactCoordinateAliases,
              sourceLineage: exactLineage.map(
                (record): IAutoMovieRecoverySourceLineage => ({
                  ...record,
                  sourceTriangleIds: record.sourceTriangleIds.map(
                    (face): number => ids[face]!,
                  ),
                  exactSourceTriangleIds: record.exactSourceTriangleIds!.map(
                    (face): number => ids[face]!,
                  ),
                }),
              ),
            },
          ],
        };
      }
      const observeCuts = AutoMovieRecoveryOrderedLineage.observeCuts;
      const ordered = observeCuts(selection(originalIds));
      assert.deepStrictEqual(
        ordered.sections[0]!.contours[0]!.exactSourceTriangleIds,
        [10, 20, 40],
        "ordered recut maps only native face evidence",
      );
      assert.deepStrictEqual(
        ordered.frame,
        frame,
        "ordered recut retains the registered frame",
      );
      const greatest: number[] = [...originalIds];
      greatest[0] = Number.MAX_SAFE_INTEGER;
      assert.deepStrictEqual(
        observeCuts(selection(greatest)).sections[0]!.contours[0]!
          .exactSourceTriangleIds,
        [Number.MAX_SAFE_INTEGER, 20, 40],
        "the positive safe maximum remains a usable caller face ordinal",
      );
      const invalid: [string, number[]][] = [
        ["duplicate", [originalIds[1]!, ...originalIds.slice(1)]],
        ["negative", [-1, ...originalIds.slice(1)]],
        ["short", originalIds.slice(1)],
      ];
      for (const [label, ids] of invalid)
        assert.equal(
          throwsError(
            () => observeCuts(selection(ids)),
            "Original face mapping is not a complete injection",
          ),
          true,
          `Ordered face map refuses ${label}`,
        );
      const reversed: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(
        { ...input, axis: [0, -2, 0], coordinatesMm: [-2, -0.5, 1, -3] },
        { curveFormat: "hermite" },
      );
      if (
        (!reversed.success || reversed.type !== "complete") &&
        (!reversed.success || reversed.type !== "partial")
      )
        throw new Error("Reversed physical frame must remain supported");
      const reversedNormal = reversed.value.frame.n;
      const expectedReversedNormal: readonly number[] = [0, -1, 0];
      assert.equal(
        reversedNormal.length === expectedReversedNormal.length &&
          reversedNormal.every((value, at) =>
            nclose(value, expectedReversedNormal[at]!, 0),
          ),
        true,
        "reversed normal retained",
      );
      assert.deepStrictEqual(
        reversed.value.sections.map(
          (section: (typeof reversed.value.sections)[number]): number =>
            section.loops.length,
        ),
        [2, 2, 0, 0],
        "reversed physical planes preserve components",
      );
      const opened: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(
        {
          ...input,
          coordinatesMm: [0.5],
          verticesMm: [
            [0, 0, 0],
            [3, 0, 0],
            [0, 3, 0],
          ],
          triangles: [[0, 1, 2]],
        },
        {
          curveFormat: "hermite",
          onSourceLineage: (record: IAutoMovieRecoverySourceLineage): void => {
            lineage.push(record);
          },
        },
      );
      if (
        (!opened.success || opened.type !== "complete") &&
        (!opened.success || opened.type !== "partial")
      )
        throw new Error("Open plane observation must retain partial coefficients");
      assert.equal(
        opened.value.reports[0]!.open.length,
        1,
        "open source component retained",
      );
      assert.equal(
        opened.value.reports[0]!.open[0]!.curve.type,
        "cubicHermite",
        "open curve is Hermite",
      );
      assert.equal(
        lineage[lineage.length - 1]!.publication.type,
        "open",
        "open publication lineage",
      );
      AutoMovieRecoveryObservation.observeSections(
        { ...input, maxSpans: 1, coordinatesMm: [0.5] },
        {
          curveFormat: "hermite",
          onSourceLineage: (record: IAutoMovieRecoverySourceLineage): void => {
            lineage.push(record);
          },
        },
      );
      assert.equal(
        lineage[lineage.length - 1]!.publication.type,
        "failed",
        "exhausted fit retains source lineage",
      );
      for (const coordinatesMm of [[], [0.5, 0.5]]) {
        const refused: ReturnType<
          typeof AutoMovieRecoveryObservation.observeSections<"hermite">
        > = AutoMovieRecoveryObservation.observeSections(
          { ...input, coordinatesMm },
          { curveFormat: "hermite" },
        );
        assert.equal(
          refused.type,
          "refused",
          "invalid coordinates refused",
        );
        assert.equal(refused.success, false);
        assert.equal("value" in refused, false, "refusal publishes no coefficients");
      }
      const failed: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(input, {
        curveFormat: "hermite",
        onSourceLineage: (): void => {
          throw new Error("fixed lineage failed");
        },
      });
      assert.equal(
        failed.type,
        "failed",
        "lineage exception fails collection",
      );
      assert.deepStrictEqual(
        failed.diagnostics,
        [
          "fixed lineage failed",
        ],
        "lineage error retained",
      );
      assert.equal(failed.success, false);
      assert.equal("value" in failed, false, "observer failure publishes no value");
      const controller: AbortController = new AbortController();
      let delivered: number = 0;
      const cancelled: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(input, {
        curveFormat: "hermite",
        cancelled: (): boolean => controller.signal.aborted,
        onSourceLineage: (): void => {
          delivered++;
          controller.abort();
        },
      });
      assert.equal(
        cancelled.type,
        "cancelled",
        "lineage abort cancels collection",
      );
      assert.equal(delivered, 1, "cancellation stops lineage");
      assert.equal(cancelled.success, false);
      assert.equal("value" in cancelled, false, "cancelled collection publishes no value");
      const terminal: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(
        {
          ...input,
          coordinatesMm: [0.5],
          terminalSeeds: [{ coordinateMm: 0.5, loopIndex: 0 }],
        },
        { curveFormat: "hermite" },
      );
      if (
        (!terminal.success || terminal.type !== "complete") &&
        (!terminal.success || terminal.type !== "partial")
      )
        throw new Error("A closed source seed must publish distal observations");
      assert.equal(
        terminal.value.terminals?.[0]?.singleTipQualified === true,
        true,
        "source tetrahedron has one qualified tip",
      );
      assert.equal(
        nclose(
          terminal.value.terminals?.[0]?.maximum?.coordinateMm ?? Number.NaN,
          3,
          1e-12,
        ),
        true,
        "actual maximum is the source apex",
      );
      assert.deepStrictEqual(
        terminal.value.terminals?.[0]?.maximum?.pointsMm,
        [[0, 3, 0]],
        "actual measured tip point",
      );
      assert.equal(
        terminal.value.sections.length === 4 &&
          terminal.value.sections[0]!.coordinateMm === 0.5 &&
          terminal.value.sections.some(
            (section: (typeof terminal.value.sections)[number]): boolean =>
              section.coordinateMm === 3,
          ),
        true,
        "observed terminal and brackets append planes",
      );
      assert.equal(
        terminal.value.sections.some(
          (section: (typeof terminal.value.sections)[number]): boolean =>
            section.coordinateMm > 0.5 &&
            section.coordinateMm < 3 &&
            section.loops.length === 2,
        ),
        true,
        "additional pre-tip cut retains both source components",
      );
      const tube: IAutoMovieRecoverySectionsInput = {
        ...input,
        coordinatesMm: [0.5],
        terminalSeeds: [{ coordinateMm: 0.5, loopIndex: 0 }],
        verticesMm: [
          [0, 0, 0],
          [3, 0, 0],
          [3, 0, 3],
          [0, 0, 3],
          [0, 3, 0],
          [3, 3, 0],
          [3, 3, 3],
          [0, 3, 3],
        ],
        triangles: [
          [0, 4, 1],
          [1, 4, 5],
          [1, 5, 2],
          [2, 5, 6],
          [2, 6, 3],
          [3, 6, 7],
          [3, 7, 0],
          [0, 7, 4],
        ],
      };
      const unqualified: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(tube, {
        curveFormat: "hermite",
      });
      if (
        (!unqualified.success || unqualified.type !== "complete") &&
        (!unqualified.success || unqualified.type !== "partial")
      )
        throw new Error(
          "Open distal source must retain explicit unsupported observations",
        );
      assert.equal(
        unqualified.value.terminals?.[0]?.singleTipQualified === false,
        true,
        "open source does not authorize point cap",
      );
      assert.equal(
        unqualified.value.terminals?.[0]?.maximum?.pointsMm.length === 4,
        true,
        "open source retains all tied extrema",
      );
      assert.equal(
        unqualified.value.terminals?.[0]?.diagnostics.some(
          (diagnostic: string): boolean =>
            diagnostic.includes("boundary or nonmanifold"),
        ) === true,
        true,
        "source boundary omission is explicit",
      );
    });

    test("binds branching slab provenance to exact cuts without changing curves", (): void => {
      const vertices: IAutoMovieRecoverySectionsInput["verticesMm"] = [];
      for (const z of [-1, 0, 1])
        for (const x of [-2, -1, 0, 1, 2])
          vertices.push([
            x,
            z === 0 ? (Math.abs(x) === 1 ? 3 : x === 0 ? 1 : 0) : 0,
            z,
          ]);
      for (let i: number = 0; i < 15; i++)
        vertices.push([vertices[i]![0], -1, vertices[i]![2]]);
      const triangles: IAutoMovieRecoverySectionsInput["triangles"] = [];
      for (let j: number = 0; j < 2; j++)
        for (let i: number = 0; i < 4; i++) {
          const a: number = 5 * j + i,
            b: number = a + 1,
            d: number = a + 5,
            c: number = d + 1;
          triangles.push(
            [a, d, b],
            [b, d, c],
            [a + 15, b + 15, d + 15],
            [b + 15, c + 15, d + 15],
          );
        }
      const boundary: number[] = [0, 1, 2, 3, 4, 9, 14, 13, 12, 11, 10, 5];
      for (let i: number = 0; i < boundary.length; i++) {
        const a: number = boundary[i]!,
          b: number = boundary[(i + 1) % boundary.length]!;
        triangles.push([a, b, b + 15], [a, b + 15, a + 15]);
      }
      const input: IAutoMovieRecoverySectionsInput = {
        name: "generic-branch",
        verticesMm: vertices,
        triangles,
        axis: [0, 1, 0],
        reference: [1, 0, 0],
        coordinatesMm: [0.5, 1.5],
        toleranceMm: 0.001,
        maxSpans: 128,
        exactCoordinateAliases: false,
        sourceOrientationSign: 1,
        cornerDegrees: 45,
      };
      const baseline: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(input, {
        curveFormat: "hermite",
      });
      const slabs: IAutoMovieRecoverySlabObservation[] = [];
      const observed: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(
        { ...input, slabPairs: [{ beforeMm: 0.5, afterMm: 1.5 }] },
        {
          curveFormat: "hermite",
          onSourceSlab: (record: IAutoMovieRecoverySlabObservation): void => {
            slabs.push(record);
          },
        },
      );
      if (
        ((!observed.success || observed.type !== "complete") &&
          (!observed.success || observed.type !== "partial")) ||
        ((!baseline.success || baseline.type !== "complete") &&
          (!baseline.success || baseline.type !== "partial"))
      )
        throw new Error("A closed generic branch must retain fitted curves");
      assert.deepStrictEqual(
        JSON.stringify(observed.value),
        JSON.stringify(baseline.value),
        "source-slab observation leaves coefficients unchanged",
      );
      assert.deepStrictEqual(
        observed.value.sections.map(
          (section: (typeof observed.value.sections)[number]): number =>
            section.loops.length,
        ),
        [1, 2],
        "one lower and two upper branches",
      );
      assert.equal(slabs.length, 1, "one requested slab delivered");
      const slab: IAutoMovieRecoverySlabObservation = slabs[0]!;
      assert.equal(slab.components.length, 1, "one connected branch surface");
      assert.deepStrictEqual(
        slab.components[0]!.topology.euler,
        -1,
        "pair-of-pants Euler characteristic",
      );
      assert.equal(
        slab.components[0]!.cycles.length,
        3,
        "three real boundary cycles",
      );
      assert.equal(
        slab.components[0]!.topology.manifold &&
          slab.components[0]!.topology.orientable === true,
        true,
        "source topology is manifold and orientable",
      );
      assert.equal(slab.ports.length, 3, "three actual source ports");
      assert.equal(
        slab.ports.filter(
          (port: (typeof slab.ports)[number]): boolean => port.side === "before",
        ).length,
        1,
        "one lower source port",
      );
      assert.equal(
        slab.ports.filter(
          (port: (typeof slab.ports)[number]): boolean => port.side === "after",
        ).length,
        2,
        "two upper source ports",
      );
      for (const port of slab.ports) {
        assert.equal(
          port.status,
          "unique-component",
          "exact port has unique source ownership",
        );
        assert.equal(
          port.publication.type,
          "closed",
          "actual port names a fitted closed curve",
        );
        assert.equal(
          port.exactSourceTriangleIds.length > 0 &&
            port.exactSourceTriangleIds.every((face: number): boolean => face >= 0),
          true,
          "the port's exact support names real source faces",
        );
      }
      assert.equal(slab.events.length, 1, "one actual source saddle");
      const saddle: (typeof slab.events)[number] = slab.events[0]!;
      assert.deepStrictEqual(
        [saddle.lowerComponents, saddle.upperComponents],
        [2, 2],
        "saddle link components",
      );
      assert.equal(
        nclose(saddle.pointMm[0], 0, 1e-12) &&
          nclose(saddle.pointMm[1], 1, 1e-12) &&
          nclose(saddle.pointMm[2], 0, 1e-12),
        true,
        "saddle point is the observed central vertex",
      );
      assert.equal(
        saddle.qualified &&
          saddle.beforeMm !== null &&
          saddle.afterMm !== null &&
          saddle.beforeMm < 1 &&
          saddle.afterMm > 1,
        true,
        "real saddle and physical bracket qualify",
      );
      const contacts: IAutoMovieRecoverySectionsInput = {
        ...input,
        name: "endpoint-contact",
        coordinatesMm: [0, 0.5],
        verticesMm: [
          [0, 0, 0],
          [-2, -1, 0],
          [1, 1, 0],
          [0, 1, 1],
          [1, 1, 1],
        ],
        triangles: [
          [0, 1, 2],
          [0, 3, 4],
        ],
        slabPairs: [{ beforeMm: 0, afterMm: 0.5 }],
      };
      const contactLineage: IAutoMovieRecoverySourceLineage[] = [];
      const contactSlabs: IAutoMovieRecoverySlabObservation[] = [];
      const contacted: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(contacts, {
        curveFormat: "hermite",
        onSourceLineage: (record: IAutoMovieRecoverySourceLineage): void => {
          contactLineage.push(record);
        },
        onSourceSlab: (record: IAutoMovieRecoverySlabObservation): void => {
          contactSlabs.push(record);
        },
      });
      if (
        (!contacted.success || contacted.type !== "complete") &&
        (!contacted.success || contacted.type !== "partial")
      )
        throw new Error(
          "A point-contact source must retain its partial observations",
        );
      const chain: IAutoMovieRecoverySourceLineage | undefined =
        contactLineage.find(
          (record: IAutoMovieRecoverySourceLineage): boolean =>
            record.coordinateMm === 0 &&
            record.publication.success &&
            record.publication.type === "open",
        );
      if (!chain)
        throw new Error("The lower cut must publish the actual open chain");
      assert.deepStrictEqual(
        chain.sourceTriangleIds,
        [0, 1],
        "endpoint star retains both incident faces",
      );
      assert.deepStrictEqual(
        chain.exactSourceTriangleIds,
        [0],
        "exact cut provenance excludes merely touching face",
      );
      const port: IAutoMovieRecoverySlabObservation["ports"][number] | undefined =
        contactSlabs[0]!.ports.find(
          (
            candidate: IAutoMovieRecoverySlabObservation["ports"][number],
          ): boolean =>
            candidate.side === "before" &&
            candidate.publication.success &&
            candidate.publication.type === "open",
        );
      assert.equal(
        port?.status,
        "unique-component",
        "exact source port remains unique",
      );
      assert.deepStrictEqual(
        port?.exactSourceTriangleIds,
        [0],
        "slab uses emitted face rather than endpoint star",
      );
      const failed: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(
        { ...input, slabPairs: [{ beforeMm: 0.5, afterMm: 1.5 }] },
        {
          curveFormat: "hermite",
          onSourceSlab: (): void => {
            throw new Error("source slab callback failed");
          },
        },
      );
      assert.equal(
        failed.type,
        "failed",
        "slab observer exception fails operation",
      );
      assert.deepStrictEqual(
        failed.diagnostics,
        ["source slab callback failed"],
        "slab observer failure remains visible",
      );
      assert.equal(failed.success, false);
      assert.equal("value" in failed, false, "observer failure publishes no value");
      const controller: AbortController = new AbortController();
      let delivered: number = 0;
      const cancelled: ReturnType<
        typeof AutoMovieRecoveryObservation.observeSections<"hermite">
      > = AutoMovieRecoveryObservation.observeSections(
        {
          ...input,
          coordinatesMm: [0.5, 1.5, 2],
          slabPairs: [
            { beforeMm: 0.5, afterMm: 1.5 },
            { beforeMm: 1.5, afterMm: 2 },
          ],
        },
        {
          curveFormat: "hermite",
          cancelled: (): boolean => controller.signal.aborted,
          onSourceSlab: (): void => {
            delivered++;
            controller.abort();
          },
        },
      );
      assert.equal(
        cancelled.type,
        "cancelled",
        "slab callback cancellation accepted",
      );
      assert.equal(delivered, 1, "cancellation stops slab delivery");
      for (const slabPairs of [
        [{ beforeMm: 1.5, afterMm: 0.5 }],
        [{ beforeMm: 0.5, afterMm: 1 }],
      ]) {
        const refused: ReturnType<
          typeof AutoMovieRecoveryObservation.observeSections<"hermite">
        > = AutoMovieRecoveryObservation.observeSections(
          { ...input, slabPairs },
          { curveFormat: "hermite" },
        );
        assert.equal(
          refused.type,
          "refused",
          "invalid slab selection refused",
        );
      }
    });
  });

  describe("camera observations", (): void => {
    test("reports transitive conflicts in reciprocal image tracks", (): void => {
      const fixture: ReturnType<typeof createRecoveryConflictingSceneFixture> =
        createRecoveryConflictingSceneFixture();
      const linked: IAutoMovieRecoveryTrackLinkage =
        AutoMovieRecoveryObservation.linkCameraTracks(
          fixture.features,
          fixture.pairs,
          fixture.input.budget,
        );
      assert.deepStrictEqual(
        [linked.conflictingComponents, linked.tracks.length],
        [1, 70],
        "one conflicting component of two merged tracks",
      );
    });

    test("distinguishes completed triad observation from admission and seed refusal", (): void => {
      function createInput(): IAutoMovieRecoveryCameraMapInput {
        return createRecoveryMapInput(1, 1);
      }
      const input: IAutoMovieRecoveryCameraMapInput = createInput();
      const result: ReturnType<
        typeof AutoMovieRecoveryObservation.estimateCameraMap
      > = AutoMovieRecoveryObservation.estimateCameraMap(input, {
        onProgress: (): void => {
          input.objectId = "changed";
          input.policy.maximumReprojectionErrorPx = 99;
          input.views[2]!.camera.focalPx[0] = 123;
        },
      });
      assert.equal(
        result.success &&
          result.type === "partial" &&
          result.value.status === "refused" &&
          result.value.poses.length === 3 &&
          result.value.poses.every(
            (pose: (typeof result.value.poses)[number]): boolean => pose === null,
          ) &&
          result.value.landmarks.length === 0 &&
          result.value.featureCounts.every(
            (count: number): boolean => count === 0,
          ) &&
          result.value.sources.length === 3 &&
          result.value.sources[2]!.camera.focalPx[0] === 760 &&
          result.value.objectId === "independent-analytic-triad" &&
          result.value.policy.maximumReprojectionErrorPx === 2,
        true,
        "completed empty triad retains measured seed refusal and detached metadata",
      );
      const before: AbortController = new AbortController();
      before.abort();
      const during: AbortController = new AbortController();
      const cancelledBefore: ReturnType<
        typeof AutoMovieRecoveryObservation.estimateCameraMap
      > = AutoMovieRecoveryObservation.estimateCameraMap(createInput(), {
        cancelled: (): boolean => before.signal.aborted,
      });
      const cancelledDuring: ReturnType<
        typeof AutoMovieRecoveryObservation.estimateCameraMap
      > = AutoMovieRecoveryObservation.estimateCameraMap(createInput(), {
        cancelled: (): boolean => during.signal.aborted,
        onProgress: (): void => during.abort(),
      });
      const failed: ReturnType<
        typeof AutoMovieRecoveryObservation.estimateCameraMap
      > = AutoMovieRecoveryObservation.estimateCameraMap(createInput(), {
        onProgress: (): void => {
          throw new Error("owned observer failure");
        },
      });
      assert.equal(
        !cancelledBefore.success &&
          cancelledBefore.type === "cancelled" &&
          !cancelledDuring.success &&
          cancelledDuring.type === "cancelled" &&
          !failed.success &&
          failed.type === "failed",
        true,
        "cancellation and callback failure transfer no value",
      );
      const malformed: [
        label: string,
        mutate: (value: IAutoMovieRecoveryCameraMapInput) => void,
      ][] = [
        ["blank scene identity", (value) => (value.objectId = " ")],
        ["missing third view", (value) => value.views.pop()],
        [
          "fourth view",
          (value) => value.views.push({ ...value.views[2]!, id: "fourth" }),
        ],
        [
          "duplicate view identity",
          (value) => (value.views[2]!.id = value.views[1]!.id),
        ],
        ["empty provenance", (value) => (value.views[2]!.pixelProvenance = "")],
        ["sub-pixel width", (value) => (value.views[2]!.width = 0.5)],
        ["truncated RGB", (value) => (value.views[2]!.rgb8 = new Uint8Array(2))],
        [
          "invalid focal length",
          (value) => (value.views[2]!.camera.focalPx[1] = 0),
        ],
        [
          "negative uncertainty",
          (value) => (value.views[2]!.camera.uncertaintyPx = -1),
        ],
        ["over aggregate pixels", (value) => (value.budget.maxPixels = 2)],
        ["over seed pixels", (value) => (value.seedBudget.maxPixels = 1)],
        ["zero work", (value) => (value.budget.maxRefinementIterations = 0)],
        [
          "reversed map trial limits",
          (value) =>
            (value.budget.minimumResectionTrials =
              value.budget.maxResectionTrials + 1),
        ],
        [
          "reversed seed trial limits",
          (value) =>
            (value.seedBudget.minimumRansacTrials =
              value.seedBudget.maxRansacTrials + 1),
        ],
        [
          "more retained features than candidates",
          (value) =>
            (value.seedBudget.maxFeatures = value.seedBudget.maxCandidates + 1),
        ],
        [
          "zero inlier fraction",
          (value) => (value.policy.minimumResectionInlierFraction = 0),
        ],
        ["low inlier count", (value) => (value.policy.minimumResectionInliers = 5)],
        [
          "right-angle parallax minimum",
          (value) => (value.policy.minimumPointParallaxDegrees = 90),
        ],
        [
          "unit stopping confidence",
          (value) => (value.policy.samplingConfidence = 1),
        ],
        ["negative seed", (value) => (value.policy.samplingSeed = -1)],
        [
          "seed above 32 bits",
          (value) => (value.seedPolicy.samplingSeed = 2 ** 32),
        ],
        [
          "closed rank endpoint",
          (value) => (value.policy.minimumDesignSingularRatio = 1),
        ],
        ["negative DLT ratio", (value) => (value.policy.maximumDltNullRatio = -1)],
        [
          "invalid seed descriptor ratio",
          (value) => (value.seedPolicy.descriptorDistanceRatio = 1),
        ],
      ];
      for (const [label, mutate] of malformed) {
        const value: IAutoMovieRecoveryCameraMapInput = createInput();
        mutate(value);
        let called: boolean = false;
        const refused: ReturnType<
          typeof AutoMovieRecoveryObservation.estimateCameraMap
        > = AutoMovieRecoveryObservation.estimateCameraMap(value, {
          onProgress: (): void => {
            called = true;
          },
        });
        assert.equal(
          !refused.success &&
            refused.type === "refused" &&
            !("value" in refused) &&
            !called,
          true,
          `${label} refuses before observation`,
        );
      }
      for (const seed of [0, 0xffffffff]) {
        const value: IAutoMovieRecoveryCameraMapInput = createInput();
        Object.assign(value.budget, {
          maxPixels: 3,
          maxDescriptorPairs: 1,
          maxTracks: 1,
          maxObservations: 1,
          maxResectionTrials: 1,
          minimumResectionTrials: 1,
          maxLocalRefinements: 1,
          maxRefinementIterations: 1,
          maxLinearEntries: 1,
          maxSingularSweeps: 1,
        });
        Object.assign(value.policy, {
          minimumResectionInliers: 6,
          minimumResectionInlierFraction: 1,
          maximumDltNullRatio: 0,
          samplingSeed: seed,
        });
        value.seedBudget.maxPixels = 2;
        value.seedPolicy.samplingSeed = seed;
        const boundary = AutoMovieRecoveryObservation.estimateCameraMap(value);
        assert.equal(
          boundary.success &&
            boundary.type === "partial" &&
            boundary.value.status === "refused" &&
            boundary.value.refusalReasons[0] === "seed-refused" &&
            boundary.value.sources.length === 3 &&
            boundary.value.featureCounts.length === 3 &&
            boundary.value.featureCounts.every(
              (count: number): boolean => count === 0,
            ),
          true,
          `small admitted budgets and unsigned seed ${seed} preserve sparse evidence`,
        );
      }
      const set: IAutoMovieRecoveryCameraMapInput = createInput();
      function viewAt(
        index: number,
        size: number,
      ): IAutoMovieRecoveryCameraMapInput["views"][number] {
        const rgb8 = new Uint8Array(3 * size * size);
        for (let y = 0; y < size; y++)
          for (let x = 0; x < size; x++) {
            const level =
              20 +
              (((Math.imul(Math.floor(x / 8), 73856093) ^
                Math.imul(Math.floor(y / 8), 19349663)) >>>
                0) %
                200);
            const pixel = 3 * (y * size + x);
            rgb8.fill(level, pixel, pixel + 3);
          }
        return { ...set.views[index]!, width: size, height: size, rgb8 };
      }
      const oneFirst = viewAt(0, 55);
      const oneSecond = viewAt(1, 55);
      const twoFirst = viewAt(0, 56);
      const twoSecond = viewAt(1, 56);
      const blank = set.views[0]!;
      const seedBudget = { ...set.seedBudget, maxFeatures: 2 };
      for (const [first, second, counts, expected] of [
        [oneFirst, oneSecond, [1, 1], 0],
        [oneFirst, twoSecond, [1, 2], 2],
        [twoFirst, oneSecond, [2, 1], 2],
        [twoFirst, twoSecond, [2, 2], 8],
        [blank, twoSecond, [0, 2], 0],
      ] as const) {
        const result = AutoMovieRecoveryObservation.observeCameraSet(
          [first, second],
          set.seedPolicy,
          seedBudget,
          Math.max(1, expected),
          () => {},
        );
        assert.deepStrictEqual(
          [
            result.features.map((feature) => feature.points.length),
            result.descriptorComparisons,
            result.pairs.map((pair) => [pair.first, pair.second]),
          ],
          [[...counts], expected, [[0, 1]]],
          `exact comparison work for ${counts.join("/")} features`,
        );
        if (expected > 0)
          assert.throws(
            () =>
              AutoMovieRecoveryObservation.observeCameraSet(
                [first, second],
                set.seedPolicy,
                seedBudget,
                expected - 1,
                () => {},
              ),
            `one fewer comparison than required for ${counts.join("/")}`,
          );
      }
    });

    test("completes singleton extraction without claiming scene qualification", (): void => {
      function createInput(): IAutoMovieRecoveryCameraSceneInput {
        return createRecoverySceneInput(1, 1);
      }
      const input: IAutoMovieRecoveryCameraSceneInput = createInput();
      const result: ReturnType<
        typeof AutoMovieRecoveryObservation.estimateCameraScene
      > = AutoMovieRecoveryObservation.estimateCameraScene(input, {
        onProgress: (): void => {
          input.objectId = "mutated";
          input.policy.maximumReprojectionErrorPx = 99;
          input.views[4]!.camera.focalPx[0] = 1;
        },
      });
      assert.equal(
        result.success &&
          result.type === "partial" &&
          result.value.status === "refused" &&
          result.value.sources.length === 5 &&
          result.value.poses.every(
            (pose: (typeof result.value.poses)[number]): boolean => pose === null,
          ) &&
          result.value.registration.length === 5 &&
          result.value.registration.every(
            (row: (typeof result.value.registration)[number]): boolean =>
              row.status === "not-attempted",
          ) &&
          result.value.featureCounts.every(
            (count: number): boolean => count === 0,
          ) &&
          result.value.work.jointFits === 0 &&
          result.value.refusedSeedJoint === undefined &&
          result.value.objectId === "analytic-visibility-chain" &&
          result.value.policy.maximumReprojectionErrorPx === 2 &&
          result.value.sources[4]!.camera.focalPx[0] === 820,
        true,
        "empty extraction is completed evidence with detached metadata",
      );
      const before: AbortController = new AbortController();
      before.abort();
      const during: AbortController = new AbortController();
      const cancelled: ReturnType<
        typeof AutoMovieRecoveryObservation.estimateCameraScene
      >[] = [
        AutoMovieRecoveryObservation.estimateCameraScene(createInput(), {
          cancelled: (): boolean => before.signal.aborted,
        }),
        AutoMovieRecoveryObservation.estimateCameraScene(createInput(), {
          cancelled: (): boolean => during.signal.aborted,
          onProgress: (): void => during.abort(),
        }),
      ];
      assert.equal(
        cancelled.every(
          (outcome: (typeof cancelled)[number]): boolean =>
            !outcome.success && outcome.type === "cancelled",
        ),
        true,
        "cancellation publishes no partial value",
      );
      const failed: ReturnType<
        typeof AutoMovieRecoveryObservation.estimateCameraScene
      > = AutoMovieRecoveryObservation.estimateCameraScene(createInput(), {
        onProgress: (): void => {
          throw new Error(
            "camera-map: observer is not a numerical candidate refusal",
          );
        },
      });
      assert.equal(
        !failed.success && failed.type === "failed",
        true,
        "observer failure cannot be swallowed as geometry",
      );
      const malformed: [
        label: string,
        mutate: (value: IAutoMovieRecoveryCameraSceneInput) => void,
      ][] = [
        ["two views", (value) => (value.views = value.views.slice(0, 2))],
        ["extra view beyond cap", (value) => (value.budget.maxViews = 4)],
        ["aggregate pixel exhaustion", (value) => (value.budget.maxPixels = 4)],
        ["seed pixel exhaustion", (value) => (value.seedBudget.maxPixels = 1)],
        [
          "duplicate fourth view ID",
          (value) => (value.views[3]!.id = value.views[1]!.id),
        ],
        [
          "fourth view missing bytes",
          (value) => (value.views[3]!.rgb8 = new Uint8Array(2)),
        ],
        [
          "fourth view invalid chart",
          (value) => (value.views[3]!.camera.focalPx[0] = 0),
        ],
        ["zero view cap", (value) => (value.budget.maxViews = 0)],
        ["zero linear work", (value) => (value.budget.maxLinearWork = 0)],
        [
          "invalid inherited policy",
          (value) => (value.policy.maximumDltNullRatio = 1),
        ],
      ];
      for (const [label, mutate] of malformed) {
        const variant: IAutoMovieRecoveryCameraSceneInput = createInput();
        mutate(variant);
        let observed: boolean = false;
        const outcome: ReturnType<
          typeof AutoMovieRecoveryObservation.estimateCameraScene
        > = AutoMovieRecoveryObservation.estimateCameraScene(variant, {
          onProgress: (): void => {
            observed = true;
          },
        });
        assert.equal(
          !outcome.success &&
            outcome.type === "refused" &&
            !("value" in outcome) &&
            !observed,
          true,
          `${label} refuses before scene observation`,
        );
      }
      const tiny: IAutoMovieRecoveryCameraSceneInput = createInput();
      tiny.views = tiny.views.slice(0, 3);
      Object.assign(tiny.budget, {
        maxViews: 3,
        maxPixels: 3,
        maxDescriptorPairs: 1,
        maxTracks: 1,
        maxObservations: 1,
        maxResectionTrials: 1,
        minimumResectionTrials: 1,
        maxLocalRefinements: 1,
        maxRefinementIterations: 1,
        maxLinearEntries: 1,
        maxSingularSweeps: 1,
        maxCameraAttempts: 1,
        maxTotalResectionTrials: 1,
        maxTriangulations: 1,
        maxJointFits: 1,
        maxLinearWork: 1,
        maxResidentLinearEntries: 1,
      });
      tiny.seedBudget.maxPixels = 2;
      const sparse = AutoMovieRecoveryObservation.estimateCameraScene(tiny);
      assert.equal(
        sparse.success &&
          sparse.type === "partial" &&
          sparse.value.stopReason === "seed-refused" &&
          sparse.value.poses.length === 3 &&
          sparse.value.sources.map((source) => source.id).join(",") ===
            tiny.views.map((view) => view.id).join(",") &&
          sparse.value.registration.length === 3 &&
          sparse.value.unregisteredViews.join(",") === "0,1,2" &&
          sparse.value.work.cameraAttempts === 0,
        true,
        "three images and positive low scene limits retain seed refusal",
      );
    });
  });

  describe("chart operations", (): void => {
    test("bounds signed affine rows and refuses out-of-domain controls", (): void => {
      const bound: typeof AutoMovieRecoveryObservation.computeReachableChartBox =
        AutoMovieRecoveryObservation.computeReachableChartBox;
      const base: IAutoMovieAffineBoxBound.IInput = {
        constantMm: [0, 0, 0],
        terms: [{ id: 0, weight: 1 }],
        lowerMm: [-1, -1, -1],
        upperMm: [1, 1, 1],
        targetMm: [0, 0, 0],
        toleranceMm: 1,
        maxTerms: 4,
      };
      const signed: IAutoMovieAffineBoxBound.IInput = {
        ...base,
        terms: [
          { id: 0, weight: 1 },
          { id: 0, weight: -1 },
          { id: 1, weight: -1 },
        ],
        targetMm: [2, 0, 0],
        maxTerms: 3,
      };
      const equal: IAutoMovieAffineBoxBound.IResult = bound(signed);
      const outside: IAutoMovieAffineBoxBound.IResult = bound({
        ...signed,
        targetMm: [2.5, 0, 0],
      });
      assert.equal(
        equal.terms === 2 &&
          nclose(equal.weightSum, -1, 0) &&
          nclose(equal.absoluteWeightSum, 1, 0) &&
          equal.lowerMm.every((value) => nclose(value, -1, 0)) &&
          equal.upperMm.every((value) => nclose(value, 1, 0)) &&
          nclose(equal.minimumDistanceMm, 1, 0) &&
          !equal.infeasibleAtTolerance &&
          nclose(outside.minimumDistanceMm, 1.5, 0) &&
          outside.infeasibleAtTolerance,
        true,
        "a canceled control remains counted and equality passes",
      );

      const cases: readonly [
        string,
        Partial<IAutoMovieAffineBoxBound.IInput>,
        string,
      ][] = [
        ["reversed interval", { lowerMm: [2, -1, -1] }, "An ordered box"],
        ["raw term count", { terms: signed.terms, maxTerms: 2 }, "An ordered box"],
        ["zero tolerance", { toleranceMm: 0 }, "An ordered box"],
        [
          "negative id",
          { terms: [{ id: -1, weight: 1 }] },
          "Nonnegative control IDs",
        ],
      ];
      const missed = cases.flatMap(([label, input, message]) => {
        try {
          const result: IAutoMovieAffineBoxBound.IResult = bound({
            ...base,
            ...input,
          });
          return [
            `${label}: accepted ${result.minimumDistanceMm}/${result.absoluteWeightSum}`,
          ];
        } catch (cause) {
          return cause instanceof Error && cause.message.includes(message)
            ? []
            : [`${label}: ${String(cause)}`];
        }
      });
      assert.deepStrictEqual(
        missed,
        [],
        "refuse invalid affine rows from the owning check",
      );
    });

    test("distinguishes network refusal, local fit refusal and fitted charts", (): void => {
      const square: IAutoMovieRecoveryChartBatch.IInput["charts"][number] = {
        name: "planar-disk",
        verticesMm: [
          [0, 0, 0],
          [4, 0, 0],
          [4, 4, 0],
          [0, 4, 0],
        ],
        triangles: [
          [0, 1, 2],
          [0, 2, 3],
        ],
        physicalKeys: ["a", "b", "c", "d"],
        sides: [
          [0, 1],
          [1, 2],
          [3, 2],
          [0, 3],
        ],
        insertions: [],
      };
      const policy: IAutoMovieRecoveryChartBatch.IInput["fit"] = {
        toleranceMm: 0.01,
        maxSpans: 16,
        cornerDegrees: 45,
        maxPatches: 64,
        maxIterations: 1000,
      };
      function run(
        charts: IAutoMovieRecoveryChartBatch.IInput["charts"],
        fit: IAutoMovieRecoveryChartBatch.IInput["fit"] = policy,
      ): IAutoMovieRecoveryChartBatch.IResult[] {
        return [
          ...AutoMovieRecoveryObservation.assembleChartBatch({
            charts,
            fit,
            owner: AutoMovieRecoveryObservation.createChartBoundary(policy),
          }),
        ];
      }
      const [valid] = run([square]);
      const [fitRefused] = run([square], { ...policy, maxPatches: 0 });
      const [networkRefused, independent] = run([
        { ...square, name: "missing-keys", physicalKeys: ["a", "b"] },
        square,
      ]);
      assert.deepStrictEqual(
        [valid, fitRefused, networkRefused, independent].map(
          (
            result: IAutoMovieRecoveryChartBatch.IResult | undefined,
          ): string | undefined =>
            result === undefined
              ? undefined
              : result.success
                ? "fitted"
                : result.type,
        ),
        ["fitted", "chart-fit-refused", "boundary-network-refused", "fitted"],
        "geometric and admission witnesses reach distinct states",
      );
      assert.equal(
        valid?.success === true &&
          valid.reason === null &&
          valid.sharedBoundaryQualified &&
          valid.fit.patches.length > 0 &&
          nclose(valid.fit.areaObservation.sourceAreaMm2 ?? NaN, 16),
        true,
        "a fitted planar chart reports measured area and successful network work",
      );
      assert.equal(
        fitRefused?.success === false &&
          fitRefused.type === "chart-fit-refused" &&
          fitRefused.chart.name === square.name &&
          fitRefused.fit === null &&
          fitRefused.sharedBoundaryQualified &&
          fitRefused.reason.startsWith("chart-map-or-fit: "),
        true,
        "local fit refusal keeps the network's chart and its independent qualification",
      );
      assert.equal(
        networkRefused?.success === false &&
          networkRefused.type === "boundary-network-refused" &&
          networkRefused.chart === null &&
          networkRefused.fit === null &&
          !networkRefused.sharedBoundaryQualified &&
          networkRefused.reason.startsWith("boundary-network: ") &&
          independent?.success === true &&
          !independent.sharedBoundaryQualified &&
          independent.fit.patches.length > 0,
        true,
        "network refusal and an independently fitted sibling preserve their evidence",
      );
    });

    test("validates original face addresses across chart boundary modes", (): void => {
      function fail(reason: string): never {
        throw new Error(reason);
      }
      function edge(a: number, b: number): string {
        return a < b ? `${a}:${b}` : `${b}:${a}`;
      }
      const feature = AutoMovieRecoveryObservation.inspectFeatureChartTopology(
        fail,
        edge,
      );
      const inputs: AutoMovieVector3Tuple[] = [
        [0, 0, 0],
        [4, 0, 0],
        [0, 3, 0],
      ];
      const triangle: [number, number, number][] = [[0, 1, 2]];
      const validMulti = AutoMovieRecoveryShape.analyzeMultiBoundarySurface(
        inputs,
        triangle,
        fail,
        edge,
      );
      const validFeature = feature(inputs, triangle);
      assert.deepStrictEqual(
        validMulti.cycles,
        [[0, 1, 2]],
        "multi-boundary cycle",
      );
      assert.deepStrictEqual(validFeature.cycles, [[0, 1, 2]], "feature cycle");
      assert.equal(
        nclose(validMulti.areaMm2, 6) &&
          nclose(validFeature.areas[0]!, 6) &&
          nclose(validFeature.normals[0]![2], 1),
        true,
        "six square millimetres with positive z winding",
      );
      const disk: IAutoMovieRecoveryDiskChart.IInput = {
        verticesMm: [
          [0, 0, 0],
          [4, 0, 0],
          [4, 4, 0],
          [0, 4, 0],
        ],
        triangles: [
          [0, 1, 2],
          [0, 2, 3],
        ],
        vertexKeys: ["a", "b", "c", "d"],
        boundaryCycle: [0, 1, 2, 3],
        cornerDegrees: 45,
      };
      const validDisk: IAutoMovieRecoveryDiskChart.IResult =
        AutoMovieRecoveryObservation.prepareDiskChart(disk);
      assert.deepStrictEqual(
        validDisk.sides,
        [
          [0, 1],
          [1, 2],
          [3, 2],
          [0, 3],
        ],
        "supplied disk retains its four sides",
      );
      assert.equal(
        nclose(validDisk.cornerRule.perimeterMm, 16),
        true,
        "sixteen-millimetre disk perimeter",
      );

      const outside: [number, number, number][] = [[0, 1, 3]];
      const repeated: [number, number, number][] = [[0, 1, 1]];
      const malformed: [string, () => unknown, string][] = [
        [
          "multi outside index",
          (): unknown =>
            AutoMovieRecoveryShape.analyzeMultiBoundarySurface(
              inputs,
              outside,
              fail,
              edge,
            ),
          "triangle addresses are invalid",
        ],
        [
          "feature outside index",
          (): unknown => feature(inputs, outside),
          "triangle addresses are invalid",
        ],
        [
          "multi repeated index",
          (): unknown =>
            AutoMovieRecoveryShape.analyzeMultiBoundarySurface(
              inputs,
              repeated,
              fail,
              edge,
            ),
          "triangle addresses are invalid",
        ],
        [
          "feature repeated index",
          (): unknown => feature(inputs, repeated),
          "triangle addresses are invalid",
        ],
      ];
      assert.deepStrictEqual(
        malformed
          .filter(([, call, reason]) => !throwsError(call, reason))
          .map(([name]) => name),
        [],
        "both chart routes refuse each invalid face address at admission",
      );
      assert.equal(
        throwsError(
          (): unknown =>
            AutoMovieRecoveryObservation.prepareDiskChart({
              ...disk,
              verticesMm: [
                [0, 0, 0],
                [4, 0, 0],
                [8, 0, 0],
                [0, 4, 0],
              ],
            }),
          "Unsupported disk chart: a private triangle is degenerate",
        ) &&
          throwsError(
            (): unknown =>
              AutoMovieRecoveryObservation.prepareDiskChart({
                ...disk,
                triangles: [
                  [0, 1, 4],
                  [0, 2, 3],
                ],
              }),
            "Unsupported disk chart: private triangle addresses are invalid",
          ),
        true,
        "disk keeps its own geometry and address diagnostics",
      );
    });

    test("keeps numerical chart results and stream prefixes under their owning limits", (): void => {
      // The identity Gram minimum is x = 1 with objective -0.5. Other expected
      // chart coefficients follow the supplied anchors and signed control
      // relations.

      type Box = IAutoMovieRecoveryChartBoxSolve.IInput;
      const box: Box = {
        hessian: [[[0, 1]]],
        rhs: [1, 0, 0],
        lower: [0, -1, -1],
        upper: [2, 1, 1],
        gradientTolerance: 0,
        maxIterations: 4,
      };
      const solve = AutoMovieRecoveryObservation.solveChartBox;
      const converged = solve(box);
      const minimizer = [...converged.values];
      const expectedMinimizer: readonly number[] = [1, 0, 0];
      assert.equal(
        minimizer.length === expectedMinimizer.length &&
          minimizer.every((value, at) =>
            nclose(value, expectedMinimizer[at]!, 0),
          ),
        true,
        "identity Gram minimizer",
      );
      assert.equal(converged.iterations, 1, "identity Gram iteration count");
      assert.equal(
        nclose(converged.objective, -0.5, 0),
        true,
        "identity Gram objective",
      );
      assert.equal(
        nclose(converged.projectedGradient, 0, 0),
        true,
        "identity Gram projected gradient",
      );
      const coupled: Box = {
        ...box,
        hessian: [
          [
            [0, 2],
            [1, 1],
          ],
          [
            [0, 1],
            [1, 2],
          ],
        ],
        rhs: [1, 0, 0, 0, 0, 0],
        maxIterations: 1,
      };
      const limitedBox = solve(coupled);
      assert.equal(
        limitedBox.iterations === 1 &&
          nclose(limitedBox.values[0]!, 1 / 3) &&
          nclose(limitedBox.projectedGradient, 1 / 3) &&
          nclose(limitedBox.objective, -2 / 9),
        true,
        "one coupled proposal leaves a positive projected gradient",
      );
      const extreme = Number.MAX_VALUE;
      const unseen = solve({
        ...box,
        hessian: [[]],
        rhs: [0, 0, 0],
        lower: [-extreme, -1, -1],
        upper: [extreme, 1, 1],
        initialValues: [-extreme, 0, 0],
      });
      assert.deepStrictEqual(
        [...unseen.values, unseen.iterations, unseen.projectedGradient],
        [-extreme, 0, 0, 0, 0],
        "unseen finite warm start stays unchanged",
      );
      assert.deepStrictEqual(
        [...solve({ ...box, hessian: [], rhs: [] }).values],
        [],
        "empty box has no coordinates",
      );
      const boxRefusals: [string, Partial<Box>, string][] = [
        ["zero cap", { maxIterations: 0 }, "budgets"],
        ["negative gradient tolerance", { gradientTolerance: -1 }, "budgets"],
        ["reversed endpoints", { lower: [3, -1, -1] }, "endpoints"],
        ["short RHS", { rhs: [1, 0] }, "budgets"],
        [
          "infeasible warm start",
          { initialValues: [3, 0, 0] },
          "feasible original",
        ],
        ["outside Gram column", { hessian: [[[1, 1]]] }, "Sparse Gram"],
      ];
      for (const [name, edit, reason] of boxRefusals)
        assert.equal(
          throwsError(() => solve({ ...box, ...edit }), reason),
          true,
          name,
        );

      const square: IAutoMovieRecoveryChartMap.IInput = {
        vertices: 6,
        triangles: [
          [0, 1, 4],
          [0, 4, 3],
          [3, 4, 5],
          [3, 5, 2],
          [4, 1, 5],
          [1, 2, 5],
        ],
        fixed: [
          { vertex: 0, u: 0, v: 0 },
          { vertex: 1, u: 1, v: 0 },
          { vertex: 2, u: 1, v: 1 },
          { vertex: 3, u: 0, v: 1 },
        ],
        tolerance: 1e-12,
        maxIterations: 10,
      };
      const parameterize = AutoMovieRecoveryChartMap.parameterize;
      const harmonic = parameterize(square);
      assert.equal(
        harmonic.qualified &&
          harmonic.residual <= square.tolerance &&
          harmonic.parameters[4]!.every((value) => nclose(value, 2 / 5)) &&
          harmonic.parameters[5]!.every((value) => nclose(value, 3 / 5)),
        true,
        "free UVs solve the coupled original Laplacian",
      );
      assert.deepStrictEqual(
        harmonic.parameters.slice(0, 4),
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
        "source-order anchor coordinates",
      );
      const limitedMap = parameterize({ ...square, maxIterations: 1 });
      assert.deepStrictEqual(
        limitedMap.iterations,
        [1, 1],
        "map budget counts by axis",
      );
      assert.equal(
        !limitedMap.qualified &&
          nclose(limitedMap.residual, 3 / 8) &&
          limitedMap.failedTriangles.length === 0,
        true,
        "one map step retains valid coordinates with unresolved equations",
      );
      const reversed = parameterize({
        ...square,
        triangles: square.triangles.map(([a, b, c]): [number, number, number] => [
          a,
          c,
          b,
        ]),
      });
      assert.deepStrictEqual(
        reversed.failedTriangles,
        [0, 1, 2, 3, 4, 5],
        "reversed map keeps original failed triangle addresses",
      );
      assert.equal(
        reversed.qualified,
        false,
        "reversed map remains an unqualified result",
      );
      const mapRefusals: [
        string,
        Partial<IAutoMovieRecoveryChartMap.IInput>,
        string,
      ][] = [
        ["two vertices", { vertices: 2 }, "parameterization budgets"],
        ["zero map cap", { maxIterations: 0 }, "parameterization budgets"],
        ["zero map tolerance", { tolerance: 0 }, "parameterization budgets"],
        [
          "outside triangle address",
          { triangles: [[0, 1, 6]] },
          "triangle addresses are invalid",
        ],
        [
          "repeated triangle address",
          { triangles: [[0, 1, 1]] },
          "three distinct addresses",
        ],
        [
          "outside anchor address",
          { fixed: [{ vertex: 6, u: 0, v: 0 }] },
          "unit-square fixed chart coordinates",
        ],
        [
          "anchor outside the unit square",
          { fixed: [{ vertex: 0, u: 2, v: 0 }] },
          "unit-square fixed chart coordinates",
        ],
        ["missing connected anchor", { fixed: [] }, "fixed boundary or guide"],
      ];
      for (const [name, edit, reason] of mapRefusals)
        assert.equal(
          throwsError(() => parameterize({ ...square, ...edit }), reason),
          true,
          name,
        );

      type Fit = IAutoMovieRecoveryChartFit.IInput;
      const observation: Fit["observations"][number] = {
        patch: 0,
        u: 0.25,
        v: 0.75,
        pointMm: [1, 2, 3],
        weight: 1,
      };
      const patch: Fit["patches"][number] = {
        id: "patch.0",
        controlIds: new Array<number>(16).fill(0),
        parameterBounds: [0.2, 0.6, 0.3, 0.9],
      };
      const sample: Fit = {
        controls: [[1, 2, 3]],
        patches: [patch],
        observations: [observation],
        enclosureMm: { lower: [0, 0, 0], upper: [3, 4, 5] },
        toleranceMm: 0.01,
        gradientTolerance: 1e-9,
        maxIterations: 6,
      };
      const fit = AutoMovieRecoveryChartFit.fit;
      const exact = fit(sample);
      const free = fit({ ...sample, controls: [null] });
      assert.equal(
        exact.qualified &&
          free.qualified &&
          nclose(exact.rmsMm, 0) &&
          nclose(free.rmsMm, 0),
        true,
        "constant fixed and free charts both fit exactly",
      );
      const controls = free.controls;
      const expectedControls: readonly (readonly number[])[] = [[1, 2, 3]];
      assert.equal(
        controls.length === expectedControls.length &&
          controls.every((row, at) =>
            row.length === expectedControls[at]!.length &&
            row.every((value, column) =>
              nclose(value, expectedControls[at]![column]!, 0),
            ),
          ),
        true,
        "joint fit returns the constant physical control",
      );
      const unseenFit = fit({ ...sample, controls: [null, null] });
      assert.equal(
        !unseenFit.qualified &&
          unseenFit.unsupportedControls === 1 &&
          Number.isFinite(unseenFit.rmsMm),
        true,
        "insufficient observed rank remains an unqualified fit",
      );
      const checked = fit({
        ...sample,
        validation: [{ ...observation, pointMm: [4, 2, 3] }],
      });
      assert.equal(
        !checked.qualified &&
          nclose(checked.maximumMm, 3) &&
          nclose(checked.rmsMm, 0),
        true,
        "outside-enclosure check contributes to maximum but stays outside objective",
      );
      assert.deepStrictEqual(
        checked.maximumWitness?.leafBounds,
        patch.parameterBounds,
        "witness preserves [uMin, uMax, vMin, vMax]",
      );
      assert.equal(
        !!checked.maximumWitness?.globalUV &&
          nclose(checked.maximumWitness.globalUV[0], 0.3) &&
          nclose(checked.maximumWitness.globalUV[1], 0.75),
        true,
        "witness converts each local axis against its corresponding bounds",
      );

      const fitRefusals: [string, Partial<Fit>, string][] = [
        ["zero fit tolerance", { toleranceMm: 0 }, "positive fit budgets"],
        [
          "zero fit gradient tolerance",
          { gradientTolerance: 0 },
          "positive fit budgets",
        ],
        ["zero fit cap", { maxIterations: 0 }, "positive fit budgets"],
        [
          "reversed fit enclosure",
          { enclosureMm: { ...sample.enclosureMm, lower: [9, 0, 0] } },
          "ordered constrained chart",
        ],
        [
          "fixed control outside the enclosure",
          { controls: [[-1, 2, 3]] },
          "Fixed curve controls",
        ],
        [
          "zero fit weight",
          { observations: [{ ...observation, weight: 0 }] },
          "Chart-local point",
        ],
        [
          "outside fit observation patch",
          { observations: [{ ...observation, patch: 1 }] },
          "Chart-local point",
        ],
        [
          "outside fit U",
          { observations: [{ ...observation, u: 2 }] },
          "Chart-local point",
        ],
        [
          "outside validation V",
          { validation: [{ ...observation, v: 2 }] },
          "validation correspondences",
        ],
        [
          "outside patch control ID",
          {
            patches: [
              { ...patch, controlIds: [...patch.controlIds.slice(0, 15), 9] },
            ],
          },
          "sixteen valid control identities",
        ],
        [
          "reversed patch bounds",
          { patches: [{ ...patch, parameterBounds: [0.6, 0.2, 0.3, 0.9] }] },
          "ordered normalized U and V",
        ],
        [
          "zero row work cap",
          { relationBudget: { maxTerms: 1, maxDepth: 0, maxRowTerms: 0 } },
          "observation-stencil budget",
        ],
      ];
      for (const [name, edit, reason] of fitRefusals)
        assert.equal(
          throwsError(() => fit({ ...sample, ...edit }), reason),
          true,
          name,
        );

      type Row = IAutoMovieRecoveryChartFitRows.ISample;
      const corner: Row = { u: 0, v: 0, pointMm: [1, 2, 3] };
      const tangent: NonNullable<Row["physicalJet"]> = {
        directions: [
          { du: 1, dv: 0, targetMm: [1, 0, 0] },
          { du: 0, dv: 1, targetMm: [0, 1, 0] },
        ],
      };
      const stream = AutoMovieRecoveryObservation.streamChartFitRows;
      const rows = [...stream({ ...corner, physicalJet: tangent })];
      assert.deepStrictEqual(
        rows.map((row) => [row.kind, row.coefficients.slice(0, 5), row.mass]),
        [
          ["position", [1, 0, 0, 0, 0], 1],
          ["physical-gradient", [-3, 3, 0, 0, 0], 0],
          ["physical-gradient", [-3, 0, 0, 0, 3], 0],
        ],
        "corner stencil emits one position then two signed derivatives",
      );
      const badDerivatives: [
        string,
        NonNullable<Row["physicalJet"]>["directions"][number],
        string,
      ][] = [["zero operator", { ...tangent.directions[1]!, dv: 0 }, "Nonzero"]];
      for (const [name, bad, reason] of badDerivatives) {
        const pending = stream({
          ...corner,
          physicalJet: { directions: [tangent.directions[0]!, bad] },
        });
        assert.deepStrictEqual(
          [pending.next().value, pending.next().value],
          rows.slice(0, 2),
          name + " retains the validated prefix",
        );
        assert.equal(
          throwsError(() => pending.next(), reason),
          true,
          name + " refuses the invalid row",
        );
      }

      type Relations = IAutoMovieRecoveryChartControlRelations.IInput;
      const affine: Relations = {
        controls: 3,
        fixed: [{ id: 0, pointMm: [1, 2, 3] }],
        relations: [
          {
            id: 2,
            terms: [
              { id: 0, weight: 2 },
              { id: 1, weight: -1 },
            ],
          },
        ],
        maxTerms: 2,
        maxDepth: 1,
      };
      const relate = AutoMovieRecoveryObservation.relateChartControls;
      const related = relate(affine);
      assert.deepStrictEqual(
        related.independent,
        [1],
        "affine independent registry follows original IDs",
      );
      assert.deepStrictEqual(
        related.expressions[2],
        {
          constant: [2, 4, 6],
          terms: [{ id: 1, weight: -1 }],
        },
        "signed affinity folds only the fixed source",
      );
      assert.deepStrictEqual(
        relate({
          ...affine,
          relations: [
            { id: 2, terms: [...affine.relations[0]!.terms, { id: 1, weight: 1 }] },
          ],
        }).expressions[2],
        { constant: [2, 4, 6], terms: [] },
        "exact zero cancellation keeps the fixed contribution",
      );
      assert.deepStrictEqual(
        relate({ ...affine, relations: [], maxDepth: 0 }).independent,
        [1, 2],
        "zero depth admits an independent registry",
      );
      const relationRefusals: [string, Partial<Relations>, string][] = [
        ["negative registry count", { controls: -1 }, "sparse/depth budgets"],
        ["zero term cap", { maxTerms: 0 }, "sparse/depth budgets"],
        ["negative depth cap", { maxDepth: -1 }, "sparse/depth budgets"],
        [
          "outside fixed ID",
          { fixed: [{ id: 3, pointMm: [1, 2, 3] }] },
          "Fixed controls",
        ],
        [
          "outside dependent ID",
          { relations: [{ id: 3, terms: [] }] },
          "valid affine relation",
        ],
        [
          "outside term ID",
          { relations: [{ id: 2, terms: [{ id: 3, weight: 0 }] }] },
          "valid original control IDs",
        ],
        [
          "zero-weight cycle",
          { relations: [{ id: 2, terms: [{ id: 2, weight: 0 }] }] },
          "dependency cycle",
        ],
        [
          "folded physical overflow",
          { fixed: [{ id: 0, pointMm: [extreme, 2, 3] }] },
          "folded affine position",
        ],
      ];
      for (const [name, edit, reason] of relationRefusals)
        assert.equal(
          throwsError(() => relate({ ...affine, ...edit }), reason),
          true,
          name,
        );
    });
  });
});
