import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryImageInput } from "../contracts";

import { recoveryReasons } from "../test/recoveryReasons";
import { recoveryImageFixture } from "../test/recovery/recoveryImageFixture";
import { observeRecoveryImages } from "./observeRecoveryImages";

describe("observeRecoveryImages", (): void => {
  test("observes fixed-background RGB support in physical pixel centres", (): void => {
    const input: IAutoMovieRecoveryImageInput = recoveryImageFixture();
    const result: ReturnType<typeof observeRecoveryImages> =
      observeRecoveryImages(input);
    assert.equal(
      result.type,
      "complete",
      "supported image observation completes",
    );
    assert.ok(result.success && result.value !== null);
    for (const view of result.value.views) {
      assert.equal(view.rows.length, 400, "every occupied row retained");
      assert.equal(
        nclose(view.rows[0].yMm, 0.125, 1e-6) && nclose(view.rows[view.rows.length - 1].yMm, 99.875, 1e-6),
        true,
        "row chart preserves physical pixel centres",
      );
      assert.equal(
        nclose(view.quantizationMm, 0.125, 1e-6),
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
      Math.abs(first.lowerMm! - (centre - radius)) <= 0.125 &&
        Math.abs(first.upperMm! - (centre + radius)) <= 0.125,
      true,
      "left and right supports locate analytic pixel cells",
    );
    result.value.views[0].camera.principalPointPx[0] = 999;
    assert.equal(
      input.views[0].camera.principalPointPx[0],
      128,
      "result camera metadata does not alias input",
    );
  });

  test("distinguishes threshold neighbours and retains diagonal support", (): void => {
    const threshold: IAutoMovieRecoveryImageInput = recoveryImageFixture();
    threshold.background.threshold = 210;
    assert.equal(
      observeRecoveryImages(threshold).type,
      "complete",
      "foreground includes exact threshold",
    );
    threshold.background.threshold = 211;
    assert.equal(
      observeRecoveryImages(threshold).type,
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
      observeRecoveryImages(diagonal).type,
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
        observeRecoveryImages(diagonal).type,
        "complete",
        `exact threshold in channel ${channel} establishes foreground`,
      );
    }
  });

  test("classifies every byte of each channel on both sides of four thresholds", (): void => {
    // Each view varies just one channel. Row 1 + value carries that byte.
    // A separate white-red row keeps even an empty selection observable.
    const input = recoveryImageFixture();
    const background: [number, number, number] = [0, 127, 255];
    const views = input.views.map((view, channel) => {
      const width: number = 6;
      const height: number = 260;
      const rgb8 = new Uint8Array(3 * width * height);
      for (let at: number = 0; at < rgb8.length; at += 3) rgb8.set(background, at);
      for (let column: number = 1; column <= 4; ++column) {
        for (let value: number = 0; value < 256; ++value)
          rgb8[3 * ((value + 1) * width + column) + channel] = value;
        rgb8[3 * (258 * width + column)] = 255;
      }
      return { ...view, width, height, rgb8,
        camera: { ...view.camera, principalPointPx: [3, 259] as [number, number], pixelPitchMm: 1 } };
    });
    for (const threshold of [0.5, 20, 20.5, 255]) {
      const result = observeRecoveryImages({ ...input, views, background: { rgb: background, threshold } });
      assert.ok(result.success, recoveryReasons(result).join(" "));
      assert.equal(result.value.views.length, 3);
      for (const [channel, view] of result.value.views.entries()) {
        const rows = new Set(view.rows.map(({ yMm }) => yMm));
        assert.ok(rows.has(0.5));
        for (let value: number = 0; value < 256; ++value)
          assert.equal(rows.has(257.5 - value), Math.abs(value - background[channel]!) >= threshold,
            `channel ${channel}, byte ${value}, threshold ${threshold}`);
      }
    }
  });

  test("refuses invalid masks and budgets and retains usable sibling views", (): void => {
    interface RecoveryImageMutation {
      name: string;
      make: (value: IAutoMovieRecoveryImageInput) => void;
      reason: string;
      retained?: number;
    }
    const variants: RecoveryImageMutation[] = [
      {
        name: "empty",
        make: (value: IAutoMovieRecoveryImageInput): void => {
          value.views[0].rgb8.fill(240);
        },
        reason: "no-silhouette",
        retained: 2,
      },
      {
        name: "full",
        make: (value: IAutoMovieRecoveryImageInput): void => {
          value.views[0].rgb8.fill(0);
        },
        reason: "no-silhouette",
        retained: 2,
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
        retained: 2,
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
        reason: "16 is assumed",
        retained: 3,
      },
      {
        name: "missing object identity",
        make: (value: IAutoMovieRecoveryImageInput): void => {
          value.objectId = " ";
        },
        reason: "invalid-capture: named object",
        retained: 3,
      },
      {
        name: "duplicate view identity",
        make: (value: IAutoMovieRecoveryImageInput): void => {
          value.views[1].id = value.views[0].id;
        },
        reason: "invalid-capture: distinct view identities",
        retained: 3,
      },
    ];
    const unrefused: string[] = [];
    for (const variant of variants) {
      const malformed: IAutoMovieRecoveryImageInput = recoveryImageFixture();
      variant.make(malformed);
      const refusal: ReturnType<
        typeof observeRecoveryImages
      > = observeRecoveryImages(malformed);
      if (
        refusal.success ||
        refusal.type !== (variant.retained === undefined ? "refused" : "partial") ||
        (refusal.value?.views.length ?? 0) !== (variant.retained ?? 0) ||
        !recoveryReasons(refusal).some((message: string): boolean =>
          message.includes(variant.reason),
        )
      )
        unrefused.push(
          `${variant.name}: ${refusal.type} ${recoveryReasons(refusal).join(" ")}`,
        );
    }
    assert.deepStrictEqual(
      unrefused,
      [],
      "invalid captures retain their admission causes",
    );
    const whole: ReturnType<typeof observeRecoveryImages> = observeRecoveryImages(recoveryImageFixture());
    for (const name of ["maxPixels", "maxViews", "maxRows"] as const)
      for (const invalid of [0, -1]) {
        const malformed: IAutoMovieRecoveryImageInput = recoveryImageFixture();
        malformed.budget[name] = invalid;
        const unlimited: ReturnType<typeof observeRecoveryImages> = observeRecoveryImages(malformed);
        assert.ok(!unlimited.success && unlimited.type === "partial", `${name} ${invalid}`);
        assert.deepEqual(unlimited.errors.map(({ path }) => path), [`$input.budget.${name}`]);
        assert.deepEqual(unlimited.value, whole.value, "a limit without a meaning limits nothing");
      }
    for (const offset of [1e20, Number.MAX_VALUE]) {
      const overflow: IAutoMovieRecoveryImageInput = recoveryImageFixture();
      overflow.views[0].camera.principalPointPx[0] = offset;
      const refusal = observeRecoveryImages(overflow);
      assert.ok(!refusal.success && refusal.type === "partial");
      assert.equal(refusal.errors[0]?.path, "$input.views[0].camera");
      assert.deepEqual(refusal.value.views.map(({ id }) => id), ["view.1", "view.2"]);
    }
    const underflow: IAutoMovieRecoveryImageInput = recoveryImageFixture();
    underflow.views[0].camera.pixelPitchMm = Number.MIN_VALUE;
    const refusal = observeRecoveryImages(underflow);
    assert.ok(!refusal.success && refusal.type === "partial");
    assert.equal(refusal.errors[0]?.path, "$input.views[0].camera");
    assert.equal(refusal.value.views.length, 2);
  });

  test("reports pre-aborted observations and failing callbacks", (): void => {
    const input = recoveryImageFixture();
    const controller: AbortController = new AbortController();
    controller.abort();
    assert.equal(
      observeRecoveryImages(input, {
        cancelled: (): boolean => controller.signal.aborted,
      }).type,
      "cancelled",
      "pre-aborted observation is cancelled",
    );
    const failed = observeRecoveryImages(input, {
      onProgress: (): void => {
        throw new Error("observer failure");
      },
    });
    assert.ok(!failed.success && failed.type === "failed");
    assert.deepEqual(failed.value?.views.map(({ id }) => id), ["view.0"]);
    assert.equal(failed.errors[0]?.reason, "observer failure");
  });

  test("observes holes, separate parts and subjects that the picture cuts", (): void => {
    /** Three views of 12 x 10 pixels, 1 mm each, filled where the shape holds. */
    function observe(shape: (column: number, row: number) => boolean) {
      const base: IAutoMovieRecoveryImageInput = recoveryImageFixture();
      const rgb8: Uint8Array = new Uint8Array(360).fill(240);
      for (let k: number = 0; k < 120; ++k) if (shape(k % 12, Math.floor(k / 12))) rgb8.fill(0, 3 * k, 3 * k + 3);
      const result = observeRecoveryImages({
        ...base,
        background: { rgb: [240, 240, 240], threshold: 120 },
        views: base.views.map((view) => ({
          ...view,
          width: 12,
          height: 10,
          rgb8,
          camera: { ...view.camera, pixelPitchMm: 1, principalPointPx: [6, 10] },
        })),
      });
      assert.ok(result.success, recoveryReasons(result).join(" "));
      return result.value.views[0]!;
    }
    const cup = observe((x, y) => x >= 2 && x < 10 && y >= 2 && y < 8 && !(x >= 6 && x < 8 && y >= 4 && y < 6));
    assert.deepEqual(cup.outlines.map(({ part, hole, cropped }) => [part, hole, cropped]), [[0, false, false], [0, true, false]]);
    assert.deepEqual(cup.rows.map(({ runs }) => runs), [1, 1, 2, 2, 1, 1]);
    assert.deepEqual(cup.rows[2], { yMm: 4.5, lowerMm: -4, upperMm: 4, runs: 2 });
    for (const error of cup.outlines[0]!.errorsMm) assert.ok(Math.abs(error - 1 / Math.sqrt(12)) < 1e-15);
    const stacked = observe((x, y) => x >= 4 && x < 8 && (y === 2 || y === 6));
    assert.deepEqual(stacked.outlines.map(({ part }) => part), [0, 1]);
    assert.deepEqual(stacked.rows.map(({ yMm }) => yMm), [3.5, 7.5]);
    const cut = observe((x, y) => x < 6 && y >= 3 && y < 6);
    assert.deepEqual(cut.outlines.map(({ hole, cropped }) => [hole, cropped]), [[false, true]]);
    assert.deepEqual(cut.rows.map(({ lowerMm, upperMm }) => [lowerMm, upperMm]), [[null, 0], [null, 0], [null, 0]]);
  });

  test("measures views without a name of their own like the others", (): void => {
    const named = observeRecoveryImages(recoveryImageFixture());
    assert.ok(named.success);
    const input: IAutoMovieRecoveryImageInput = recoveryImageFixture();
    input.frame = "";
    input.views[1].id = input.views[0].id;
    input.views[2].id = " ";
    const result = observeRecoveryImages(input);
    assert.ok(!result.success && result.type === "partial");
    assert.deepEqual(result.errors.map(({ path }) => path), ["$input.frame", "$input.views[1]", "$input.views[2]"]);
    assert.deepEqual([result.value.objectId, result.value.frame], [input.objectId, "unnamed-frame"]);
    assert.deepEqual(result.value.views.map(({ id }) => id), ["view.0", "view-1", "view-2"]);
    assert.deepEqual(result.value.views.map(({ rows }) => rows), named.value.views.map(({ rows }) => rows));
  });

  test("retains measured views and their sibling findings when a later scan is cancelled", (): void => {
    const input = recoveryImageFixture();
    input.views[2].pixelProvenance = "";
    const controller: AbortController = new AbortController();
    const result = observeRecoveryImages(input, {
      cancelled: (): boolean => controller.signal.aborted,
      onProgress: (phase: string, completed: number): void => {
        if (phase === "image-support" && completed === 1) controller.abort();
      },
    });
    assert.ok(!result.success && result.type === "cancelled");
    assert.deepEqual(result.value?.views.map(({ id }) => id), ["view.0"]);
    assert.deepEqual(result.errors.map(({ kind, path }) => [kind, path]), [
      ["admission", "$input.views[2]"],
      ["cancelled", "orthographic-images-v1"],
    ]);
  });
});
