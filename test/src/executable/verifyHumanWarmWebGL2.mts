import { existsSync, statSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

/** Maximum encoded F1 archive and GPU sparse morph VRAM budget (15 MiB). */
const MAX_ARCHIVE_AND_VRAM_BYTES: number = 15 * 1024 * 1024;

/** Maximum GPU-vs-CPU vertex error allowed in metres (`<= 1e-6 m`). */
const MAX_GPU_ERROR_M: number = 1e-6;

/** Maximum per-step real-time interactive frame duration allowed (60 fps = 16.6 ms each, not average). */
const MAX_FRAME_MS: number = 16.6;

/** Minimum real geometric displacement required to confirm slider edits are not a no-op (5 mm). */
const MIN_PARAMETRIC_DISPLACEMENT_M: number = 0.005;

/** Same-origin synthetic URLs served to Playwright Chromium (zero base64 bloat). */
const WARM_PAGE_URL: string = "http://127.0.0.1/__automovie_f1_warm.html";
const WARM_ARCHIVE_URL: string = "http://127.0.0.1/__automovie_f1_warm.bin";

/** Canonical Campaign 6 F1 specimen revision and pose sharing the body rig. */
const F1_REVISION: string = "f1";
const F1_POSE: string = "body-closeups";

interface IEsbuildBuildResult {
  readonly outputFiles: readonly { readonly text: string }[];
}

interface IEsbuildModule {
  build(options: Record<string, unknown>): Promise<IEsbuildBuildResult>;
}

interface IPlaywrightRoute {
  fulfill(options: {
    readonly status: number;
    readonly contentType: string;
    readonly body: string | Buffer;
  }): Promise<void>;
}

interface IPlaywrightPage {
  route(
    url: string,
    handler: (route: IPlaywrightRoute) => Promise<void>,
    options?: { readonly times?: number },
  ): Promise<void>;
  goto(url: string): Promise<unknown>;
  addScriptTag(options: { readonly content: string }): Promise<unknown>;
  evaluate<T>(expression: string): Promise<T>;
  close(): Promise<void>;
}

interface IPlaywrightBrowser {
  newPage(): Promise<IPlaywrightPage>;
  close(): Promise<void>;
}

interface IPlaywrightModule {
  readonly chromium: {
    launch(options?: { readonly args?: readonly string[] }): Promise<IPlaywrightBrowser>;
  };
}

interface INodeSpecBridge {
  readonly AutoMovieHumanF1: {
    masterLod(): unknown;
  };
  readonly AutoMovieHumanPreparedSkin: {
    readonly version: number;
    specIdentity(spec: Record<string, unknown>): string;
  };
  readonly f1SpecimenDigest: () => string;
  readonly humanCaptureSkinOptions: (pose: string) => Record<string, unknown>;
  readonly serializeHumanMasterLodProfile: (
    profile: unknown,
  ) => Record<string, unknown>;
}

interface IParametricMetrics {
  readonly calibrationMs: number;
  readonly prepareMs: number;
  readonly neutralIdentityExact: boolean;
  readonly evaluateAvgMs: number;
  readonly evaluateMaxMs: number;
  readonly applyShapeAvgMs: number;
  readonly applyShapeMaxMs: number;
  readonly applyShapeAllStepsMaxMs: number;
  readonly cpuTotalAvgMs: number;
  readonly cpuTotalMaxMs: number;
  readonly cpuAllStepsMaxMs: number;
  readonly gpuSubmitAvgMs: number;
  readonly gpuSubmitMaxMs: number;
  readonly firstStepEndToEndMs: number;
  readonly steadyEndToEndAvgMs: number;
  readonly steadyEndToEndMaxMs: number;
  readonly allStepsEndToEndMaxMs: number;
  readonly readbackMs: number;
  readonly maxDisplacementM: number;
  readonly postEditGpuError: number;
  readonly restoreIdentityExact: boolean;
  readonly restoreCpuMaxErrorM: number;
  readonly restoreGpuVsCpuErrorM: number;
  readonly restoreVsInitialGpuErrorM: number;
  readonly memoryGeometriesStep1: number;
  readonly memoryGeometriesStepLast: number;
  readonly memoryTexturesStep1: number;
  readonly memoryTexturesStepLast: number;
}

interface IWarmReport {
  readonly archiveBytes: number;
  readonly decodeMs: number;
  readonly prepareMs: number;
  readonly instantiateMs: number;
  readonly pieceCount: number;
  readonly bodyVertices: number;
  readonly morphTargetCount: number;
  readonly preparedMorphBytes: number;
  readonly groupMorphBytes: number;
  readonly inventoryMorphBytes: number;
  readonly glErrorCount: number;
  readonly litNonEmptyPixels: number;
  readonly cullingExactFallbacks: number;
  readonly initialReadbackMs: number;
  readonly maxInitialGpuError: number;
  readonly applyPoseAvgMs: number;
  readonly applyPoseMaxMs: number;
  readonly applyShapeCpuAvgMs: number;
  readonly applyShapeCpuMaxMs: number;
  readonly applyShapeGpuSubmitAvgMs: number;
  readonly applyShapeGpuSubmitMaxMs: number;
  readonly applyShapeFirstStepMs: number;
  readonly applyShapeFrameAvgMs: number;
  readonly applyShapeFrameMaxMs: number;
  readonly applyShapeAllStepsMaxMs: number;
  readonly applyShapeReadbackMs: number;
  readonly maxPostApplyShapeGpuError: number;
  readonly memoryGeometriesStep0: number;
  readonly memoryGeometriesStepLast: number;
  readonly memoryTexturesStep0: number;
  readonly memoryTexturesStepLast: number;
  readonly lazyGettersPreserved: boolean;
  readonly parametric: IParametricMetrics | null;
}

interface IGateResult {
  readonly name: string;
  readonly passed: boolean;
  readonly measured: string;
  readonly limit: string;
}

function isReadableFile(filePath: string): boolean {
  if (!existsSync(filePath)) return false;
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
}

/**
 * Load the minimal F1 spec-identity bridge directly from workspace source so
 * Node 22 `--experimental-strip-types` resolves canonical F1 cache identity
 * without a prior `pnpm build` and without ever running cold F1 construction.
 */
async function loadSpecBridge(
  testRoot: string,
  esbuild: IEsbuildModule,
  workDir: string,
): Promise<INodeSpecBridge> {
  const bridgeSource: string = [
    `export { AutoMovieHumanF1 } from "../packages/human/src/generation/f1/AutoMovieHumanF1";`,
    `export { AutoMovieHumanPreparedSkin } from "../packages/human/src/skeleton/skin/AutoMovieHumanPreparedSkin";`,
    `export { f1SpecimenDigest } from "../packages/human/src/executable/f1SpecimenDigest";`,
    `export { humanCaptureSkinOptions } from "../packages/human/src/capture/humanCaptureSkinOptions";`,
    `export { serializeHumanMasterLodProfile } from "../packages/human/src/executable/serializeHumanMasterLodProfile";`,
  ].join("\n");
  const built: IEsbuildBuildResult = await esbuild.build({
    absWorkingDir: testRoot,
    stdin: {
      contents: bridgeSource,
      resolveDir: testRoot,
      loader: "ts",
      sourcefile: "verify-human-warm-webgl2-spec-bridge.ts",
    },
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node22",
    write: false,
    logLevel: "silent",
  });
  const bridgeFile: string = path.join(workDir, "spec-bridge.cjs");
  await writeFile(bridgeFile, built.outputFiles[0]!.text, "utf8");
  const loadBridge: NodeJS.Require = createRequire(bridgeFile);
  return loadBridge(bridgeFile) as INodeSpecBridge;
}

/**
 * Locate an already-prepared warm F1 archive on disk following the exact host
 * store path `<production>/node_modules/.cache/automovie/human-skin/v<version>/<hash>`
 * (`packages/host/src/internal/page/resolveHumanSkinArchive.ts`), with optional
 * explicit overrides. Never triggers cold F1 construction.
 */
function resolveWarmArchivePath(
  repoRoot: string,
  version: number,
  canonicalIdentity: string,
  env: Readonly<Record<string, string | undefined>>,
): {
  readonly archivePath: string;
  readonly identity: string;
  readonly source: string;
} {
  const versionDir: string = `v${version}`;
  const hex: string = canonicalIdentity.slice(7);
  const searched: string[] = [];

  const explicitFile: string | undefined =
    env.AUTOMOVIE_HUMAN_SKIN_ARCHIVE?.trim();
  const explicitIdentity: string | undefined =
    env.AUTOMOVIE_HUMAN_SKIN_IDENTITY?.trim();
  if (explicitFile !== undefined && explicitFile.length > 0) {
    const resolved: string = path.resolve(explicitFile);
    searched.push(resolved);
    if (!isReadableFile(resolved))
      throw new Error(
        `AUTOMOVIE_HUMAN_SKIN_ARCHIVE is missing or unreadable: ${resolved}`,
      );
    return {
      archivePath: resolved,
      identity:
        explicitIdentity !== undefined && explicitIdentity.length > 0
          ? explicitIdentity
          : canonicalIdentity,
      source: "env-file",
    };
  }

  const candidates: readonly { readonly source: string; readonly file: string }[] = [
    ...(env.AUTOMOVIE_HUMAN_SKIN_CACHE_DIR !== undefined &&
    env.AUTOMOVIE_HUMAN_SKIN_CACHE_DIR.trim().length > 0
      ? [
          {
            source: "env-cache-dir",
            file: path.join(
              path.resolve(env.AUTOMOVIE_HUMAN_SKIN_CACHE_DIR.trim()),
              versionDir,
              hex,
            ),
          },
        ]
      : []),
    {
      source: "human-cache",
      file: path.join(
        repoRoot,
        "packages",
        "human",
        "node_modules",
        ".cache",
        "automovie",
        "human-skin",
        versionDir,
        hex,
      ),
    },
    {
      source: "repo-cache",
      file: path.join(
        repoRoot,
        "node_modules",
        ".cache",
        "automovie",
        "human-skin",
        versionDir,
        hex,
      ),
    },
  ];

  for (const candidate of candidates) {
    searched.push(candidate.file);
    if (isReadableFile(candidate.file))
      return {
        archivePath: candidate.file,
        identity: canonicalIdentity,
        source: candidate.source,
      };
  }

  throw new Error(
    `Warm real-F1 skin archive not found for ${versionDir}/${hex} (warm-only verifier never triggers cold F1 construction). Searched: ${searched.join(", ")}`,
  );
}

/**
 * Bundle the specimen-agnostic `checkWarmArchiveWebGL2` library together with
 * the canonical committed F1 `#5154` `AutoMovieHumanParametricShape` driver
 * (compatible with committed HEAD without any parked drafts).
 */
async function bundleBrowserAcceptanceScript(
  testRoot: string,
  esbuild: IEsbuildModule,
): Promise<string> {
  const browserSource: string = `
import { AutoMovieHumanParametricShape } from "@automovie/human";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanF1 } from "../packages/human/src/generation/f1/AutoMovieHumanF1";
import { AutoMovieHumanF1NativeCalibration } from "../packages/human/src/generation/f1/AutoMovieHumanF1NativeCalibration";
import { humanConicLoftPart } from "../packages/human/src/internal/conic/conic-loft/humanConicLoftPart";
import type { IHumanJawRig } from "../packages/human/src/internal/skin-rig/IHumanJawRig";
import { deriveHumanJawRig } from "../packages/human/src/internal/skin-rig/deriveHumanJawRig";
import type { IWarmArchiveParametricDriver } from "./src/internal/skin/IWarmArchiveParametricDriver";
import type { IWarmArchiveWebGL2Report } from "./src/internal/skin/IWarmArchiveWebGL2Report";
import { checkWarmArchiveWebGL2 } from "./src/internal/skin/checkWarmArchiveWebGL2";

const f1ParametricDriver: IWarmArchiveParametricDriver = {
  prepare(preparedSkin: IAutoMovieHumanPreparedSkin) {
    const calStart: number = performance.now();
    const originalAssembly: IAutoMovieHumanF1.IAssembly =
      AutoMovieHumanF1.assemble();
    const calibrationOriginals: Map<string, IAutoMovieViewPart> = new Map<
      string,
      IAutoMovieViewPart
    >();
    const registerFamily = (family: IAutoMovieHumanConicLoft.IFamily): void => {
      calibrationOriginals.set(
        family.name,
        humanConicLoftPart(family, [...family.knots]),
      );
    };
    registerFamily(originalAssembly.body.trunk);
    registerFamily(originalAssembly.body.arm);
    registerFamily(originalAssembly.body.leg);
    registerFamily(originalAssembly.body.hand);
    registerFamily(originalAssembly.body.breast);
    registerFamily(originalAssembly.body.nose);
    for (const digit of originalAssembly.digits) {
      if (digit.knuckle) registerFamily(digit.family);
    }
    const zeroFields: IAutoMovieHumanF1NativeLaw.IFields =
      AutoMovieHumanF1NativeCalibration.reference(
        originalAssembly,
        calibrationOriginals,
      );
    const eyeFrame: IAutoMovieHumanSegmentFrame | undefined =
      originalAssembly.frames.get("eye");
    if (eyeFrame === undefined)
      throw new Error("F1 assembly is missing eye frame for jaw rig derivation.");
    const jawRig: IHumanJawRig = deriveHumanJawRig(
      eyeFrame.origin,
      preparedSkin.mouth,
    );
    const master: AutoMovieHumanParametricShape.IInput["master"] =
      AutoMovieHumanParametricShape.masterFromPreparedSkin(preparedSkin);
    const calibrationMs: number = performance.now() - calStart;

    const prepStart: number = performance.now();
    const evaluator: AutoMovieHumanParametricShape.IEvaluator =
      AutoMovieHumanParametricShape.prepare({
        master,
        native: {
          original: originalAssembly,
          zero: zeroFields,
        },
        skeleton: {
          baseFrames: originalAssembly.frames,
          jaw: jawRig,
          skeletonId: preparedSkin.skeleton.id,
        },
      });
    const prepareMs: number = performance.now() - prepStart;

    return {
      calibrationMs,
      prepareMs,
      evaluateNeutral: (): AutoMovieHumanParametricShape.IFrame =>
        evaluator.evaluate({ nativeFields: zeroFields }),
      evaluateStep: (
        step: number,
        totalSteps: number,
      ): AutoMovieHumanParametricShape.IFrame => {
        const fraction: number = step / Math.max(1, totalSteps);
        const editedFields: IAutoMovieHumanF1NativeLaw.IFields = {
          ...zeroFields,
          wall: {
            ...zeroFields.wall,
            omphalionWall: {
              depth: zeroFields.wall.omphalionWall.depth,
              breadth:
                zeroFields.wall.omphalionWall.breadth * (1 + 0.12 * fraction),
            },
          },
          arm: {
            ...zeroFields.arm,
            upperArm: {
              depth: zeroFields.arm.upperArm.depth,
              breadth: zeroFields.arm.upperArm.breadth * (1 + 0.1 * fraction),
            },
          },
          lengths: {
            ...zeroFields.lengths,
            pelvisToThorax:
              zeroFields.lengths.pelvisToThorax * (1 + 0.05 * fraction),
          },
        };
        return evaluator.evaluate({ nativeFields: editedFields });
      },
    };
  },
};

export function runWarmF1WebGL2Acceptance(
  archiveUrl: string,
  expectedIdentity: string,
): Promise<IWarmArchiveWebGL2Report> {
  return checkWarmArchiveWebGL2(
    archiveUrl,
    expectedIdentity,
    f1ParametricDriver,
  );
}
`;
  const built: IEsbuildBuildResult = await esbuild.build({
    absWorkingDir: testRoot,
    stdin: {
      contents: browserSource,
      resolveDir: testRoot,
      loader: "ts",
      sourcefile: "verify-human-warm-webgl2-browser.ts",
    },
    platform: "browser",
    format: "iife",
    globalName: "WarmF1Acceptance",
    bundle: true,
    write: false,
    define: { "process.env.NODE_ENV": '"production"' },
  });
  return built.outputFiles[0]!.text;
}

async function main(): Promise<void> {
  const scriptPath: string = fileURLToPath(import.meta.url);
  const testRoot: string = path.resolve(path.dirname(scriptPath), "..", "..");
  const repoRoot: string = path.resolve(testRoot, "..");
  const testRequire: NodeJS.Require = createRequire(
    path.join(testRoot, "package.json"),
  );
  const esbuild: IEsbuildModule = testRequire("esbuild") as IEsbuildModule;
  const playwright: IPlaywrightModule = testRequire(
    "playwright",
  ) as IPlaywrightModule;

  const tempBase: string = process.env.RUNNER_TEMP?.trim() || os.tmpdir();
  const workDir: string = await mkdtemp(
    path.join(tempBase, "automovie-warm-f1-webgl2-"),
  );
  try {
    const bridge: INodeSpecBridge = await loadSpecBridge(
      testRoot,
      esbuild,
      workDir,
    );
    const spec: Record<string, unknown> = {
      revision: F1_REVISION,
      ...bridge.serializeHumanMasterLodProfile(
        bridge.AutoMovieHumanF1.masterLod(),
      ),
      ...bridge.humanCaptureSkinOptions(F1_POSE),
      specimenDigest: bridge.f1SpecimenDigest(),
    };
    const wire: Record<string, unknown> = JSON.parse(
      JSON.stringify(spec),
    ) as Record<string, unknown>;
    const canonicalIdentity: string =
      bridge.AutoMovieHumanPreparedSkin.specIdentity(wire);
    const version: number = bridge.AutoMovieHumanPreparedSkin.version;

    const resolved = resolveWarmArchivePath(
      repoRoot,
      version,
      canonicalIdentity,
      process.env,
    );
    const archiveBuffer: Buffer = await readFile(resolved.archivePath);
    const browserScript: string = await bundleBrowserAcceptanceScript(
      testRoot,
      esbuild,
    );

    const browser: IPlaywrightBrowser = await playwright.chromium.launch({
      args: ["--enable-unsafe-swiftshader"],
    });
    try {
      const page: IPlaywrightPage = await browser.newPage();
      try {
        await page.route(
          WARM_PAGE_URL,
          (route: IPlaywrightRoute): Promise<void> =>
            route.fulfill({
              status: 200,
              contentType: "text/html",
              body: "<!doctype html><html><body></body></html>",
            }),
          { times: 1 },
        );
        await page.route(
          WARM_ARCHIVE_URL,
          (route: IPlaywrightRoute): Promise<void> =>
            route.fulfill({
              status: 200,
              contentType: "application/octet-stream",
              body: archiveBuffer,
            }),
          { times: 1 },
        );
        await page.goto(WARM_PAGE_URL);
        await page.addScriptTag({ content: browserScript });

        const report: IWarmReport = await page.evaluate<IWarmReport>(
          `WarmF1Acceptance.runWarmF1WebGL2Acceptance(${JSON.stringify(WARM_ARCHIVE_URL)}, ${JSON.stringify(resolved.identity)})`,
        );

        const p: IParametricMetrics | null = report.parametric;
        if (p === null)
          throw new Error("Real-F1 warm acceptance returned null parametric metrics.");

        const gates: readonly IGateResult[] = [
          {
            name: "archive-bytes",
            passed: report.archiveBytes <= MAX_ARCHIVE_AND_VRAM_BYTES,
            measured: `${report.archiveBytes} B`,
            limit: `<= ${MAX_ARCHIVE_AND_VRAM_BYTES} B`,
          },
          {
            name: "multi-piece-readback",
            passed: report.pieceCount >= 2 && report.bodyVertices > 0 && report.morphTargetCount > 0,
            measured: `${report.pieceCount} pieces, ${report.bodyVertices} verts, ${report.morphTargetCount} targets`,
            limit: ">= 2 pieces, > 0 verts/targets",
          },
          {
            name: "webgl2-zero-errors",
            passed: report.glErrorCount === 0 && report.litNonEmptyPixels > 0,
            measured: `glErrors=${report.glErrorCount}, litPixels=${report.litNonEmptyPixels}`,
            limit: "0 errors, > 0 lit pixels",
          },
          {
            name: "culling-zero-exact-fallbacks",
            passed: report.cullingExactFallbacks === 0,
            measured: String(report.cullingExactFallbacks),
            limit: "0",
          },
          {
            name: "lazy-getters-preserved",
            passed: report.lazyGettersPreserved === true,
            measured: String(report.lazyGettersPreserved),
            limit: "true",
          },
          {
            name: "vram-accounting-and-budget",
            passed:
              report.preparedMorphBytes === report.inventoryMorphBytes &&
              report.groupMorphBytes === report.inventoryMorphBytes &&
              report.preparedMorphBytes <= MAX_ARCHIVE_AND_VRAM_BYTES,
            measured: `prepared=${report.preparedMorphBytes}, group=${report.groupMorphBytes}, inventory=${report.inventoryMorphBytes}`,
            limit: `equal and <= ${MAX_ARCHIVE_AND_VRAM_BYTES} B`,
          },
          {
            name: "initial-gpu-parity",
            passed: report.maxInitialGpuError <= MAX_GPU_ERROR_M,
            measured: `${report.maxInitialGpuError} m`,
            limit: `<= ${MAX_GPU_ERROR_M} m`,
          },
          {
            name: "standalone-applyShape-parity",
            passed: report.maxPostApplyShapeGpuError <= MAX_GPU_ERROR_M,
            measured: `${report.maxPostApplyShapeGpuError} m`,
            limit: `<= ${MAX_GPU_ERROR_M} m`,
          },
          {
            name: "standalone-gpu-memory-invariance",
            passed:
              report.memoryGeometriesStepLast === report.memoryGeometriesStep0 &&
              report.memoryTexturesStepLast === report.memoryTexturesStep0,
            measured: `geom ${report.memoryGeometriesStep0}->${report.memoryGeometriesStepLast}, tex ${report.memoryTexturesStep0}->${report.memoryTexturesStepLast}`,
            limit: "invariant",
          },
          {
            name: "warm-playback-each-frame-ms",
            passed: report.applyPoseMaxMs <= MAX_FRAME_MS,
            measured: `max=${report.applyPoseMaxMs.toFixed(3)} ms, avg=${report.applyPoseAvgMs.toFixed(3)} ms`,
            limit: `each frame <= ${MAX_FRAME_MS} ms`,
          },
          {
            name: "standalone-applyShape-each-step-ms",
            passed: report.applyShapeAllStepsMaxMs <= MAX_FRAME_MS,
            measured: `allStepsMax=${report.applyShapeAllStepsMaxMs.toFixed(3)} ms, steadyMax=${report.applyShapeFrameMaxMs.toFixed(3)} ms, steadyAvg=${report.applyShapeFrameAvgMs.toFixed(3)} ms (cpuMax=${report.applyShapeCpuMaxMs.toFixed(3)}/avg=${report.applyShapeCpuAvgMs.toFixed(3)}, gpuSubmitMax=${report.applyShapeGpuSubmitMaxMs.toFixed(3)}/avg=${report.applyShapeGpuSubmitAvgMs.toFixed(3)}, firstStep=${report.applyShapeFirstStepMs.toFixed(3)})`,
            limit: `each step <= ${MAX_FRAME_MS} ms`,
          },
          {
            name: "parametric-neutral-identity",
            passed: p.neutralIdentityExact === true,
            measured: String(p.neutralIdentityExact),
            limit: "true (Object.is exact)",
          },
          {
            name: "parametric-meaningful-displacement",
            passed: p.maxDisplacementM > MIN_PARAMETRIC_DISPLACEMENT_M,
            measured: `${p.maxDisplacementM.toFixed(6)} m`,
            limit: `> ${MIN_PARAMETRIC_DISPLACEMENT_M} m`,
          },
          {
            name: "parametric-post-edit-gpu-parity",
            passed: p.postEditGpuError <= MAX_GPU_ERROR_M,
            measured: `${p.postEditGpuError} m`,
            limit: `<= ${MAX_GPU_ERROR_M} m`,
          },
          {
            name: "parametric-neutral-restore",
            passed:
              p.restoreIdentityExact === true &&
              p.restoreCpuMaxErrorM <= MAX_GPU_ERROR_M &&
              p.restoreGpuVsCpuErrorM <= MAX_GPU_ERROR_M &&
              p.restoreVsInitialGpuErrorM <= MAX_GPU_ERROR_M,
            measured: `identity=${p.restoreIdentityExact}, cpuErr=${p.restoreCpuMaxErrorM}, gpuVsCpu=${p.restoreGpuVsCpuErrorM}, gpuVsInit=${p.restoreVsInitialGpuErrorM}`,
            limit: `identity=true and all errors <= ${MAX_GPU_ERROR_M} m`,
          },
          {
            name: "parametric-gpu-memory-invariance",
            passed:
              p.memoryGeometriesStepLast === p.memoryGeometriesStep1 &&
              p.memoryTexturesStepLast === p.memoryTexturesStep1,
            measured: `geom ${p.memoryGeometriesStep1}->${p.memoryGeometriesStepLast}, tex ${p.memoryTexturesStep1}->${p.memoryTexturesStepLast}`,
            limit: "invariant",
          },
          {
            name: "parametric-evaluate-each-step-ms",
            passed: p.evaluateMaxMs <= MAX_FRAME_MS,
            measured: `max=${p.evaluateMaxMs.toFixed(3)} ms, avg=${p.evaluateAvgMs.toFixed(3)} ms`,
            limit: `each step <= ${MAX_FRAME_MS} ms`,
          },
          {
            name: "parametric-cpu-each-step-ms",
            passed: p.cpuAllStepsMaxMs <= MAX_FRAME_MS,
            measured: `allStepsMax=${p.cpuAllStepsMaxMs.toFixed(3)} ms, steadyMax=${p.cpuTotalMaxMs.toFixed(3)} ms, steadyAvg=${p.cpuTotalAvgMs.toFixed(3)} ms (applyShapeAllStepsMax=${p.applyShapeAllStepsMaxMs.toFixed(3)}, applyShapeSteadyMax=${p.applyShapeMaxMs.toFixed(3)}/avg=${p.applyShapeAvgMs.toFixed(3)})`,
            limit: `each step <= ${MAX_FRAME_MS} ms`,
          },
          {
            name: "parametric-end-to-end-each-step-ms",
            passed: p.allStepsEndToEndMaxMs <= MAX_FRAME_MS,
            measured: `allStepsMax=${p.allStepsEndToEndMaxMs.toFixed(3)} ms, steadyMax=${p.steadyEndToEndMaxMs.toFixed(3)} ms, steadyAvg=${p.steadyEndToEndAvgMs.toFixed(3)} ms (firstStep=${p.firstStepEndToEndMs.toFixed(3)}, gpuSubmitMax=${p.gpuSubmitMaxMs.toFixed(3)}/avg=${p.gpuSubmitAvgMs.toFixed(3)}, readback=${p.readbackMs.toFixed(3)})`,
            limit: `each step <= ${MAX_FRAME_MS} ms`,
          },
        ];

        const failures: readonly IGateResult[] = gates.filter(
          (gate: IGateResult): boolean => !gate.passed,
        );
        const output = {
          schemaVersion: 1,
          status: failures.length === 0 ? "pass" : "fail",
          scope: "warm-real-f1-webgl2-and-parametric-5154",
          spec: {
            revision: F1_REVISION,
            pose: F1_POSE,
            preparedSkinVersion: version,
            identity: resolved.identity,
            source: resolved.source,
            archivePath: resolved.archivePath,
          },
          report,
          gates,
        };
        console.log(JSON.stringify(output, null, 2));
        if (failures.length > 0) {
          console.error(
            `Real-F1 warm WebGL2 acceptance failed ${failures.length} gate(s): ${failures.map((f: IGateResult): string => f.name).join(", ")}`,
          );
          process.exitCode = 1;
        }
      } finally {
        await page.close();
      }
    } finally {
      await browser.close();
    }
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

main().catch((error: unknown): void => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exit(1);
});
