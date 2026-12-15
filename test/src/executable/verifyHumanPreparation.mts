import { createHash } from "node:crypto";
import type { Stats } from "node:fs";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import * as http from "node:http";
import { createRequire } from "node:module";
import * as net from "node:net";
import * as os from "node:os";
import * as path from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

/** Maximum steady-state real-time parameter-to-mesh edit frame duration (60 fps = 16.6 ms). */
const PARAMETRIC_MESH_MAX_MS: number = 16.6;

/** Minimum real vertex displacement required to prove changed fields deformed the mesh (5 mm). */
const MIN_PARAMETRIC_DISPLACEMENT_M: number = 0.005;

/** Number of consecutive changed-field parameter-to-mesh edit steps measured. */
const PARAMETRIC_EDIT_STEPS: number = 8;

/** Maximum wall-clock duration allowed for warm cached F1 load and decode (#5152). */
const WARM_MAX_MS: number = 2_000;

/** Maximum encoded F1 archive byte size allowed (#5152, 15 MiB). */
const ARCHIVE_MAX_BYTES: number = 15 * 1024 * 1024;

/** Minimum valid prepared skin archive byte size (8-byte prefix + 32-byte trailer). */
const ARCHIVE_MIN_BYTES: number = 40;

/** Decoder byte budget matching `loadHumanCaptureSkin` (1 GiB) so oversized archives still decode. */
const MAX_DECODE_BYTES: number = 1024 * 1024 * 1024;

/** Per-child preparation timeout (10 minutes, bounded well inside the 60-minute CI job). */
const PREPARE_TIMEOUT_MS: number = 10 * 60_000;

/** Auto-worker ceiling for LOD profiles, matching `runHumanSkinChild.ts`. */
const MAX_LOD_CONTACT_WORKERS: number = 4;

/** Real F1 specimen revision and capture matrix pose sharing the Campaign 6 body rig. */
const F1_REVISION: string = "f1";
const F1_POSE: string = "body-closeups";

/** Real Human package preparation entry relative to `packages/human`. */
const HUMAN_PREPARE_ENTRY: string = "src/executable/prepareHumanSkinArchive.ts";

/** Shim filename placed inside the isolated temp cache root for `createHumanSkinCachePlugin`. */
const CACHE_SHIM_ENTRY: string = "./prepareHumanSkinArchive.ts";

/** Structured stage line prefix emitted by `prepareHumanSkinArchive` on stderr. */
const STAGE_PREFIX: string = "human.skin.stage ";

/** Cap non-stage diagnostic stderr lines retained per child run. */
const MAX_STDERR_LINES: number = 64;

/** Opt-in preparation profiling switches isolated per child invocation. */
const PROFILE_ENV_KEYS: readonly string[] = [
  "AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE",
  "AUTOMOVIE_HUMAN_REALIZATION_PROFILE",
  "AUTOMOVIE_HUMAN_SKIN_PROFILE",
  "AUTOMOVIE_HUMAN_WORKER_PROFILE",
];

interface IEsbuildOnLoadArgs {
  readonly path: string;
}

interface IEsbuildOnLoadResult {
  readonly contents: string;
  readonly loader: "ts" | "tsx";
  readonly resolveDir: string;
}

interface IEsbuildPluginBuild {
  onLoad(
    options: { readonly filter: RegExp },
    callback: (
      args: IEsbuildOnLoadArgs,
    ) => Promise<IEsbuildOnLoadResult | undefined>,
  ): void;
}

interface IEsbuildPlugin {
  readonly name: string;
  setup(build: IEsbuildPluginBuild): void;
}

interface IEsbuildBuildResult {
  readonly outputFiles: readonly { readonly text: string }[];
}

interface IEsbuildModule {
  build(options: Record<string, unknown>): Promise<IEsbuildBuildResult>;
}

interface IHumanSkinPrepareSuccess {
  readonly success: true;
  readonly identity: string;
  readonly bytes: number;
}

interface IHumanSkinPrepareFailure {
  readonly success: false;
  readonly type: "build" | "run";
  readonly message: string;
}

type IHumanSkinPrepareOutcome =
  | IHumanSkinPrepareSuccess
  | IHumanSkinPrepareFailure;

interface IHumanSkinPreparationProps {
  readonly root: string;
  readonly entry: string;
  readonly spec: unknown;
  readonly output: string;
  readonly esbuild: IEsbuildModule;
  readonly timeoutMs: number;
  readonly workers?: number;
  readonly bundleCache?: Map<string, string>;
  readonly stderr?: (chunk: string) => void;
}

interface IHumanSkinPrepareRequest {
  readonly entry: string;
  readonly spec: unknown;
  readonly output: string;
}

interface IHumanSkinMemoryStore {
  read(key: string): Uint8Array | undefined;
  write(key: string, bytes: Uint8Array): void;
  delete(key: string): void;
  clear(): void;
}

interface IHumanSkinCacheServer {
  readonly middlewares: {
    use(
      route: string,
      handler: (req: http.IncomingMessage, res: http.ServerResponse) => void,
    ): void;
  };
}

interface IHumanSkinCachePlugin {
  configureServer(server: IHumanSkinCacheServer): void;
}

interface IHumanSkinCachePluginOptions {
  readonly skinArchives?: IHumanSkinMemoryStore;
  readonly modulePath?: string;
  readonly reuseBundles?: boolean;
  readonly bundleCache?: Map<string, string>;
  readonly stderr?: (chunk: string) => void;
  readonly prepareTimeoutMs?: number;
  readonly onPrepare?: (request: IHumanSkinPrepareRequest) => void;
  readonly prepare?: (
    request: IHumanSkinPrepareRequest,
  ) => Promise<IHumanSkinPrepareOutcome>;
}

interface IPreparedMeshBuffers {
  readonly positions?: Float32Array;
  readonly normals?: Float32Array;
  readonly indices?: Uint16Array | Uint32Array;
}

interface IDecodedMesh {
  readonly positions: readonly number[];
  readonly indices: readonly number[] | null;
  readonly targets?: readonly { readonly name: string }[];
  readonly contact?: { readonly pairs: readonly unknown[] };
}

interface IDecodedSkinPart {
  readonly name: string;
  readonly mesh: IDecodedMesh;
}

interface IDecodedSkinInstance {
  readonly stats: {
    readonly bindPreparations: number;
    readonly anatomyGenerations: number;
  };
  patch(patch: {
    readonly joints?: readonly {
      readonly bone: string;
      readonly flexion: number;
      readonly abduction: number;
      readonly twist: number;
    }[];
    readonly expressionWeights?: Readonly<Record<string, number>>;
  }): { readonly success: boolean };
  positions(): Float64Array;
  partPositions(name: string): Float64Array;
  dispose(): void;
}

interface IDecodedPreparedSkin {
  readonly stages: readonly unknown[];
  readonly coordinates: readonly number[];
  readonly bodyMesh: IDecodedMesh;
  readonly eyeMeshes: readonly IDecodedSkinPart[];
  readonly mouthMeshes: readonly IDecodedSkinPart[];
  instantiate(): IDecodedSkinInstance;
}

interface IExtractedPreparationProfiles {
  readonly constructionProfile: Record<string, unknown> | null;
  readonly realizationProfile: Record<string, unknown> | null;
  readonly skinProfile: Record<string, unknown> | null;
  readonly workerProfile: Record<string, unknown> | null;
  readonly stages: readonly Record<string, unknown>[];
}

interface IPreparationProfileDiagnostics {
  readonly constructionPresent: boolean;
  readonly realizationPresent: boolean;
  readonly skinPresent: boolean;
  readonly workerPresent: boolean;
  readonly complete: boolean;
  readonly missing: readonly string[];
  readonly summary: {
    readonly constructionStages: number;
    readonly constructionPhases: number;
    readonly constructionFamilies: number;
    readonly constructionPieces: number;
    readonly realizationTotalMs: number | null;
    readonly realizationPhases: number;
    readonly realizationFamilies: number;
    readonly realizationFaces: number | null;
    readonly realizationVertices: number | null;
    readonly realizationTriangles: number | null;
    readonly skinSubStages: number;
    readonly skinStages: number;
    readonly skinEncodeSubStages: number;
    readonly skinEncodeHashedBytes: number | null;
    readonly workerCount: number | null;
    readonly workerFitItems: number | null;
    readonly workerSampleItems: number | null;
    readonly workerSampleWaves: number | null;
    readonly workerInitBakeCalls: number | null;
    readonly workerClearBakeCalls: number | null;
    readonly workerPerWorkerEntries: number;
    readonly workerTruncated: boolean | null;
  };
}

interface IParametricMasterMesh {
  readonly positions: Float64Array | Float32Array | readonly number[];
  readonly normals: Float64Array | Float32Array | readonly number[];
  readonly indices: Uint32Array | Uint16Array | readonly number[];
  readonly coordinates: Float64Array | Float32Array | readonly number[];
  readonly owners: readonly string[];
  readonly targets?: readonly unknown[];
  readonly stationDomains?: unknown;
}

interface IParametricShapeFrame {
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly identity: boolean;
}

interface IParametricShapeEvaluator {
  readonly vertexCount: number;
  evaluate(request: {
    readonly nativeFields: unknown;
  }): IParametricShapeFrame;
}

interface IF1NativeCaliper {
  readonly depth: number;
  readonly breadth: number;
}

interface IF1NativeFields {
  readonly wall: Readonly<Record<string, IF1NativeCaliper>> & {
    readonly omphalionWall: IF1NativeCaliper;
  };
  readonly arm: Readonly<Record<string, IF1NativeCaliper>> & {
    readonly upperArm: IF1NativeCaliper;
  };
  readonly lengths: Readonly<Record<string, number>> & {
    readonly pelvisToThorax: number;
  };
}

interface IF1Assembly {
  readonly body: {
    readonly trunk: { readonly name: string; readonly knots: readonly number[] };
    readonly arm: { readonly name: string; readonly knots: readonly number[] };
    readonly leg: { readonly name: string; readonly knots: readonly number[] };
    readonly hand: { readonly name: string; readonly knots: readonly number[] };
    readonly breast: { readonly name: string; readonly knots: readonly number[] };
    readonly nose: { readonly name: string; readonly knots: readonly number[] };
  };
  readonly digits: readonly {
    readonly knuckle: boolean;
    readonly family: { readonly name: string; readonly knots: readonly number[] };
  }[];
}

interface IParameterToMeshMetrics {
  readonly ok: boolean;
  readonly steps: number;
  readonly calibrationMs: number | null;
  readonly prepareMs: number | null;
  readonly firstStepMs: number | null;
  readonly steadyAvgMs: number | null;
  readonly steadyMaxMs: number | null;
  readonly allStepsMaxMs: number | null;
  readonly maxDisplacementM: number | null;
  readonly changedVertexCount: number | null;
  readonly bodyVertices: number | null;
  readonly neutralIdentityExact: boolean | null;
  readonly restoreIdentityExact: boolean | null;
  readonly error: string | null;
}

