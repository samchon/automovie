import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieRecoveryCameraFeaturePopulation,
  IAutoMovieRecoveryCameraPairInput,
} from "@automovie/interface";
import { recoveryReasons } from "../test/recoveryReasons";
import { createForeignRecoveryPixelBuffer } from "../test/recovery/createForeignRecoveryPixelBuffer";
import { createRecoveryMapNumericalFixture } from "../test/recovery/createRecoveryMapNumericalFixture";
import { estimateRecoveryCameraPair } from "./estimateRecoveryCameraPair";

test("completes singleton observations with explicit camera refusal and no fabricated pose", (): void => {
  const phases: string[] = [];
  const outcome = estimateRecoveryCameraPair(singletons(), {
    onProgress: (phase: string): void => {
      phases.push(phase);
    },
  });

  // A singleton has no blobs to describe or correspondences to solve.
  assert.ok(outcome.success && outcome.type === "partial" && outcome.value !== null);
  assert.equal(outcome.value.success, false);
  assert.equal(outcome.value.pose, null);
  assert.equal(outcome.value.consensus, null);
  assert.deepStrictEqual(outcome.value.matches, []);
  assert.deepStrictEqual(
    outcome.value.features.map((feature) => feature.observedDescriptors),
    [0, 0],
  );
  assert.ok(outcome.value.refusalReasons.includes("insufficient-appearance-matches"));
  assert.ok(phases.includes("observations-ready"));
});

test("publishes owned view metadata, policy and budgets across caller mutations", (): void => {
  const input = singletons();
  const outcome = estimateRecoveryCameraPair(input, {
    onProgress: (): void => {
      input.objectId = "caller-changed";
      input.policy.descriptorDistanceRatio = 0.99;
      input.views[0]!.camera.focalPx[0] = 123;
      input.budget.maxPixels = 100;
    },
  });
  input.views[0]!.id = "later-change";

  assert.ok(outcome.success && outcome.type === "partial" && outcome.value !== null);
  assert.equal(outcome.value.objectId, "analytic-singletons");
  assert.equal(outcome.value.policy.descriptorDistanceRatio, 0.7);
  assert.equal(outcome.value.budget.maxPixels, 2);
  assert.deepStrictEqual(outcome.value.sources[0]!.camera.focalPx, [300, 310]);
  assert.equal(outcome.value.sources[0]!.id, "first");
});

test("cancels at admission or a progress checkpoint without publishing evidence", (): void => {
  let reported = false;
  const before = estimateRecoveryCameraPair(singletons(), {
    cancelled: (): boolean => true,
    onProgress: (): void => {
      reported = true;
    },
  });
  assert.equal(before.type, "cancelled");
  assert.equal(before.value, null);
  assert.equal(reported, false);

  let cancelled = false;
  const during = estimateRecoveryCameraPair(singletons(), {
    cancelled: (): boolean => cancelled,
    onProgress: (): void => {
      cancelled = true;
    },
  });
  assert.equal(during.type, "cancelled");
  assert.equal(during.value, null);
});

test("cancellation after matching retains both measured feature populations", (): void => {
  const controller: AbortController = new AbortController();
  const result: ReturnType<typeof estimateRecoveryCameraPair> =
    estimateRecoveryCameraPair(singletons(), {
      cancelled: (): boolean => controller.signal.aborted,
      onProgress: (phase: string, completed: number): void => {
        if (phase === "descriptor-matching" && completed === 1)
          controller.abort();
      },
    });
  assert.ok(!result.success && result.type === "cancelled");
  assert.equal(result.errors[0]?.path, "descriptor-matching");
  assert.ok(result.value && !result.value.success);
  assert.deepEqual(
    result.value.features.map(
      (feature: IAutoMovieRecoveryCameraFeaturePopulation): number =>
        feature.observedDescriptors,
    ),
    [0, 0],
  );
  assert.deepEqual(result.value.matches, []);
  assert.equal(result.value.consensus, null);
  assert.equal(result.value.pose, null);
});

test("retains the ready observations and their camera limits on cancellation", (): void => {
  const completed: ReturnType<typeof estimateRecoveryCameraPair> = estimateRecoveryCameraPair(singletons());
  assert.ok(completed.success);
  const controller: AbortController = new AbortController();
  const result: ReturnType<typeof estimateRecoveryCameraPair> = estimateRecoveryCameraPair(singletons(), {
    cancelled: (): boolean => controller.signal.aborted,
    onProgress: (phase: string): void => {
      if (phase === "observations-ready") controller.abort();
    },
  });
  assert.ok(!result.success && result.type === "cancelled");
  assert.equal(result.errors[0]?.path, "observations-ready");
  assert.deepEqual(result.value, completed.value);
  assert.deepEqual(result.warnings, completed.warnings);
});