interface IWorkspaceBridge {
  readonly createHumanSkinCachePlugin: (
    root: string,
    port: number,
    options?: IHumanSkinCachePluginOptions,
  ) => IHumanSkinCachePlugin;
  readonly createHumanSkinMemoryStore: (
    maximumBytes?: number,
  ) => IHumanSkinMemoryStore;
  readonly loadProductionEsbuild: (root: string) => IEsbuildModule;
  readonly resolveContactWorkerCount: (
    requested?: number,
    envValue?: string,
    parallelism?: number,
    maxAutoWorkers?: number,
  ) => number;
  readonly runHumanSkinPreparation: (
    props: IHumanSkinPreparationProps,
  ) => Promise<IHumanSkinPrepareOutcome>;
  readonly humanCaptureSkinOptions: (pose: string) => Record<string, unknown>;
  readonly f1SpecimenDigest: () => string;
  readonly serializeHumanMasterLodProfile: (
    profile: unknown,
  ) => Record<string, unknown>;
  readonly extractHumanPreparationProfiles: (
    stages: readonly Record<string, unknown>[],
  ) => IExtractedPreparationProfiles;
  readonly inspectHumanPreparationProfiles: (
    constructionProfile: unknown,
    realizationProfile: unknown,
    skinProfile: unknown,
    expectedArchiveBytes?: number | null,
    workerProfile?: unknown,
    expectedWorkerCount?: number | null,
  ) => IPreparationProfileDiagnostics;
  readonly AutoMovieHumanF1: {
    assemble(): IF1Assembly;
    masterLod(): unknown;
  };
  readonly AutoMovieHumanF1NativeCalibration: {
    reference(
      assembly: IF1Assembly,
      originals: ReadonlyMap<string, unknown>,
    ): IF1NativeFields;
  };
  readonly humanConicLoftPart: (
    family: { readonly name: string; readonly knots: readonly number[] },
    stations: number[],
  ) => unknown;
  readonly AutoMovieHumanParametricShape: {
    masterFromPreparedSkin(skin: IDecodedPreparedSkin): IParametricMasterMesh;
    prepare(input: {
      readonly master: IParametricMasterMesh;
      readonly native: {
        readonly original: IF1Assembly;
        readonly zero: IF1NativeFields;
      };
    }): IParametricShapeEvaluator;
  };
  readonly readPreparedMeshBuffers: (
    mesh: IDecodedMesh,
  ) => IPreparedMeshBuffers | undefined;
  readonly AutoMovieHumanPreparedSkin: {
    readonly version: number;
    specIdentity(spec: Record<string, unknown>): string;
    decode(
      bytes: Uint8Array,
      identity: string,
      maximumBytes: number,
    ): IDecodedPreparedSkin;
  };
}

interface IHttpReply {
  readonly status: number;
  readonly headers: http.IncomingHttpHeaders;
  readonly body: Buffer;
}

interface ILoopbackServer {
  readonly port: number;
  request(
    method: "GET" | "POST",
    target: string,
    options?: {
      readonly headers?: Readonly<Record<string, string>>;
      readonly body?: string;
    },
  ): Promise<IHttpReply>;
  close(): Promise<void>;
}

interface IStageCollector {
  onStderr(chunk: string): void;
  flush(): void;
  readonly stages: Record<string, unknown>[];
  readonly stderrLines: string[];
}

interface ISkinMetrics {
  readonly bodyVertices: number;
  readonly bodyTriangles: number;
  readonly morphTargetCount: number;
  readonly contactTargetCount: number;
  readonly contactPairCount: number;
  readonly eyePartCount: number;
  readonly mouthPartCount: number;
  readonly coordinateCount: number;
  readonly unboxedPositions: boolean;
  readonly unboxedNormals: boolean;
  readonly unboxedIndices: boolean;
  readonly unboxedParts: boolean;
  readonly lazyGettersPreserved: boolean;
}

interface IPosedReference {
  readonly body: Float64Array;
  readonly parts: Readonly<Record<string, Float64Array>>;
}

interface ISkinInspection {
  readonly metrics: ISkinMetrics;
  readonly posedPositions: IPosedReference | null;
  readonly issues: string[];
}

interface IColdMetrics {
  readonly ok: boolean;
  readonly source: string | null;
  readonly prepareInvocations: number;
  readonly resolvedWorkers: number;
  readonly hashMs: number | null;
  readonly lookupMissMs: number | null;
  readonly prepareHostMs: number | null;
  readonly downloadMs: number | null;
  readonly decodeMs: number | null;
  readonly totalMs: number | null;
  readonly diskCacheMatchesHttp: boolean | null;
  readonly stages: readonly Record<string, unknown>[];
  readonly stderrLines: readonly string[];
  readonly error: string | null;
}

interface IWarmLoadMetrics {
  readonly ok: boolean;
  readonly hashMs: number | null;
  readonly downloadMs: number | null;
  readonly decodeMs: number | null;
  readonly totalMs: number | null;
  readonly bytesMatchCold: boolean | null;
  readonly error: string | null;
}

interface IDeterminismRun {
  readonly workers: number;
  readonly source: "cold-cache-host" | "runHumanSkinPreparation";
  readonly ok: boolean;
  readonly identityMatch: boolean;
  readonly bytes: number | null;
  readonly sha256: string | null;
  readonly payloadTrailerSha256: string | null;
  readonly elapsedMs: number | null;
  readonly stages: readonly Record<string, unknown>[];
  readonly stderrLines: readonly string[];
  readonly error: string | null;
}

interface IDeterminismMismatch {
  readonly baselineLabel: string;
  readonly candidateLabel: string;
  readonly baselineBytes: number;
  readonly candidateBytes: number;
  readonly baselineSha256: string;
  readonly candidateSha256: string;
  readonly firstDiffByteOffset: number | null;
  readonly baselineByteHex: string | null;
  readonly candidateByteHex: string | null;
}

interface IGateResult {
  readonly name: string;
  readonly passed: boolean;
  readonly measured: string;
  readonly limit: string;
  readonly detail: string | null;
}

interface IVerificationReport {
  readonly schemaVersion: 1;
  readonly status: "pass" | "fail";
  readonly scope: "cpu-preparation-and-archive-only";
  readonly environment: {
    readonly platform: NodeJS.Platform;
    readonly arch: string;
    readonly nodeVersion: string;
    readonly availableParallelism: number;
    readonly resolvedAutoWorkers: number;
    readonly nodeOptions: string | null;
    readonly tempRootKind: "RUNNER_TEMP" | "os.tmpdir";
  };
  readonly spec: {
    readonly revision: string;
    readonly pose: string;
    readonly preparedSkinVersion: number;
    readonly identity: string;
    readonly specimenDigest: string;
  };
  readonly limits: {
    readonly parameterToMeshMaxMs: number;
    readonly warmMaxMs: number;
    readonly archiveMaxBytes: number;
  };
  readonly parameterToMesh: IParameterToMeshMetrics;
  readonly cold: IColdMetrics;
  readonly warm: {
    readonly prepareInvocations: number;
    readonly prepareEndpointShortCircuitHit: boolean | null;
    readonly disk: IWarmLoadMetrics;
    readonly memory: IWarmLoadMetrics;
  };
  readonly archive: {
    readonly source: "cold" | "parity-fallback" | null;
    readonly bytes: number | null;
    readonly mib: number | null;
    readonly sha256: string | null;
    readonly payloadTrailerSha256: string | null;
    readonly exportedArchivePath: string | null;
    readonly skinMetrics: ISkinMetrics | null;
  };
  readonly determinism: {
    readonly workerCounts: readonly number[];
    readonly runs: readonly IDeterminismRun[];
    readonly allByteIdentical: boolean;
    readonly allSha256Identical: boolean;
    readonly mismatches: readonly IDeterminismMismatch[];
  };
  readonly constructionProfile: Record<string, unknown> | null;
  readonly realizationProfile: Record<string, unknown> | null;
  readonly skinProfile: Record<string, unknown> | null;
  readonly workerProfile: Record<string, unknown> | null;
  readonly profileDiagnostics: IPreparationProfileDiagnostics;
  readonly integrityIssues: readonly string[];
  readonly gates: readonly IGateResult[];
  readonly failures: readonly string[];
  readonly totalElapsedMs: number;
}

/** Round milliseconds to two decimals for readable structured telemetry. */
function roundMs(ms: number): number {
  return Math.round(ms * 100) / 100;
}

/** Round MiB to three decimals for readable structured telemetry. */
function bytesToMiB(bytes: number): number {
  return Math.round((bytes / (1024 * 1024)) * 1000) / 1000;
}

/** Compute lowercase hex SHA-256 of an archive buffer. */
function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/** Extract the 32-byte trailer digest stored at the end of a skin archive. */
function archiveTrailerSha256(bytes: Uint8Array): string | null {
  if (bytes.byteLength < ARCHIVE_MIN_BYTES) return null;
  return Buffer.from(
    bytes.buffer,
    bytes.byteOffset + bytes.byteLength - 32,
    32,
  ).toString("hex");
}

/** Format any thrown value as a single diagnostic message. */
function errorMessage(error: unknown): string {
  return error instanceof Error ? error.stack ?? error.message : String(error);
}

/**
 * Run `fn` with all opt-in preparation profiling environment variables cleared
 * except explicit `overrides`, restoring every original value in `finally` so
 * pre-existing parent environment switches never leak into `cold-w4` or
 * unintended parity runs.
 */