test("returns a progress callback failure without partial observations", (): void => {
  const outcome = estimateRecoveryCameraPair(singletons(), {
    onProgress: (): void => {
      throw new Error("Owned observer failure");
    },
  });
  assert.equal(outcome.type, "failed");
  assert.equal(outcome.value, null);
  assert.ok(recoveryReasons(outcome).includes("Owned observer failure"));
});

test("fails admitted textured work when its candidate budget exhausts", (): void => {
  const input = singletons();
  const width = 160;
  const height = 144;
  input.budget.maxPixels = width * height * 2;
  input.budget.maxCandidates = 1;
  input.budget.maxFeatures = 1;
  for (const view of input.views) {
    view.width = width;
    view.height = height;
    view.rgb8 = new Uint8Array(width * height * 3);
    for (let y = 0; y < height; ++y)
      for (let x = 0; x < width; ++x) {
        const tile =
          (Math.imul(Math.floor(x / 8), 73856093) ^
            Math.imul(Math.floor(y / 8), 19349663)) >>> 0;
        const pixel = (y * width + x) * 3;
        view.rgb8.fill(20 + (tile % 200), pixel, pixel + 3);
      }
  }
  const outcome = estimateRecoveryCameraPair(input);
  assert.equal(outcome.type, "failed");
  assert.equal(outcome.value, null);
  assert.ok(recoveryReasons(outcome).some((message) => message.includes("candidate budget exhausted")));
  assert.ok(!outcome.success);
  assert.equal(outcome.errors[0]?.kind, "camera-budget");
  assert.equal(outcome.errors[0]?.path, "$input.budget.maxCandidates");
  assert.deepEqual(outcome.errors[0]?.value, { required: 2, limit: 1 });
});

test("compares the first two usable views and names what is wrong with the input", (): void => {
  const variants: [string, string, unknown, string[], (input: IAutoMovieRecoveryCameraPairInput) => void][] = [
    ["blank scene identity", "$input.objectId", " ", ["first", "second"], (value) => (value.objectId = " ")],
    ["extra view", "$input.views", 3, ["first", "second"], (value) => value.views.push({ ...value.views[1]!, id: "extra" })],
    ["duplicate view ID", "$input.views[1].id", "first", ["first", "view-1"], (value) => (value.views[1]!.id = "first")],
    ["blank provenance", "$input.views[1].pixelProvenance", "", ["first", "second"], (value) => (value.views[1]!.pixelProvenance = "")],
    ["short raster before a third view", "$input.views[1].rgb8", 2, ["first", "extra"], (value) => {
      value.views.push({ ...value.views[1]!, id: "extra" });
      value.views[1]!.rgb8 = new Uint8Array(2);
    }],
  ];
  for (const [label, path, wrong, sources, mutate] of variants) {
    const input = singletons();
    mutate(input);
    const outcome = estimateRecoveryCameraPair(input);
    assert.ok(!outcome.success && outcome.type === "partial" && outcome.value !== null, label);
    assert.deepEqual(outcome.errors.map((error) => [error.path, error.value]), [[path, wrong]], label);
    assert.deepEqual(outcome.value.sources.map(({ id }) => id), sources, label);
  }
});

test("refuses a missing second view or exhausted pixel budget before emitting progress", (): void => {
  const variants: [string, (input: IAutoMovieRecoveryCameraPairInput) => void][] = [
    ["single view", (value) => value.views.pop()],
    ["short raster", (value) => (value.views[1]!.rgb8 = new Uint8Array(2))],
    ["zero focal length", (value) => (value.views[1]!.camera.focalPx[0] = 0)],
    ["too few offered pixels", (value) => (value.budget.maxPixels = 1)],
  ];
  for (const [label, mutate] of variants) {
    const input = singletons();
    mutate(input);
    let reported = false;
    const outcome = estimateRecoveryCameraPair(input, {
      onProgress: (): void => {
        reported = true;
      },
    });
    assert.equal(outcome.type, "refused", label);
    assert.ok(!outcome.success, label);
    assert.equal(outcome.errors[0]!.kind, "admission", label);

    assert.equal(outcome.value, null, label);
    assert.equal(reported, false, label);
  }
});