async function withProfileEnv<T>(
  overrides: Readonly<Record<string, string | undefined>>,
  fn: () => Promise<T>,
): Promise<T> {
  const saved: Map<string, string | undefined> = new Map<
    string,
    string | undefined
  >();
  for (const key of PROFILE_ENV_KEYS) {
    saved.set(key, process.env[key]);
    delete process.env[key];
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) process.env[key] = value;
  }
  try {
    return await fn();
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

/** Locate the first byte offset where two archive buffers diverge. */
function compareArchiveBytes(
  baselineLabel: string,
  baseline: Buffer,
  baselineSha256: string,
  candidateLabel: string,
  candidate: Buffer,
  candidateSha256: string,
): IDeterminismMismatch | null {
  if (baseline.equals(candidate) && baselineSha256 === candidateSha256)
    return null;
  const limit: number = Math.min(baseline.byteLength, candidate.byteLength);
  let diffOffset: number | null = null;
  for (let i: number = 0; i < limit; ++i) {
    if (baseline[i] !== candidate[i]) {
      diffOffset = i;
      break;
    }
  }
  if (diffOffset === null && baseline.byteLength !== candidate.byteLength)
    diffOffset = limit;
  const baselineByte: number | undefined =
    diffOffset !== null && diffOffset < baseline.byteLength
      ? baseline[diffOffset]
      : undefined;
  const candidateByte: number | undefined =
    diffOffset !== null && diffOffset < candidate.byteLength
      ? candidate[diffOffset]
      : undefined;
  return {
    baselineLabel,
    candidateLabel,
    baselineBytes: baseline.byteLength,
    candidateBytes: candidate.byteLength,
    baselineSha256,
    candidateSha256,
    firstDiffByteOffset: diffOffset,
    baselineByteHex:
      baselineByte === undefined
        ? null
        : `0x${baselineByte.toString(16).padStart(2, "0")}`,
    candidateByteHex:
      candidateByte === undefined
        ? null
        : `0x${candidateByte.toString(16).padStart(2, "0")}`,
  };
}

/**
 * Bind `__dirname` to each workspace source module's real folder without
 * rewriting string literals such as `__filename` in `runHumanSkinPreparation`.
 */
function createPackageLocationPlugin(): IEsbuildPlugin {
  return {
    name: "package-location",
    setup(setup: IEsbuildPluginBuild): void {
      setup.onLoad(
        { filter: /[\\/]packages[\\/].*\.tsx?$/u },
        async (
          args: IEsbuildOnLoadArgs,
        ): Promise<IEsbuildOnLoadResult | undefined> => {
          if (args.path.split(/[\\/]/u).includes("node_modules"))
            return undefined;
          const source: string = await readFile(args.path, "utf8");
          if (!/\b__dirname\b/u.test(source)) return undefined;
          return {
            contents: `const __dirname: string = ${JSON.stringify(path.dirname(args.path))};\n${source}`,
            loader: args.path.endsWith(".tsx") ? "tsx" : "ts",
            resolveDir: path.dirname(args.path),
          };
        },
      );
    },
  };
}

/**
 * Bundle the real workspace CLI preparation host and F1 modules into an
 * isolated CJS bridge under `workDir` so Node 22 `--experimental-strip-types`
 * runs directly from workspace source without a prior `pnpm build`.
 */
async function loadWorkspaceBridge(
  repoRoot: string,
  testRoot: string,
  workDir: string,
): Promise<IWorkspaceBridge> {
  const testRequire: NodeJS.Require = createRequire(
    path.join(testRoot, "package.json"),
  );
  const testEsbuild: IEsbuildModule = testRequire("esbuild") as IEsbuildModule;
  const bridgeSource: string = [
    `export { createHumanSkinCachePlugin } from "./packages/host/src/internal/page/createHumanSkinCachePlugin";`,
    `export { createHumanSkinMemoryStore } from "./packages/host/src/internal/page/createHumanSkinMemoryStore";`,
    `export { loadProductionEsbuild } from "./packages/host/src/internal/page/loadProductionEsbuild";`,
    `export { resolveContactWorkerCount } from "./packages/host/src/internal/page/resolveContactWorkerCount";`,
    `export { runHumanSkinPreparation } from "./packages/host/src/internal/page/runHumanSkinPreparation";`,
    `export { humanCaptureSkinOptions } from "./packages/human/src/capture/humanCaptureSkinOptions";`,
    `export { f1SpecimenDigest } from "./packages/human/src/executable/f1SpecimenDigest";`,
    `export { serializeHumanMasterLodProfile } from "./packages/human/src/executable/serializeHumanMasterLodProfile";`,
    `export { extractHumanPreparationProfiles } from "./packages/human/src/generation/extractHumanPreparationProfiles";`,
    `export { inspectHumanPreparationProfiles } from "./packages/human/src/generation/inspectHumanPreparationProfiles";`,
    `export { AutoMovieHumanF1 } from "./packages/human/src/generation/AutoMovieHumanF1";`,
    `export { AutoMovieHumanF1NativeCalibration } from "./packages/human/src/generation/AutoMovieHumanF1NativeCalibration";`,
    `export { humanConicLoftPart } from "./packages/human/src/internal/conic/conic-loft/humanConicLoftPart";`,
    `export { readPreparedMeshBuffers } from "./packages/human/src/internal/skin-rig/archive/readPreparedMeshBuffers";`,
    `export { AutoMovieHumanParametricShape } from "./packages/human/src/skeleton/AutoMovieHumanParametricShape";`,
    `export { AutoMovieHumanPreparedSkin } from "./packages/human/src/skeleton/AutoMovieHumanPreparedSkin";`,
    ``,
  ].join("\n");
  const built: IEsbuildBuildResult = await testEsbuild.build({
    absWorkingDir: repoRoot,
    stdin: {
      contents: bridgeSource,
      resolveDir: repoRoot,
      loader: "ts",
      sourcefile: "verify-human-preparation-bridge.ts",
    },
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node22",
    write: false,
    logLevel: "silent",
    external: ["esbuild"],
    plugins: [createPackageLocationPlugin()],
  });
  const bridgeFile: string = path.join(workDir, "workspace-bridge.cjs");
  await writeFile(bridgeFile, built.outputFiles[0]!.text, "utf8");
  const loadBridge: NodeJS.Require = createRequire(bridgeFile);
  return loadBridge(bridgeFile) as IWorkspaceBridge;
}

interface ICacheRoute {
  readonly prefix: string;
  readonly handle: (
    req: http.IncomingMessage,
    res: http.ServerResponse,
  ) => void;
}

/**
 * Mount `createHumanSkinCachePlugin` on a real `127.0.0.1` loopback HTTP
 * server using the same Connect prefix dispatch as Vite's dev server.
 */
async function startCacheServer(
  bridge: IWorkspaceBridge,
  cacheRoot: string,
  options: IHumanSkinCachePluginOptions,
): Promise<ILoopbackServer> {
  const routes: ICacheRoute[] = [];
  const server: http.Server = http.createServer(
    (req: http.IncomingMessage, res: http.ServerResponse): void => {
      const url: string = req.url ?? "/";
      const route: ICacheRoute | undefined = routes.find(
        ({ prefix }: ICacheRoute): boolean => {
          if (!url.toLowerCase().startsWith(prefix.toLowerCase())) return false;
          if (url.length === prefix.length) return true;
          const terminator: string = url[prefix.length]!;
          return terminator === "/" || terminator === "." || terminator === "?";
        },
      );
      if (route === undefined) {
        res.statusCode = 404;
        res.end();
        return;
      }
      req.url = url.slice(route.prefix.length) || "/";
      route.handle(req, res);
    },
  );
  await new Promise<void>(
    (resolve: () => void, reject: (error: unknown) => void): void => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", (): void => {
        server.off("error", reject);
        resolve();
      });
    },
  );
  const address: net.AddressInfo = server.address() as net.AddressInfo;
  const port: number = address.port;
  bridge.createHumanSkinCachePlugin(cacheRoot, port, options).configureServer({
    middlewares: {
      use: (
        route: string,
        handle: (req: http.IncomingMessage, res: http.ServerResponse) => void,
      ): void => {
        routes.push({ prefix: route, handle });
      },
    },
  });

  async function request(
    method: "GET" | "POST",
    target: string,
    reqOptions?: {
      readonly headers?: Readonly<Record<string, string>>;
      readonly body?: string;
    },
  ): Promise<IHttpReply> {
    const bodyBuffer: Buffer | undefined =
      reqOptions?.body === undefined
        ? undefined
        : Buffer.from(reqOptions.body, "utf8");
    const headers: Record<string, string | number> = {
      host: `127.0.0.1:${port}`,
      "sec-fetch-site": "same-origin",
      connection: "close",
      ...(method === "POST" ? { origin: `http://127.0.0.1:${port}` } : {}),
      ...(bodyBuffer === undefined
        ? {}
        : { "content-length": bodyBuffer.byteLength }),
      ...reqOptions?.headers,
    };
    return await new Promise<IHttpReply>(
      (
        resolve: (reply: IHttpReply) => void,
        reject: (error: unknown) => void,
      ): void => {
        const req: http.ClientRequest = http.request(
          {
            host: "127.0.0.1",
            port,
            method,
            path: target,
            headers,
          },
          (res: http.IncomingMessage): void => {
            const chunks: Buffer[] = [];
            res.on("data", (chunk: Buffer): void => {
              chunks.push(chunk);
            });
            res.on("end", (): void => {
              resolve({
                status: res.statusCode ?? 0,
                headers: res.headers,
                body: Buffer.concat(chunks),
              });
            });
            res.on("error", reject);
          },
        );
        req.on("error", reject);
        if (bodyBuffer !== undefined) req.write(bodyBuffer);
        req.end();
      },
    );
  }

  async function close(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      server.close((): void => resolve());
      server.closeAllConnections?.();
    });
  }

  return { port, request, close };
}

/** Collect `human.skin.stage` telemetry from child stderr while streaming live progress. */
function createStageCollector(label: string): IStageCollector {
  const stages: Record<string, unknown>[] = [];
  const stderrLines: string[] = [];
  let pending: string = "";

  function handleLine(rawLine: string): void {
    const line: string = rawLine.endsWith("\r")
      ? rawLine.slice(0, -1)
      : rawLine;
    if (line.length === 0) return;
    process.stderr.write(`[${label}] ${line}\n`);
    if (line.startsWith(STAGE_PREFIX)) {
      try {
        const parsed: unknown = JSON.parse(line.slice(STAGE_PREFIX.length));
        if (
          typeof parsed === "object" &&
          parsed !== null &&
          !Array.isArray(parsed)
        ) {
          stages.push(parsed as Record<string, unknown>);
          return;
        }
      } catch {
        // Keep malformed lines in `stderrLines` for failure diagnostics.
      }
    }
    if (stderrLines.length >= MAX_STDERR_LINES) stderrLines.shift();
    stderrLines.push(line);
  }

  function onStderr(chunk: string): void {
    pending += chunk;
    let newline: number = pending.indexOf("\n");
    while (newline !== -1) {
      handleLine(pending.slice(0, newline));
      pending = pending.slice(newline + 1);
      newline = pending.indexOf("\n");
    }
  }

  function flush(): void {
    if (pending.length > 0) {
      handleLine(pending);
      pending = "";
    }
  }

  return { onStderr, flush, stages, stderrLines };
}