test("reports each replaced control beside the observed pair", (): void => {
  const variants: [string, (input: IAutoMovieRecoveryCameraPairInput) => void][] = [
    ["$input.budget.maxRansacTrials", (value) => (value.budget.maxRansacTrials = 0)],
    ["$input.budget.minimumRansacTrials", (value) => {
      value.budget.minimumRansacTrials = value.budget.maxRansacTrials + 1;
    }],
    ["$input.policy.maximumSampsonErrorPx", (value) => (value.policy.maximumSampsonErrorPx = 0)],
  ];
  for (const [path, mutate] of variants) {
    const input: IAutoMovieRecoveryCameraPairInput = singletons();
    mutate(input);
    const phases: string[] = [];
    const outcome = estimateRecoveryCameraPair(input, {
      onProgress: (phase: string): void => {
        phases.push(phase);
      },
    });
    assert.ok(!outcome.success && outcome.type === "partial" && outcome.value !== null, path);
    assert.deepEqual(outcome.errors.map((error) => [error.kind, error.path]), [["admission", path]]);
    assert.equal(phases.at(-1), "observations-ready");
    assert.deepEqual(outcome.value.sources.map(({ id }) => id), ["first", "second"]);
    assert.equal(outcome.value.pose, null);
  }
});

test("admits borrowed cross-realm RGB bytes under exact low positive limits", (): void => {
  const input = singletons();
  input.views[1]!.rgb8 = createForeignRecoveryPixelBuffer();
  assert.equal(input.views[1]!.rgb8 instanceof Uint8Array, false);
  input.policy.samplingSeed = 0xffffffff;
  Object.assign(input.budget, {
    maxCandidates: 1,
    maxFeatures: 1,
    maxDescriptorPairs: 1,
    maxRansacTrials: 1,
    minimumRansacTrials: 1,
    maxLocalRefinements: 1,
    maxRefinementIterations: 1,
    maxSingularSweeps: 1,
  });

  const outcome = estimateRecoveryCameraPair(input);
  assert.ok(outcome.success && outcome.type === "partial" && outcome.value !== null);
  assert.equal(outcome.value.success, false);
  assert.deepStrictEqual(outcome.value.sources.map((source) => source.id), ["first", "second"]);
  assert.equal(outcome.value.features.length, 2);
});

test("estimates the pose from the features of a supplied extractor", (): void => {
  const { input, features } = createRecoveryMapNumericalFixture();
  const views = input.views.slice(0, 2);
  const outcome = estimateRecoveryCameraPair(
    {
      ...singletons(),
      views,
      policy: input.seedPolicy,
      budget: input.seedBudget,
    },
    {
      extractor: {
        id: "analytic-identities",
        length: 128,
        extract: (view) => ({ success: true, value: features[views.findIndex(({ id }): boolean => id === view.id)]! }),
      },
    },
  );
  assert.ok(outcome.success && outcome.value !== null);
  assert.deepEqual(outcome.value.features.map(({ extractor }): string => extractor), ["analytic-identities", "analytic-identities"]);
  assert.equal(outcome.value.matches.length, features[0]!.points.length);
  assert.ok(outcome.value.success, outcome.value.refusalReasons.join(", "));
});

/** Two constant singleton views with admitted intrinsics and exact pixel storage. */
function singletons(): IAutoMovieRecoveryCameraPairInput {
  return {
    schema: "automovie-recovery-camera-pair-v1",
    objectId: "analytic-singletons",
    rigidity: "asserted-fixed-scene",
    views: ["first", "second"].map(
      (id: string): IAutoMovieRecoveryCameraPairInput["views"][number] => ({
        id,
        sourceSha256: "0".repeat(64),
        pixelProvenance: "constant analytic singleton",
        width: 1,
        height: 1,
        rgb8: new Uint8Array(3),
        camera: {
          type: "pinhole",
          calibration: "supplied-intrinsics",
          distortion: "caller-corrected",
          focalPx: [300, 310],
          skewPx: 0,
          principalPointPx: [0, 0],
          uncertaintyPx: null,
        },
      }),
    ),
    policy: {
      suppressionRobustness: 0.9,
      descriptorDistanceRatio: 0.7,
      maximumSampsonErrorPx: 2,
      samplingConfidence: 0.999,
      samplingSeed: 17,
      minimumInliers: 16,
      minimumInlierFraction: 0.35,
      maximumMedianErrorPx: 1.5,
      maximumP90ErrorPx: 3,
      minimumPositiveDepthFraction: 0.9,
      minimumParallaxRadians: Math.PI / 180,
      maximumHomographyOverlapFraction: 0.9,
      maximumHomographyTransferPx: 2,
      minimumDesignSingularRatio: 1e-8,
      refinementLossScalePx: 1,
    },
    budget: {
      maxPixels: 2,
      maxCandidates: 5000,
      maxFeatures: 64,
      maxDescriptorPairs: 4096,
      maxRansacTrials: 128,
      minimumRansacTrials: 32,
      maxLocalRefinements: 4,
      maxRefinementIterations: 100,
      maxSingularSweeps: 64,
    },
  };
}