/** Verify decoded archive structure, unboxed buffers on all parts, lazy-getter retention, and CPU posing parity. */
function inspectDecodedSkin(
  bridge: IWorkspaceBridge,
  label: string,
  skin: IDecodedPreparedSkin,
  referencePositions?: IPosedReference | null,
): ISkinInspection {
  const issues: string[] = [];
  if (skin.stages.length !== 0)
    issues.push(
      `${label}: expected decoded skin.stages.length === 0, got ${skin.stages.length}`,
    );
  const checkMeshBuffers = (
    partLabel: string,
    mesh: IDecodedMesh,
  ): {
    readonly positions: boolean;
    readonly normals: boolean;
    readonly indices: boolean;
    readonly buffers: IPreparedMeshBuffers | undefined;
  } => {
    const buffers: IPreparedMeshBuffers | undefined =
      bridge.readPreparedMeshBuffers(mesh);
    const positions: boolean = buffers?.positions instanceof Float32Array;
    const normals: boolean = buffers?.normals instanceof Float32Array;
    const indices: boolean =
      buffers?.indices instanceof Uint16Array ||
      buffers?.indices instanceof Uint32Array;
    if (!positions)
      issues.push(
        `${label}: decoded ${partLabel} missing unboxed Float32 positions`,
      );
    if (!normals)
      issues.push(
        `${label}: decoded ${partLabel} missing unboxed Float32 normals`,
      );
    if (!indices)
      issues.push(
        `${label}: decoded ${partLabel} missing unboxed typed indices`,
      );
    return { positions, normals, indices, buffers };
  };

  const bodyCheck = checkMeshBuffers("bodyMesh", skin.bodyMesh);
  const unboxedPositions: boolean = bodyCheck.positions;
  const unboxedNormals: boolean = bodyCheck.normals;
  const unboxedIndices: boolean = bodyCheck.indices;
  let unboxedParts: boolean = true;
  for (const eye of skin.eyeMeshes) {
    const check = checkMeshBuffers(`eyeMesh(${eye.name})`, eye.mesh);
    if (!check.positions || !check.normals || !check.indices)
      unboxedParts = false;
  }
  for (const part of skin.mouthMeshes) {
    const check = checkMeshBuffers(`mouthMesh(${part.name})`, part.mesh);
    if (!check.positions || !check.normals || !check.indices)
      unboxedParts = false;
  }

  const positionCount: number =
    bodyCheck.buffers?.positions?.length ?? skin.bodyMesh.positions.length;
  const indexCount: number =
    bodyCheck.buffers?.indices?.length ?? skin.bodyMesh.indices?.length ?? 0;
  const bodyVertices: number = positionCount / 3;
  const bodyTriangles: number = indexCount / 3;
  const targets: readonly { readonly name: string }[] =
    skin.bodyMesh.targets ?? [];
  const contactTargetCount: number = targets.filter(
    (target: { readonly name: string }): boolean =>
      target.name.startsWith("contact."),
  ).length;
  const contactPairCount: number = skin.bodyMesh.contact?.pairs.length ?? 0;

  if (bodyVertices <= 0 || !Number.isInteger(bodyVertices))
    issues.push(`${label}: invalid body vertex count ${bodyVertices}`);
  if (bodyTriangles <= 0 || !Number.isInteger(bodyTriangles))
    issues.push(`${label}: invalid body triangle count ${bodyTriangles}`);
  if (contactTargetCount === 0)
    issues.push(`${label}: expected baked contact.* morph targets on F1`);
  if (contactPairCount === 0)
    issues.push(`${label}: expected contact pairs on F1`);

  const compareArray = (
    partLabel: string,
    actual: Float64Array,
    expected: Float64Array | undefined,
  ): void => {
    if (expected === undefined) return;
    if (expected.length !== actual.length) {
      issues.push(
        `${label}: ${partLabel} position count ${actual.length} !== cold ${expected.length}`,
      );
      return;
    }
    for (let i: number = 0; i < actual.length; ++i) {
      if (!Object.is(actual[i], expected[i])) {
        issues.push(
          `${label}: ${partLabel} position mismatch at index ${i} (${actual[i]} vs ${expected[i]})`,
        );
        return;
      }
    }
  };

  let posedPositions: IPosedReference | null = null;
  const mouthNames: Set<string> = new Set(
    skin.mouthMeshes.map((part: IDecodedSkinPart): string => part.name),
  );
  const instance: IDecodedSkinInstance = skin.instantiate();
  try {
    const update: { readonly success: boolean } = instance.patch({
      joints: [{ bone: "leftLowerArm", flexion: 60, abduction: 0, twist: 0 }],
      expressionWeights: { jawOpen: 0.4, tongueOut: 0.5 },
    });
    if (!update.success)
      issues.push(`${label}: CPU skin instance.patch returned success=false`);
    if (instance.stats.bindPreparations !== 0)
      issues.push(
        `${label}: expected bindPreparations === 0, got ${instance.stats.bindPreparations}`,
      );
    if (instance.stats.anatomyGenerations !== 0)
      issues.push(
        `${label}: expected anatomyGenerations === 0, got ${instance.stats.anatomyGenerations}`,
      );
    const livePositions: Float64Array = instance.positions();
    const bodySnapshot: Float64Array | null =
      livePositions.length === positionCount
        ? Float64Array.from(livePositions)
        : null;
    if (bodySnapshot === null) {
      issues.push(
        `${label}: posed positions length ${livePositions.length} !== ${positionCount}`,
      );
    } else {
      compareArray("body", bodySnapshot, referencePositions?.body);
    }
    const parts: Record<string, Float64Array> = {};
    for (const partName of ["mouth.tongue", "mouth.teeth.lower"]) {
      if (!mouthNames.has(partName)) continue;
      const partLive: Float64Array = Float64Array.from(
        instance.partPositions(partName),
      );
      parts[`jaw:${partName}`] = partLive;
      compareArray(
        `jaw:${partName}`,
        partLive,
        referencePositions?.parts[`jaw:${partName}`],
      );
    }
    // Exercise consonant visemes on tongue contact/strain deformation as well.
    const visemeUpdate: { readonly success: boolean } = instance.patch({
      expressionWeights: {
        jawOpen: 0.25,
        viseme_DD: 0.7,
        viseme_kk: 0.5,
        viseme_TH: 0.6,
      },
    });
    if (!visemeUpdate.success)
      issues.push(`${label}: consonant viseme instance.patch returned success=false`);
    if (mouthNames.has("mouth.tongue")) {
      const tongueViseme: Float64Array = Float64Array.from(
        instance.partPositions("mouth.tongue"),
      );
      parts["viseme:mouth.tongue"] = tongueViseme;
      compareArray(
        "viseme:mouth.tongue",
        tongueViseme,
        referencePositions?.parts["viseme:mouth.tongue"],
      );
    }
    if (bodySnapshot !== null) {
      posedPositions = { body: bodySnapshot, parts };
    }
  } finally {
    instance.dispose();
  }

  // Confirm CPU posing never materialized boxed number[] arrays on decoded meshes.
  const lazyGetterActive = (mesh: IDecodedMesh): boolean =>
    typeof Object.getOwnPropertyDescriptor(mesh, "positions")?.get ===
    "function";
  let lazyGettersPreserved: boolean = lazyGetterActive(skin.bodyMesh);
  if (!lazyGettersPreserved)
    issues.push(
      `${label}: bodyMesh lazy positions getter was materialized during CPU posing`,
    );
  for (const eye of skin.eyeMeshes) {
    if (!lazyGetterActive(eye.mesh)) {
      lazyGettersPreserved = false;
      issues.push(
        `${label}: eyeMesh(${eye.name}) lazy positions getter was materialized during CPU posing`,
      );
    }
  }
  for (const part of skin.mouthMeshes) {
    if (!lazyGetterActive(part.mesh)) {
      lazyGettersPreserved = false;
      issues.push(
        `${label}: mouthMesh(${part.name}) lazy positions getter was materialized during CPU posing`,
      );
    }
  }

  return {
    metrics: {
      bodyVertices,
      bodyTriangles,
      morphTargetCount: targets.length,
      contactTargetCount,
      contactPairCount,
      eyePartCount: skin.eyeMeshes.length,
      mouthPartCount: skin.mouthMeshes.length,
      coordinateCount: skin.coordinates.length,
      unboxedPositions,
      unboxedNormals,
      unboxedIndices,
      unboxedParts,
      lazyGettersPreserved,
    },
    posedPositions,
    issues,
  };
}

/**
 * Measure pure parameter-to-mesh real-time evaluation (Mode A + port-band blend
 * + area-weighted normals) over actual changed `IAutoMovieHumanF1NativeLaw.IFields`
 * without conflating full rig preparation, skeleton synchronization, morph
 * delta transfer, or cold archive encoding.
 */
function measureParameterToMesh(
  bridge: IWorkspaceBridge,
  skin: IDecodedPreparedSkin | null,
): IParameterToMeshMetrics {
  if (skin === null) {
    return {
      ok: false,
      steps: PARAMETRIC_EDIT_STEPS,
      calibrationMs: null,
      prepareMs: null,
      firstStepMs: null,
      steadyAvgMs: null,
      steadyMaxMs: null,
      allStepsMaxMs: null,
      maxDisplacementM: null,
      changedVertexCount: null,
      bodyVertices: null,
      neutralIdentityExact: null,
      restoreIdentityExact: null,
      error: "decoded master skin unavailable for parameter-to-mesh measurement",
    };
  }
  try {
    const calStart: number = performance.now();
    const originalAssembly: IF1Assembly = bridge.AutoMovieHumanF1.assemble();
    const calibrationOriginals: Map<string, unknown> = new Map<
      string,
      unknown
    >();
    function registerFamily(family: {
      readonly name: string;
      readonly knots: readonly number[];
    }): void {
      calibrationOriginals.set(
        family.name,
        bridge.humanConicLoftPart(family, [...family.knots]),
      );
    }
    registerFamily(originalAssembly.body.trunk);
    registerFamily(originalAssembly.body.arm);
    registerFamily(originalAssembly.body.leg);
    registerFamily(originalAssembly.body.hand);
    registerFamily(originalAssembly.body.breast);
    registerFamily(originalAssembly.body.nose);
    for (const digit of originalAssembly.digits) {
      if (digit.knuckle) registerFamily(digit.family);
    }
    const zeroFields: IF1NativeFields =
      bridge.AutoMovieHumanF1NativeCalibration.reference(
        originalAssembly,
        calibrationOriginals,
      );
    const fullMaster: IParametricMasterMesh =
      bridge.AutoMovieHumanParametricShape.masterFromPreparedSkin(skin);
    // Keep parameter-to-mesh strictly separated from rigging and morph-target
    // transfer: omit `targets` and `skeleton` so only rest mesh evaluation runs.
    const meshOnlyMaster: IParametricMasterMesh = {
      positions: fullMaster.positions,
      normals: fullMaster.normals,
      indices: fullMaster.indices,
      coordinates: fullMaster.coordinates,
      owners: fullMaster.owners,
      ...(fullMaster.stationDomains === undefined
        ? {}
        : { stationDomains: fullMaster.stationDomains }),
    };
    const calibrationMs: number = roundMs(performance.now() - calStart);

    const prepStart: number = performance.now();
    const evaluator: IParametricShapeEvaluator =
      bridge.AutoMovieHumanParametricShape.prepare({
        master: meshOnlyMaster,
        native: {
          original: originalAssembly,
          zero: zeroFields,
        },
      });
    const prepareMs: number = roundMs(performance.now() - prepStart);

    const basePositions: Float64Array = Float64Array.from(
      meshOnlyMaster.positions,
    );
    const positionCount: number = basePositions.length;
    const bodyVertices: number = evaluator.vertexCount;

    function isBitIdentical(actual: Float64Array): boolean {
      if (actual.length !== positionCount) return false;
      for (let i: number = 0; i < positionCount; ++i) {
        if (!Object.is(actual[i], basePositions[i])) return false;
      }
      return true;
    }

    const neutralFrame: IParametricShapeFrame = evaluator.evaluate({
      nativeFields: zeroFields,
    });
    const neutralIdentityExact: boolean =
      neutralFrame.identity && isBitIdentical(neutralFrame.positions);

    const stepDurations: number[] = [];
    let maxDisplacementM: number = 0;
    let changedVertexCount: number = 0;
    for (let step: number = 1; step <= PARAMETRIC_EDIT_STEPS; ++step) {
      const fraction: number = step / PARAMETRIC_EDIT_STEPS;
      const editedFields: IF1NativeFields = {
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
      const stepStart: number = performance.now();
      const frame: IParametricShapeFrame = evaluator.evaluate({
        nativeFields: editedFields,
      });
      const stepMs: number = performance.now() - stepStart;
      stepDurations.push(stepMs);
      if (
        frame.positions.length !== positionCount ||
        frame.normals.length !== positionCount
      ) {
        throw new Error(
          `parameter-to-mesh step ${step} returned buffer length mismatch (${frame.positions.length}/${frame.normals.length} vs ${positionCount})`,
        );
      }
      let stepChanged: number = 0;
      for (let v: number = 0; v < bodyVertices; ++v) {
        const idx: number = 3 * v;
        const px: number = frame.positions[idx]!;
        const py: number = frame.positions[idx + 1]!;
        const pz: number = frame.positions[idx + 2]!;
        const nx: number = frame.normals[idx]!;
        const ny: number = frame.normals[idx + 1]!;
        const nz: number = frame.normals[idx + 2]!;
        if (
          !Number.isFinite(px) ||
          !Number.isFinite(py) ||
          !Number.isFinite(pz) ||
          !Number.isFinite(nx) ||
          !Number.isFinite(ny) ||
          !Number.isFinite(nz)
        ) {
          throw new Error(
            `parameter-to-mesh step ${step} emitted non-finite vertex or normal at index ${v}`,
          );
        }
        const dx: number = px - basePositions[idx]!;
        const dy: number = py - basePositions[idx + 1]!;
        const dz: number = pz - basePositions[idx + 2]!;
        const dist: number = Math.hypot(dx, dy, dz);
        if (dist > 0) ++stepChanged;
        if (dist > maxDisplacementM) maxDisplacementM = dist;
      }
      if (step === PARAMETRIC_EDIT_STEPS) changedVertexCount = stepChanged;
    }

    const restoreFrame: IParametricShapeFrame = evaluator.evaluate({
      nativeFields: zeroFields,
    });
    const restoreIdentityExact: boolean =
      restoreFrame.identity && isBitIdentical(restoreFrame.positions);

    const firstStepMs: number = roundMs(stepDurations[0]!);
    const steadySteps: readonly number[] =
      stepDurations.length > 1 ? stepDurations.slice(1) : stepDurations;
    const steadySum: number = steadySteps.reduce(
      (acc: number, ms: number): number => acc + ms,
      0,
    );
    const steadyAvgMs: number = roundMs(steadySum / steadySteps.length);
    const steadyMaxMs: number = roundMs(Math.max(...steadySteps));
    const allStepsMaxMs: number = roundMs(Math.max(...stepDurations));
    const roundedDisplacementM: number =
      Math.round(maxDisplacementM * 1_000_000) / 1_000_000;

    return {
      ok: true,
      steps: PARAMETRIC_EDIT_STEPS,
      calibrationMs,
      prepareMs,
      firstStepMs,
      steadyAvgMs,
      steadyMaxMs,
      allStepsMaxMs,
      maxDisplacementM: roundedDisplacementM,
      changedVertexCount,
      bodyVertices,
      neutralIdentityExact,
      restoreIdentityExact,
      error: null,
    };
  } catch (error: unknown) {
    return {
      ok: false,
      steps: PARAMETRIC_EDIT_STEPS,
      calibrationMs: null,
      prepareMs: null,
      firstStepMs: null,
      steadyAvgMs: null,
      steadyMaxMs: null,
      allStepsMaxMs: null,
      maxDisplacementM: null,
      changedVertexCount: null,
      bodyVertices: null,
      neutralIdentityExact: null,
      restoreIdentityExact: null,
      error: errorMessage(error),
    };
  }
}

/**
 * Execute the F1 parameter-to-mesh real-time gate (<= 16.6 ms over actual
 * changed native fields), warm archive loads, archive size budget, 0/1/N
 * deterministic worker verification, and full cold preparation diagnostics
 * against the real host cache plugin and preparation child.
 *
 * Follows JoltPhysics (`PhysicsDeterminismTests.cpp`, `7f019b736a52`) for
 * bitwise cross-worker determinism checks and hyperfine (`export/json.rs`,
 * `c51615249805`) for structured JSON metric output.
 */
async function main(): Promise<void> {
  const runStart: number = performance.now();
  const scriptFile: string = fileURLToPath(import.meta.url);
  const repoRoot: string = path.resolve(
    path.dirname(scriptFile),
    "..",
    "..",
    "..",
  );
  const testRoot: string = path.join(repoRoot, "test");
  const humanRoot: string = path.join(repoRoot, "packages", "human");
  const humanPrepareEntry: string = path.resolve(
    humanRoot,
    HUMAN_PREPARE_ENTRY,
  );
  const runnerTemp: string | undefined = process.env.RUNNER_TEMP;
  const tempRootKind: "RUNNER_TEMP" | "os.tmpdir" =
    runnerTemp !== undefined && runnerTemp.length > 0
      ? "RUNNER_TEMP"
      : "os.tmpdir";
  const tempBase: string =
    tempRootKind === "RUNNER_TEMP" ? runnerTemp! : os.tmpdir();
  await mkdir(tempBase, { recursive: true });
  const workDir: string = await mkdtemp(
    path.join(tempBase, "automovie-human-prep-"),
  );

  try {
    process.stderr.write(
      `[verify-human] bundling workspace bridge in isolated temp (${tempRootKind})\n`,
    );
    const bridge: IWorkspaceBridge = await loadWorkspaceBridge(
      repoRoot,
      testRoot,
      workDir,
    );
    const humanEsbuild: IEsbuildModule =
      bridge.loadProductionEsbuild(humanRoot);
    const preparedSkinVersion: number =
      bridge.AutoMovieHumanPreparedSkin.version;
    const versionTag: string = `v${preparedSkinVersion}`;
    const prepareRoute: string = "/__automovie/human-skin/prepare";

    const parallelism: number = os.availableParallelism();
    const resolvedAutoWorkers: number = bridge.resolveContactWorkerCount(
      undefined,
      process.env.AUTOMOVIE_HUMAN_WORKERS,
      parallelism,
      MAX_LOD_CONTACT_WORKERS,
    );
    const multiWorkerCount: number = Math.max(2, resolvedAutoWorkers);
    const workerCounts: readonly number[] = [0, 1, multiWorkerCount];

    // Isolated temp cache host with a local esbuild forwarder so the real
    // default prepareRunner (`loadProductionEsbuild`, `resolvePrepareEntry`
    // with `modulePath`, `bundleCache`, and `runHumanSkinPreparation`) runs
    // end-to-end without touching repository caches.
    const cacheRoot: string = path.join(workDir, "cache-host");
    const cacheSrcDir: string = path.join(cacheRoot, "src");
    const cacheEsbuildDir: string = path.join(
      cacheRoot,
      "node_modules",
      "esbuild",
    );
    await mkdir(cacheSrcDir, { recursive: true });
    await mkdir(cacheEsbuildDir, { recursive: true });
    await writeFile(
      path.join(cacheRoot, "package.json"),
      JSON.stringify({ name: "automovie-verify-human-host", private: true }),
      "utf8",
    );
    const humanRequire: NodeJS.Require = createRequire(
      path.join(humanRoot, "package.json"),
    );
    const humanEsbuildPath: string = createRequire(
      humanRequire.resolve("vite/package.json"),
    ).resolve("esbuild");
    await writeFile(
      path.join(cacheEsbuildDir, "package.json"),
      JSON.stringify({ name: "esbuild", main: "index.js" }),
      "utf8",
    );
    await writeFile(
      path.join(cacheEsbuildDir, "index.js"),
      `module.exports = require(${JSON.stringify(humanEsbuildPath)});\n`,
      "utf8",
    );
    const cacheSubjectFile: string = path.join(cacheSrcDir, "subjects.ts");
    const cacheShimFile: string = path.join(
      cacheSrcDir,
      "prepareHumanSkinArchive.ts",
    );
    await writeFile(
      cacheSubjectFile,
      `export const subjects = () => ({});\n`,
      "utf8",
    );
    await writeFile(
      cacheShimFile,
      `export { prepareHumanSkinArchive } from ${JSON.stringify(humanPrepareEntry.split(path.sep).join("/"))};\n`,
      "utf8",
    );

    // Host-owned compiled bundle caches start empty before cold measurement.
    const coldBundleCache: Map<string, string> = new Map<string, string>();
    const parityBundleCache: Map<string, string> = new Map<string, string>();
    const integrityIssues: string[] = [];

    // -----------------------------------------------------------------------
    // 1. Cold actual load through real CLI cache plugin default prepareRunner.
    //    No static specimen or table digests are computed before `coldStart`
    //    (hyperfine `src/benchmark/mod.rs:215-265`, `c51615249805`).
    // -----------------------------------------------------------------------
    const coldStages: IStageCollector = createStageCollector(
      `cold-w${resolvedAutoWorkers}`,
    );
    let specimenDigest: string = "";
    let rawSpec: Record<string, unknown> = {};
    let wireSpec: Record<string, unknown> = {};
    let specIdentity: string = "";
    let specHash: string = "";
    let archiveRoute: string = "";
    let cacheStoreFile: string = "";
    let coldPrepareInvocations: number = 0;
    const coldPrepareEntries: string[] = [];
    let coldArchive: Buffer | null = null;
    let coldSkin: IDecodedPreparedSkin | null = null;
    let coldSha256: string | null = null;
    let coldTrailerSha256: string | null = null;
    let coldPosedPositions: IPosedReference | null = null;
    let skinMetrics: ISkinMetrics | null = null;
    let coldMetrics: IColdMetrics = {
      ok: false,
      source: null,
      prepareInvocations: 0,
      resolvedWorkers: resolvedAutoWorkers,
      hashMs: null,
      lookupMissMs: null,
      prepareHostMs: null,
      downloadMs: null,
      decodeMs: null,
      totalMs: null,
      diskCacheMatchesHttp: null,
      stages: [],
      stderrLines: [],
      error: null,
    };

    process.stderr.write(
      `[verify-human] starting cold F1 load (${versionTag}, autoWorkers=${resolvedAutoWorkers})\n`,
    );
    const coldMemoryStore: IHumanSkinMemoryStore =
      bridge.createHumanSkinMemoryStore();
    const coldServer: ILoopbackServer = await startCacheServer(
      bridge,
      cacheRoot,
      {
        skinArchives: coldMemoryStore,
        modulePath: cacheSubjectFile,
        bundleCache: coldBundleCache,
        prepareTimeoutMs: PREPARE_TIMEOUT_MS,
        stderr: coldStages.onStderr,
        onPrepare: (request: IHumanSkinPrepareRequest): void => {
          ++coldPrepareInvocations;
          coldPrepareEntries.push(path.resolve(request.entry));
        },
      },
    );
    try {
      let coldSource: string | null = null;
      let hashMs: number | null = null;
      let lookupMissMs: number | null = null;
      let prepareHostMs: number | null = null;
      let downloadMs: number | null = null;
      let decodeMs: number | null = null;
      let totalMs: number | null = null;
      let diskCacheMatchesHttp: boolean | null = null;
      let coldError: string | null = null;

      try {
        const coldStart: number = performance.now();

        // Compute specimen digest, spec payload, and specIdentity inside the
        // timed cold measurement so first-call digest caches are never pre-warmed.
        const hashStart: number = performance.now();
        specimenDigest = bridge.f1SpecimenDigest();
        rawSpec = {
          revision: F1_REVISION,
          ...bridge.serializeHumanMasterLodProfile(
            bridge.AutoMovieHumanF1.masterLod(),
          ),
          ...bridge.humanCaptureSkinOptions(F1_POSE),
          specimenDigest,
        };
        wireSpec = JSON.parse(JSON.stringify(rawSpec)) as Record<
          string,
          unknown
        >;
        specIdentity = bridge.AutoMovieHumanPreparedSkin.specIdentity(wireSpec);
        hashMs = roundMs(performance.now() - hashStart);
        specHash = specIdentity.slice("sha256:".length);
        archiveRoute = `/__automovie/human-skin/${versionTag}/${specHash}`;
        cacheStoreFile = path.join(
          cacheRoot,
          "node_modules",
          ".cache",
          "automovie",
          "human-skin",
          versionTag,
          specHash,
        );

        const missStart: number = performance.now();
        const missReply: IHttpReply = await coldServer.request(
          "GET",
          archiveRoute,
        );
        lookupMissMs = roundMs(performance.now() - missStart);
        if (missReply.status !== 204)
          throw new Error(
            `expected initial cold cache miss HTTP 204, got ${missReply.status}`,
          );

        const prepareStart: number = performance.now();
        const prepareReply: IHttpReply = await withProfileEnv(
          {},
          (): Promise<IHttpReply> =>
            coldServer.request("POST", prepareRoute, {
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                version: versionTag,
                identity: specIdentity,
                entry: CACHE_SHIM_ENTRY,
                spec: wireSpec,
              }),
            }),
        );
        prepareHostMs = roundMs(performance.now() - prepareStart);
        if (prepareReply.status !== 200)
          throw new Error(
            `cold POST /prepare failed with HTTP ${prepareReply.status}: ${prepareReply.body.toString("utf8")}`,
          );
        const prepareJson: {
          readonly identity?: unknown;
          readonly bytes?: unknown;
          readonly source?: unknown;
        } = JSON.parse(prepareReply.body.toString("utf8")) as {
          readonly identity?: unknown;
          readonly bytes?: unknown;
          readonly source?: unknown;
        };
        coldSource =
          typeof prepareJson.source === "string" ? prepareJson.source : null;
        if (prepareJson.source !== "prepared")
          throw new Error(
            `expected cold POST /prepare source "prepared", got ${JSON.stringify(prepareJson.source)}`,
          );
        if (prepareJson.identity !== specIdentity)
          throw new Error(
            `cold POST /prepare identity mismatch: ${String(prepareJson.identity)} !== ${specIdentity}`,
          );
        if (coldPrepareInvocations !== 1)
          throw new Error(
            `expected 1 cold prepare invocation, got ${coldPrepareInvocations}`,
          );
        if (
          coldPrepareEntries.length !== 1 ||
          coldPrepareEntries[0] !== path.resolve(cacheShimFile)
        )
          throw new Error(
            `unexpected cold prepare entry ${JSON.stringify(coldPrepareEntries)}`,
          );
        if (coldBundleCache.size !== 1)
          throw new Error(
            `expected 1 cold bundleCache entry, got ${coldBundleCache.size}`,
          );

        const downloadStart: number = performance.now();
        const archiveReply: IHttpReply = await coldServer.request(
          "GET",
          archiveRoute,
        );
        downloadMs = roundMs(performance.now() - downloadStart);
        if (archiveReply.status !== 200)
          throw new Error(
            `cold GET archive failed with HTTP ${archiveReply.status}`,
          );
        if (
          archiveReply.headers["content-type"] !== "application/octet-stream"
        ) {
          throw new Error(
            `unexpected cold archive content-type: ${String(archiveReply.headers["content-type"])}`,
          );
        }
        if (
          typeof prepareJson.bytes === "number" &&
          archiveReply.body.byteLength !== prepareJson.bytes
        ) {
          throw new Error(
            `cold archive length ${archiveReply.body.byteLength} !== reported ${prepareJson.bytes}`,
          );
        }
        coldArchive = archiveReply.body;

        const decodeStart: number = performance.now();
        coldSkin = bridge.AutoMovieHumanPreparedSkin.decode(
          coldArchive,
          specIdentity,
          MAX_DECODE_BYTES,
        );
        decodeMs = roundMs(performance.now() - decodeStart);
        totalMs = roundMs(performance.now() - coldStart);
      } catch (error: unknown) {
        coldError = errorMessage(error);
      }

      if (coldArchive !== null) {
        coldSha256 = sha256Hex(coldArchive);
        coldTrailerSha256 = archiveTrailerSha256(coldArchive);
        try {
          const diskStat: Stats = await stat(cacheStoreFile);
          const diskBytes: Buffer = await readFile(cacheStoreFile);
          diskCacheMatchesHttp =
            diskStat.isFile() && diskBytes.equals(coldArchive);
          if (!diskCacheMatchesHttp)
            integrityIssues.push(
              "cold: disk cache file does not match HTTP response bytes",
            );
        } catch (error: unknown) {
          diskCacheMatchesHttp = false;
          integrityIssues.push(
            `cold: disk cache file unreadable at ${cacheStoreFile}: ${errorMessage(error)}`,
          );
        }
      }

      if (coldSkin !== null) {
        try {
          const inspection: ISkinInspection = inspectDecodedSkin(
            bridge,
            "cold",
            coldSkin,
          );
          skinMetrics = inspection.metrics;
          coldPosedPositions = inspection.posedPositions;
          integrityIssues.push(...inspection.issues);
        } catch (error: unknown) {
          integrityIssues.push(
            `cold: decoded skin inspection threw: ${errorMessage(error)}`,
          );
        }
      }

      coldStages.flush();
      coldMetrics = {
        ok: coldError === null && coldArchive !== null && coldSkin !== null,
        source: coldSource,
        prepareInvocations: coldPrepareInvocations,
        resolvedWorkers: resolvedAutoWorkers,
        hashMs,
        lookupMissMs,
        prepareHostMs,
        downloadMs,
        decodeMs,
        totalMs,
        diskCacheMatchesHttp,
        stages: coldStages.stages,
        stderrLines: coldStages.stderrLines,
        error: coldError,
      };
    } finally {
      coldBundleCache.clear();
      coldMemoryStore.clear();
      await coldServer.close();
    }

    // If cold failed before computing specIdentity, derive spec inputs now so
    // the 0/1/N parity loop and report still have complete spec metadata.
    if (specIdentity.length === 0) {
      specimenDigest = bridge.f1SpecimenDigest();
      rawSpec = {
        revision: F1_REVISION,
        ...bridge.serializeHumanMasterLodProfile(
          bridge.AutoMovieHumanF1.masterLod(),
        ),
        ...bridge.humanCaptureSkinOptions(F1_POSE),
        specimenDigest,
      };
      wireSpec = JSON.parse(JSON.stringify(rawSpec)) as Record<string, unknown>;
      specIdentity = bridge.AutoMovieHumanPreparedSkin.specIdentity(wireSpec);
      specHash = specIdentity.slice("sha256:".length);
      archiveRoute = `/__automovie/human-skin/${versionTag}/${specHash}`;
      cacheStoreFile = path.join(
        cacheRoot,
        "node_modules",
        ".cache",
        "automovie",
        "human-skin",
        versionTag,
        specHash,
      );
    }

    // -----------------------------------------------------------------------
    // 2. Warm actual loads: fresh server disk hit + same-server memory hit.
    // -----------------------------------------------------------------------
    let warmPrepareInvocations: number = 0;
    let warmPrepareShortCircuitHit: boolean | null = null;
    let warmDiskMetrics: IWarmLoadMetrics = {
      ok: false,
      hashMs: null,
      downloadMs: null,
      decodeMs: null,
      totalMs: null,
      bytesMatchCold: null,
      error: null,
    };
    let warmMemoryMetrics: IWarmLoadMetrics = {
      ok: false,
      hashMs: null,
      downloadMs: null,
      decodeMs: null,
      totalMs: null,
      bytesMatchCold: null,
      error: null,
    };

    if (coldArchive === null) {
      const skipped: string =
        "warm load skipped because cold preparation published no archive";
      warmDiskMetrics = { ...warmDiskMetrics, error: skipped };
      warmMemoryMetrics = { ...warmMemoryMetrics, error: skipped };
    } else {
      process.stderr.write(
        "[verify-human] starting warm F1 disk-hit and memory-hit loads\n",
      );
      const warmMemoryStore: IHumanSkinMemoryStore =
        bridge.createHumanSkinMemoryStore();
      const warmServer: ILoopbackServer = await startCacheServer(
        bridge,
        cacheRoot,
        {
          skinArchives: warmMemoryStore,
          modulePath: cacheSubjectFile,
          prepareTimeoutMs: PREPARE_TIMEOUT_MS,
          prepare: async (): Promise<IHumanSkinPrepareOutcome> => {
            ++warmPrepareInvocations;
            return {
              success: false,
              type: "run",
              message: "unexpected prepare invocation during warm cache load",
            };
          },
        },
      );
      try {
        // 2a. Warm disk hit (empty memory store, reads archive from disk cache).
        try {
          const start: number = performance.now();
          const hashStart: number = performance.now();
          const warmRawSpec: Record<string, unknown> = {
            revision: F1_REVISION,
            ...bridge.serializeHumanMasterLodProfile(
              bridge.AutoMovieHumanF1.masterLod(),
            ),
            ...bridge.humanCaptureSkinOptions(F1_POSE),
            specimenDigest: bridge.f1SpecimenDigest(),
          };
          const warmWire: Record<string, unknown> = JSON.parse(
            JSON.stringify(warmRawSpec),
          ) as Record<string, unknown>;
          const warmIdentity: string =
            bridge.AutoMovieHumanPreparedSkin.specIdentity(warmWire);
          const hashMs: number = roundMs(performance.now() - hashStart);
          if (warmIdentity !== specIdentity)
            throw new Error(
              `warm disk spec identity drifted: ${warmIdentity} !== ${specIdentity}`,
            );

          const downloadStart: number = performance.now();
          const hitReply: IHttpReply = await warmServer.request(
            "GET",
            archiveRoute,
          );
          const downloadMs: number = roundMs(performance.now() - downloadStart);
          if (hitReply.status !== 200)
            throw new Error(
              `warm disk GET archive failed with HTTP ${hitReply.status}`,
            );
          if (hitReply.headers["content-type"] !== "application/octet-stream") {
            throw new Error(
              `unexpected warm disk content-type: ${String(hitReply.headers["content-type"])}`,
            );
          }

          const decodeStart: number = performance.now();
          const warmSkin: IDecodedPreparedSkin =
            bridge.AutoMovieHumanPreparedSkin.decode(
              hitReply.body,
              warmIdentity,
              MAX_DECODE_BYTES,
            );
          const decodeMs: number = roundMs(performance.now() - decodeStart);
          const totalMs: number = roundMs(performance.now() - start);
          const bytesMatchCold: boolean = hitReply.body.equals(coldArchive);
          if (!bytesMatchCold)
            integrityIssues.push(
              "warm-disk: downloaded archive bytes differ from cold archive",
            );
          warmDiskMetrics = {
            ok: bytesMatchCold && warmPrepareInvocations === 0,
            hashMs,
            downloadMs,
            decodeMs,
            totalMs,
            bytesMatchCold,
            error: bytesMatchCold
              ? null
              : "warm disk archive bytes differed from cold archive",
          };
          try {
            const inspection: ISkinInspection = inspectDecodedSkin(
              bridge,
              "warm-disk",
              warmSkin,
              coldPosedPositions,
            );
            integrityIssues.push(...inspection.issues);
          } catch (error: unknown) {
            integrityIssues.push(
              `warm-disk: decoded skin inspection threw: ${errorMessage(error)}`,
            );
          }
        } catch (error: unknown) {
          warmDiskMetrics = {
            ...warmDiskMetrics,
            error: errorMessage(error),
          };
        }

        // 2b. Warm memory hit (served directly from `warmMemoryStore` with zero disk I/O).
        try {
          const start: number = performance.now();
          const hashStart: number = performance.now();
          const warmRawSpec: Record<string, unknown> = {
            revision: F1_REVISION,
            ...bridge.serializeHumanMasterLodProfile(
              bridge.AutoMovieHumanF1.masterLod(),
            ),
            ...bridge.humanCaptureSkinOptions(F1_POSE),
            specimenDigest: bridge.f1SpecimenDigest(),
          };
          const warmWire: Record<string, unknown> = JSON.parse(
            JSON.stringify(warmRawSpec),
          ) as Record<string, unknown>;
          const warmIdentity: string =
            bridge.AutoMovieHumanPreparedSkin.specIdentity(warmWire);
          const hashMs: number = roundMs(performance.now() - hashStart);
          if (warmIdentity !== specIdentity)
            throw new Error(
              `warm memory spec identity drifted: ${warmIdentity} !== ${specIdentity}`,
            );

          const downloadStart: number = performance.now();
          const hitReply: IHttpReply = await warmServer.request(
            "GET",
            archiveRoute,
          );
          const downloadMs: number = roundMs(performance.now() - downloadStart);
          if (hitReply.status !== 200)
            throw new Error(
              `warm memory GET archive failed with HTTP ${hitReply.status}`,
            );
          if (hitReply.headers["content-type"] !== "application/octet-stream") {
            throw new Error(
              `unexpected warm memory content-type: ${String(hitReply.headers["content-type"])}`,
            );
          }

          const decodeStart: number = performance.now();
          const warmSkin: IDecodedPreparedSkin =
            bridge.AutoMovieHumanPreparedSkin.decode(
              hitReply.body,
              warmIdentity,
              MAX_DECODE_BYTES,
            );
          const decodeMs: number = roundMs(performance.now() - decodeStart);
          const totalMs: number = roundMs(performance.now() - start);
          const bytesMatchCold: boolean = hitReply.body.equals(coldArchive);
          if (!bytesMatchCold)
            integrityIssues.push(
              "warm-memory: downloaded archive bytes differ from cold archive",
            );
          if (warmSkin.stages.length !== 0)
            integrityIssues.push(
              `warm-memory: expected stages.length === 0, got ${warmSkin.stages.length}`,
            );
          warmMemoryMetrics = {
            ok: bytesMatchCold && warmPrepareInvocations === 0,
            hashMs,
            downloadMs,
            decodeMs,
            totalMs,
            bytesMatchCold,
            error: bytesMatchCold
              ? null
              : "warm memory archive bytes differed from cold archive",
          };
        } catch (error: unknown) {
          warmMemoryMetrics = {
            ...warmMemoryMetrics,
            error: errorMessage(error),
          };
        }

        // 2c. Confirm POST /prepare short-circuits on disk cache hit with zero child runs.
        try {
          const hitPrepareReply: IHttpReply = await warmServer.request(
            "POST",
            prepareRoute,
            {
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                version: versionTag,
                identity: specIdentity,
                entry: CACHE_SHIM_ENTRY,
                spec: wireSpec,
              }),
            },
          );
          if (hitPrepareReply.status !== 200) {
            warmPrepareShortCircuitHit = false;
          } else {
            const payload: {
              readonly identity?: unknown;
              readonly bytes?: unknown;
              readonly source?: unknown;
            } = JSON.parse(hitPrepareReply.body.toString("utf8")) as {
              readonly identity?: unknown;
              readonly bytes?: unknown;
              readonly source?: unknown;
            };
            warmPrepareShortCircuitHit =
              payload.source === "hit" &&
              payload.identity === specIdentity &&
              payload.bytes === coldArchive.byteLength &&
              warmPrepareInvocations === 0;
          }
        } catch {
          warmPrepareShortCircuitHit = false;
        }
      } finally {
        warmMemoryStore.clear();
        await warmServer.close();
      }
    }

    // -----------------------------------------------------------------------
    // 3. Deterministic 0 / 1 / N worker archive bytes & SHA-256 verification.
    // -----------------------------------------------------------------------
    const parityDir: string = path.join(workDir, "parity");
    await mkdir(parityDir, { recursive: true });
    const determinismRuns: IDeterminismRun[] = [];
    const determinismMismatches: IDeterminismMismatch[] = [];
    let constructionProfile: Record<string, unknown> | null = null;
    let realizationProfile: Record<string, unknown> | null = null;
    let skinProfile: Record<string, unknown> | null = null;
    let workerProfile: Record<string, unknown> | null = null;
    let baselineLabel: string | null = null;
    let baselineBytes: Buffer | null = null;
    let baselineSha256: string | null = null;
    let baselineTrailerSha256: string | null = null;

    for (const workers of workerCounts) {
      const canReuseColdAsMulti: boolean =
        workers === multiWorkerCount &&
        resolvedAutoWorkers === multiWorkerCount &&
        coldArchive !== null &&
        coldSha256 !== null &&
        coldMetrics.ok;

      if (canReuseColdAsMulti) {
        const label: string = `workers=${workers} (cold-cache-host)`;
        determinismRuns.push({
          workers,
          source: "cold-cache-host",
          ok: true,
          identityMatch: true,
          bytes: coldArchive!.byteLength,
          sha256: coldSha256,
          payloadTrailerSha256: coldTrailerSha256,
          elapsedMs: coldMetrics.prepareHostMs,
          stages: coldMetrics.stages,
          stderrLines: coldMetrics.stderrLines,
          error: null,
        });
        if (baselineBytes === null) {
          baselineLabel = label;
          baselineBytes = coldArchive!;
          baselineSha256 = coldSha256!;
          baselineTrailerSha256 = coldTrailerSha256;
        } else {
          const mismatch: IDeterminismMismatch | null = compareArchiveBytes(
            baselineLabel!,
            baselineBytes,
            baselineSha256!,
            label,
            coldArchive!,
            coldSha256!,
          );
          if (mismatch !== null) determinismMismatches.push(mismatch);
        }
        continue;
      }

      const label: string = `workers=${workers}`;
      const collector: IStageCollector = createStageCollector(`parity-w${workers}`);
      const outputFile: string = path.join(parityDir, `archive-w${workers}`);
      process.stderr.write(
        `[verify-human] running deterministic preparation parity (${label})\n`,
      );
      const start: number = performance.now();
      let runRecord: IDeterminismRun;
      // Enable opt-in construction, core realization, and skin/archive
      // sub-stage profiling only on the existing 0-worker parity run, and
      // enable CLI contact worker pool profiling only on the existing 1-worker
      // parity run, while clearing all four switches on every other run so
      // cold-w4 stays untouched and 0/1/N byte equality proves profiling
      // changes zero archive bytes.
      const enableConstructionProfile: boolean = workers === 0;
      const enableWorkerProfile: boolean = workers === 1;
      const profileEnvOverrides: Readonly<Record<string, string | undefined>> =
        enableConstructionProfile
          ? {
              AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE: "1",
              AUTOMOVIE_HUMAN_SKIN_PROFILE: "1",
            }
          : enableWorkerProfile
            ? { AUTOMOVIE_HUMAN_WORKER_PROFILE: "1" }
            : {};
      try {
        const outcome: IHumanSkinPrepareOutcome = await withProfileEnv(
          profileEnvOverrides,
          (): Promise<IHumanSkinPrepareOutcome> =>
            bridge.runHumanSkinPreparation({
              root: humanRoot,
              entry: humanPrepareEntry,
              spec: wireSpec,
              output: outputFile,
              esbuild: humanEsbuild,
              timeoutMs: PREPARE_TIMEOUT_MS,
              workers,
              bundleCache: parityBundleCache,
              stderr: collector.onStderr,
            }),
        );
        const elapsedMs: number = roundMs(performance.now() - start);
        collector.flush();
        const extracted: IExtractedPreparationProfiles =
          bridge.extractHumanPreparationProfiles(collector.stages);
        if (enableConstructionProfile) {
          constructionProfile = extracted.constructionProfile;
          realizationProfile = extracted.realizationProfile;
          skinProfile = extracted.skinProfile;
        }
        if (enableWorkerProfile) {
          workerProfile = extracted.workerProfile;
        }
        const filteredStages: readonly Record<string, unknown>[] =
          extracted.stages;
        if (!outcome.success) {
          runRecord = {
            workers,
            source: "runHumanSkinPreparation",
            ok: false,
            identityMatch: false,
            bytes: null,
            sha256: null,
            payloadTrailerSha256: null,
            elapsedMs,
            stages: filteredStages,
            stderrLines: collector.stderrLines,
            error: `${outcome.type}: ${outcome.message}`,
          };
        } else {
          const bytes: Buffer = await readFile(outputFile);
          const sha256: string = sha256Hex(bytes);
          const trailerSha256: string | null = archiveTrailerSha256(bytes);
          const identityMatch: boolean = outcome.identity === specIdentity;
          const lengthMatch: boolean = bytes.byteLength === outcome.bytes;
          const errorDetail: string | null = !identityMatch
            ? `reported identity ${outcome.identity} !== ${specIdentity}`
            : !lengthMatch
              ? `file byte length ${bytes.byteLength} !== reported ${outcome.bytes}`
              : null;
          runRecord = {
            workers,
            source: "runHumanSkinPreparation",
            ok: errorDetail === null,
            identityMatch,
            bytes: bytes.byteLength,
            sha256,
            payloadTrailerSha256: trailerSha256,
            elapsedMs,
            stages: filteredStages,
            stderrLines: collector.stderrLines,
            error: errorDetail,
          };
          if (baselineBytes === null) {
            baselineLabel = label;
            baselineBytes = bytes;
            baselineSha256 = sha256;
            baselineTrailerSha256 = trailerSha256;
          } else {
            const mismatch: IDeterminismMismatch | null = compareArchiveBytes(
              baselineLabel!,
              baselineBytes,
              baselineSha256!,
              label,
              bytes,
              sha256,
            );
            if (mismatch !== null) determinismMismatches.push(mismatch);
          }
        }
      } catch (error: unknown) {
        collector.flush();
        const extracted: IExtractedPreparationProfiles =
          bridge.extractHumanPreparationProfiles(collector.stages);
        if (enableConstructionProfile) {
          constructionProfile = extracted.constructionProfile;
          realizationProfile = extracted.realizationProfile;
          skinProfile = extracted.skinProfile;
        }
        if (enableWorkerProfile) {
          workerProfile = extracted.workerProfile;
        }
        runRecord = {
          workers,
          source: "runHumanSkinPreparation",
          ok: false,
          identityMatch: false,
          bytes: null,
          sha256: null,
          payloadTrailerSha256: null,
          elapsedMs: roundMs(performance.now() - start),
          stages: extracted.stages,
          stderrLines: collector.stderrLines,
          error: errorMessage(error),
        };
      } finally {
        await rm(outputFile, { force: true });
      }
      determinismRuns.push(runRecord);
    }

    // If cold ran with autoWorkers < 2, still verify cold archive matches 0/1/N baseline.
    if (
      coldArchive !== null &&
      coldSha256 !== null &&
      resolvedAutoWorkers !== multiWorkerCount &&
      baselineBytes !== null &&
      baselineSha256 !== null
    ) {
      const coldMismatch: IDeterminismMismatch | null = compareArchiveBytes(
        baselineLabel!,
        baselineBytes,
        baselineSha256,
        `cold-cache-host (autoWorkers=${resolvedAutoWorkers})`,
        coldArchive,
        coldSha256,
      );
      if (coldMismatch !== null) determinismMismatches.push(coldMismatch);
    }

    const allParityRunsOk: boolean =
      determinismRuns.length === workerCounts.length &&
      determinismRuns.every(
        (run: IDeterminismRun): boolean => run.ok && run.identityMatch,
      );
    const uniqueShas: Set<string> = new Set(
      determinismRuns
        .map((run: IDeterminismRun): string | null => run.sha256)
        .filter((sha: string | null): sha is string => sha !== null),
    );
    const allSha256Identical: boolean =
      allParityRunsOk &&
      uniqueShas.size === 1 &&
      determinismMismatches.length === 0;
    const allByteIdentical: boolean =
      allSha256Identical && determinismMismatches.length === 0;

    const parityZeroRun: IDeterminismRun | undefined = determinismRuns.find(
      (run: IDeterminismRun): boolean => run.workers === 0,
    );
    const parityOneRun: IDeterminismRun | undefined = determinismRuns.find(
      (run: IDeterminismRun): boolean => run.workers === 1,
    );
    const profileDiagnostics: IPreparationProfileDiagnostics =
      bridge.inspectHumanPreparationProfiles(
        constructionProfile,
        realizationProfile,
        skinProfile,
        parityZeroRun?.bytes ?? null,
        workerProfile,
        parityOneRun?.workers ?? 1,
      );
    if (
      (parityZeroRun?.ok === true || parityOneRun?.ok === true) &&
      !profileDiagnostics.complete
    ) {
      process.stderr.write(
        `[verify-human] WARNING: incomplete parity profile telemetry (${profileDiagnostics.missing.length} issue(s)): ${profileDiagnostics.missing.join("; ")}\n`,
      );
    }

    // -----------------------------------------------------------------------
    // 4. Optional warm-archive handoff for dedicated WebGL2 acceptance runner
    //    (`verifyHumanWarmWebGL2.mts`) with zero duplicate cold preparation.
    // -----------------------------------------------------------------------
    let exportedArchivePath: string | null = null;
    const exportBuffer: Buffer | null = coldArchive ?? baselineBytes;
    const archiveOutEnv: string | undefined =
      process.env.AUTOMOVIE_HUMAN_SKIN_ARCHIVE_OUT?.trim();
    const cacheDirEnv: string | undefined =
      process.env.AUTOMOVIE_HUMAN_SKIN_CACHE_DIR?.trim();
    if (exportBuffer !== null) {
      if (archiveOutEnv !== undefined && archiveOutEnv.length > 0) {
        const resolvedOut: string = path.resolve(archiveOutEnv);
        await mkdir(path.dirname(resolvedOut), { recursive: true });
        await writeFile(resolvedOut, exportBuffer);
        exportedArchivePath = resolvedOut;
      } else if (
        cacheDirEnv !== undefined &&
        cacheDirEnv.length > 0 &&
        specHash.length > 0
      ) {
        const resolvedOut: string = path.resolve(
          cacheDirEnv,
          versionTag,
          specHash,
        );
        await mkdir(path.dirname(resolvedOut), { recursive: true });
        await writeFile(resolvedOut, exportBuffer);
        exportedArchivePath = resolvedOut;
      }
    }

    // -----------------------------------------------------------------------
    // 5. Measure real-time parameter-to-mesh evaluation over changed fields.
    // -----------------------------------------------------------------------
    process.stderr.write(
      `[verify-human] measuring real-time parameter-to-mesh (${PARAMETRIC_EDIT_STEPS} changed-field steps, limit <= ${PARAMETRIC_MESH_MAX_MS} ms each step)\n`,
    );
    const parameterToMesh: IParameterToMeshMetrics = measureParameterToMesh(
      bridge,
      coldSkin,
    );

    // -----------------------------------------------------------------------
    // 6. Evaluate every gate independently and emit structured report.
    // -----------------------------------------------------------------------
    const archiveSource: "cold" | "parity-fallback" | null =
      coldArchive !== null
        ? "cold"
        : baselineBytes !== null
          ? "parity-fallback"
          : null;
    const archiveBytes: number | null =
      coldArchive?.byteLength ?? baselineBytes?.byteLength ?? null;
    const archiveSha256: string | null = coldSha256 ?? baselineSha256;
    const archivePayloadTrailer: string | null =
      coldTrailerSha256 ?? baselineTrailerSha256;

    const gates: IGateResult[] = [
      {
        name: "parameter-to-mesh-realtime",
        passed:
          parameterToMesh.ok &&
          parameterToMesh.neutralIdentityExact === true &&
          parameterToMesh.restoreIdentityExact === true &&
          parameterToMesh.maxDisplacementM !== null &&
          parameterToMesh.maxDisplacementM > MIN_PARAMETRIC_DISPLACEMENT_M &&
          parameterToMesh.changedVertexCount !== null &&
          parameterToMesh.changedVertexCount > 0 &&
          parameterToMesh.allStepsMaxMs !== null &&
          parameterToMesh.allStepsMaxMs <= PARAMETRIC_MESH_MAX_MS,
        measured:
          parameterToMesh.allStepsMaxMs === null
            ? "unmeasured"
            : `allStepsMax=${parameterToMesh.allStepsMaxMs} ms, firstStep=${parameterToMesh.firstStepMs} ms, steadyAvg=${parameterToMesh.steadyAvgMs} ms, steadyMax=${parameterToMesh.steadyMaxMs} ms, maxDisp=${parameterToMesh.maxDisplacementM} m (${parameterToMesh.changedVertexCount}/${parameterToMesh.bodyVertices} verts)`,
        limit: `each step <= ${PARAMETRIC_MESH_MAX_MS} ms, maxDisp > ${MIN_PARAMETRIC_DISPLACEMENT_M} m, neutral/restore bit-exact`,
        detail:
          parameterToMesh.error ??
          (parameterToMesh.neutralIdentityExact !== true
            ? "neutral zero-field evaluation did not reproduce master positions bit-identically"
            : parameterToMesh.restoreIdentityExact !== true
              ? "restoring neutral fields after edits did not reproduce master positions bit-identically"
              : parameterToMesh.maxDisplacementM === null ||
                  parameterToMesh.maxDisplacementM <=
                    MIN_PARAMETRIC_DISPLACEMENT_M
                ? `changed-field displacement ${String(parameterToMesh.maxDisplacementM)} m did not exceed ${MIN_PARAMETRIC_DISPLACEMENT_M} m`
                : parameterToMesh.allStepsMaxMs !== null &&
                    parameterToMesh.allStepsMaxMs > PARAMETRIC_MESH_MAX_MS
                  ? `parameter-to-mesh max step ${parameterToMesh.allStepsMaxMs} ms exceeded ${PARAMETRIC_MESH_MAX_MS} ms`
                  : null),
      },
      {
        name: "cold-preparation-integrity",
        passed:
          coldMetrics.ok &&
          coldMetrics.prepareInvocations === 1 &&
          coldMetrics.diskCacheMatchesHttp === true,
        measured:
          coldMetrics.totalMs === null
            ? "unmeasured"
            : `${coldMetrics.totalMs} ms (diagnostic only)`,
        limit: "cold archive built and cached cleanly (no seconds threshold)",
        detail:
          coldMetrics.error ??
          (coldMetrics.prepareInvocations !== 1
            ? `expected 1 cold prepare invocation, got ${coldMetrics.prepareInvocations}`
            : coldMetrics.diskCacheMatchesHttp !== true
              ? "disk cache archive missing or mismatched after cold prepare"
              : null),
      },
      {
        name: "archive-size",
        passed:
          archiveBytes !== null &&
          archiveBytes >= ARCHIVE_MIN_BYTES &&
          archiveBytes <= ARCHIVE_MAX_BYTES,
        measured:
          archiveBytes === null
            ? "unmeasured"
            : `${archiveBytes} bytes (${bytesToMiB(archiveBytes)} MiB)`,
        limit: `<= ${ARCHIVE_MAX_BYTES} bytes (15 MiB)`,
        detail:
          archiveBytes === null
            ? "no archive produced"
            : archiveBytes < ARCHIVE_MIN_BYTES
              ? `archive size ${archiveBytes} bytes below minimum ${ARCHIVE_MIN_BYTES}`
              : archiveBytes > ARCHIVE_MAX_BYTES
                ? `archive size ${archiveBytes} bytes (${bytesToMiB(archiveBytes)} MiB) exceeded ${ARCHIVE_MAX_BYTES} bytes (15 MiB)`
                : null,
      },
      {
        name: "warm-disk-load",
        passed:
          warmDiskMetrics.ok &&
          warmDiskMetrics.totalMs !== null &&
          warmDiskMetrics.totalMs <= WARM_MAX_MS &&
          warmPrepareInvocations === 0 &&
          warmPrepareShortCircuitHit === true,
        measured:
          warmDiskMetrics.totalMs === null
            ? "unmeasured"
            : `${warmDiskMetrics.totalMs} ms`,
        limit: `<= ${WARM_MAX_MS} ms (0 prepare invocations, POST /prepare hit)`,
        detail:
          warmDiskMetrics.error ??
          (warmPrepareInvocations !== 0
            ? `warm load invoked prepare ${warmPrepareInvocations} time(s)`
            : warmPrepareShortCircuitHit !== true
              ? "warm POST /prepare did not short-circuit with source=hit"
              : warmDiskMetrics.totalMs !== null &&
                  warmDiskMetrics.totalMs > WARM_MAX_MS
                ? `warm disk load ${warmDiskMetrics.totalMs} ms exceeded ${WARM_MAX_MS} ms`
                : null),
      },
      {
        name: "warm-memory-load",
        passed:
          warmMemoryMetrics.ok &&
          warmMemoryMetrics.totalMs !== null &&
          warmMemoryMetrics.totalMs <= WARM_MAX_MS &&
          warmPrepareInvocations === 0,
        measured:
          warmMemoryMetrics.totalMs === null
            ? "unmeasured"
            : `${warmMemoryMetrics.totalMs} ms`,
        limit: `<= ${WARM_MAX_MS} ms (0 prepare invocations)`,
        detail:
          warmMemoryMetrics.error ??
          (warmPrepareInvocations !== 0
            ? `warm memory load invoked prepare ${warmPrepareInvocations} time(s)`
            : warmMemoryMetrics.totalMs !== null &&
                warmMemoryMetrics.totalMs > WARM_MAX_MS
              ? `warm memory load ${warmMemoryMetrics.totalMs} ms exceeded ${WARM_MAX_MS} ms`
              : null),
      },
      {
        name: "determinism-0-1-N",
        passed: allByteIdentical && allSha256Identical,
        measured: allByteIdentical
          ? `identical across [${workerCounts.join(", ")}] (sha256:${baselineSha256})`
          : `failed across [${workerCounts.join(", ")}] (${determinismMismatches.length} mismatch(es))`,
        limit: `byte- and SHA-256-identical across [${workerCounts.join(", ")}]`,
        detail: allByteIdentical
          ? null
          : !allParityRunsOk
            ? determinismRuns
                .filter(
                  (run: IDeterminismRun): boolean =>
                    !run.ok || !run.identityMatch,
                )
                .map(
                  (run: IDeterminismRun): string =>
                    `workers=${run.workers}: ${run.error ?? "failed"}`,
                )
                .join("; ")
            : determinismMismatches
                .map(
                  (m: IDeterminismMismatch): string =>
                    `${m.baselineLabel} vs ${m.candidateLabel} diverged at byte ${String(m.firstDiffByteOffset)} (${m.baselineSha256} vs ${m.candidateSha256})`,
                )
                .join("; "),
      },
      {
        name: "decoded-skin-integrity",
        passed:
          coldMetrics.ok &&
          warmDiskMetrics.ok &&
          integrityIssues.length === 0,
        measured:
          integrityIssues.length === 0 && coldMetrics.ok && warmDiskMetrics.ok
            ? "unboxed buffers, contact targets, and cold/warm CPU pose parity verified"
            : `${integrityIssues.length} issue(s)`,
        limit: "0 integrity issues",
        detail:
          integrityIssues.length > 0
            ? integrityIssues.join("; ")
            : !coldMetrics.ok || !warmDiskMetrics.ok
              ? "cold or warm decoded skin unavailable"
              : null,
      },
    ];

    const failures: string[] = gates
      .filter((gate: IGateResult): boolean => !gate.passed)
      .map(
        (gate: IGateResult): string =>
          `${gate.name}: measured ${gate.measured}, required ${gate.limit}${gate.detail === null ? "" : ` (${gate.detail})`}`,
      );

    const report: IVerificationReport = {
      schemaVersion: 1,
      status: failures.length === 0 ? "pass" : "fail",
      scope: "cpu-preparation-and-archive-only",
      environment: {
        platform: process.platform,
        arch: process.arch,
        nodeVersion: process.version,
        availableParallelism: parallelism,
        resolvedAutoWorkers,
        nodeOptions: process.env.NODE_OPTIONS ?? null,
        tempRootKind,
      },
      spec: {
        revision: F1_REVISION,
        pose: F1_POSE,
        preparedSkinVersion,
        identity: specIdentity,
        specimenDigest,
      },
      limits: {
        parameterToMeshMaxMs: PARAMETRIC_MESH_MAX_MS,
        warmMaxMs: WARM_MAX_MS,
        archiveMaxBytes: ARCHIVE_MAX_BYTES,
      },
      parameterToMesh,
      cold: coldMetrics,
      warm: {
        prepareInvocations: warmPrepareInvocations,
        prepareEndpointShortCircuitHit: warmPrepareShortCircuitHit,
        disk: warmDiskMetrics,
        memory: warmMemoryMetrics,
      },
      archive: {
        source: archiveSource,
        bytes: archiveBytes,
        mib: archiveBytes === null ? null : bytesToMiB(archiveBytes),
        sha256: archiveSha256,
        payloadTrailerSha256: archivePayloadTrailer,
        exportedArchivePath,
        skinMetrics,
      },
      determinism: {
        workerCounts,
        runs: determinismRuns,
        allByteIdentical,
        allSha256Identical,
        mismatches: determinismMismatches,
      },
      constructionProfile,
      realizationProfile,
      skinProfile,
      workerProfile,
      profileDiagnostics,
      integrityIssues,
      gates,
      failures,
      totalElapsedMs: roundMs(performance.now() - runStart),
    };

    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    if (failures.length > 0) {
      process.stderr.write(
        `\n[verify-human] FAILED (${failures.length} gate(s)):\n${failures.map((line: string): string => `  - ${line}`).join("\n")}\n`,
      );
      process.exitCode = 1;
    } else {
      process.stderr.write(
        `\n[verify-human] PASSED all ${gates.length} gates in ${report.totalElapsedMs} ms\n`,
      );
    }
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

withProfileEnv({}, (): Promise<void> => main()).catch((error: unknown): void => {
  const message: string = errorMessage(error);
  const fatal: Record<string, unknown> = {
    schemaVersion: 1,
    status: "fail",
    scope: "cpu-preparation-and-archive-only",
    failures: [`fatal: ${message}`],
  };
  process.stdout.write(`${JSON.stringify(fatal, null, 2)}\n`);
  process.stderr.write(`[verify-human] FATAL: ${message}\n`);
  process.exitCode = 1;
});
