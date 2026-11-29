import {
  AutoMovieEngineCaptureRecord,
  AutoMovieEnginePicture,
} from "@automovie/engine";
import type {
  IAutoMovieCaptureCellRecord,
  IAutoMovieInspectionCamera,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionTrail,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieRetainedWorldRootComparison as Root,
} from "@automovie/interface";

import { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";
import { decodeRecordedCamera } from "../../scene/inspection/internal/decodeRecordedCamera";

/*
 * Compare one source-authorized root across two retained captures without
 * drawing. Each side is admitted from its sealed manifest, record, source
 * inputs and still before any number is read, so a stale or ambiguous side
 * refuses instead of comparing positions from a different take or frame.
 */
export async function compareCaptureWorldRoot(
  props: Root.IProps,
): Promise<Root.Result> {
  const matched: Root.Match = props.match;
  const earlier: IAdmission = await admitSide(
    props.earlier,
    "earlier",
    matched.type === "played-cue" ? matched.earlier : undefined,
  );
  if (!earlier.success) return earlier;
  const current: IAdmission = await admitSide(
    props.current,
    "current",
    matched.type === "played-cue" ? matched.current : undefined,
  );
  if (!current.success) return current;

  const left: Root.IWitness = earlier.witness;
  const right: Root.IWitness = current.witness;
  if (left.source.role !== right.source.role)
    return { success: false, type: "incomparable", reason: "role" };
  if (left.source.worldFrameSha256 !== right.source.worldFrameSha256)
    return { success: false, type: "incomparable", reason: "world-frame" };
  if (
    matched.type === "native-time" &&
    left.time.seconds !== right.time.seconds
  )
    return { success: false, type: "incomparable", reason: "clock" };
  if (
    matched.type === "played-cue" &&
    (left.cue?.kind !== right.cue?.kind ||
      left.cue?.source !== right.cue?.source)
  )
    return { success: false, type: "incomparable", reason: "cue" };
  let phase: Root.IComparedPhase | undefined;
  if (matched.type === "phase") {
    // A phase runs forward across a nonempty interval on each side.
    const span: number = matched.current.to - matched.current.from;
    if (matched.earlier.to <= matched.earlier.from || span <= 0)
      return { success: false, type: "incomparable", reason: "phase" };
    phase = {
      earlier: phaseOf(matched.earlier, left.time.seconds),
      current: phaseOf(matched.current, right.time.seconds),
    };
    // Native cells can meet a phase only to within half a frame of the later
    // interval, so a wider difference names two different moments.
    if (
      [phase.earlier, phase.current].some(
        (value: number): boolean => value < 0 || value > 1,
      ) ||
      Math.abs(phase.earlier - phase.current) > 0.5 / (current.fps * span)
    )
      return { success: false, type: "incomparable", reason: "phase" };
  }

  const displacement: IAutoMovieVector3 = {
    x: right.root.x - left.root.x,
    y: right.root.y - left.root.y,
    z: right.root.z - left.root.z,
  };
  return {
    success: true,
    match: matched.type,
    basis: "world-metres",
    displacement,
    distance: Math.hypot(displacement.x, displacement.y, displacement.z),
    ...(phase === undefined ? {} : { phase }),
    projection:
      earlier.projection === null || current.projection === null
        ? "unavailable"
        : earlier.projection === current.projection
          ? "same"
          : "different",
    earlier: left,
    current: right,
  };
}

type Fields = Readonly<Record<string, unknown>>;
type AdmissionSide = NonNullable<Root.ISided["side"]>;
type IAdmission =
  | IAdmitted
  | Root.IMissing
  | Root.IStale
  | Root.IUnsupported
  | Root.IIncomparable;
type IDrawnRow = IAutoMovieCaptureCellRecord &
  IAutoMovieCaptureCellRecord.IDrawn;

interface IAdmitted {
  readonly success: true;
  readonly fps: number;
  readonly witness: Root.IWitness;
  readonly projection: string | null;
}

interface ISample {
  readonly detail: IAutoMovieInspectionTrail.ISample;
  readonly root: IAutoMovieVector3;
}

const MAXIMUM_INPUT_FILES: number = 256;
const SHA256: RegExp = /^[a-f0-9]{64}$/u;

async function admitSide(
  input: Root.IInput,
  side: AdmissionSide,
  occurrence: Root.IOccurrence | undefined,
): Promise<IAdmission> {
  if (input.record === null)
    return { success: false, type: "missing", side, reason: "record" };
  if (input.manifest === null)
    return { success: false, type: "missing", side, reason: "manifest" };
  if (sha256(input.manifest) !== input.manifestSha256)
    return { success: false, type: "stale", side, reason: "manifest" };

  const manifest: Fields | null = readObject(input.manifest);
  if (manifest?.version !== 1 || !isDigest(manifest.recordSha256))
    return { success: false, type: "unsupported", side, reason: "manifest" };
  if (sha256(input.record) !== manifest.recordSha256)
    return { success: false, type: "stale", side, reason: "record" };

  const record: Root.IAdmittedRecord | null =
    AutoMovieEngineCaptureRecord.worldRoot(readObject(input.record));
  if (record === null)
    return { success: false, type: "unsupported", side, reason: "record" };
  const source: Root.ISource | undefined = record.source;
  if (source === undefined)
    return { success: false, type: "unsupported", side, reason: "source" };
  if (!sameSource(source, manifest.source))
    return { success: false, type: "stale", side, reason: "source" };

  // A metric uses one unambiguous still and one exact source-authorized root.
  const rows: readonly IAutoMovieCaptureCellRecord[] = record.rows.filter(
    (row: IAutoMovieCaptureCellRecord): boolean =>
      row.index === input.cellIndex,
  );
  if (rows.length === 0)
    return { success: false, type: "missing", side, reason: "cell" };
  if (rows.length !== 1 || !rows[0]!.success)
    return { success: false, type: "incomparable", side, reason: "cell" };
  const row: IDrawnRow = rows[0]!;
  const frame: number | null = row.time.frame;
  const seconds: number = row.time.seconds;
  const cue: Root.ICue | undefined =
    occurrence === undefined ? undefined : record.cue;
  if (occurrence !== undefined) {
    if (cue === undefined)
      return { success: false, type: "unsupported", side, reason: "cue" };
    if (
      cue.id !== occurrence.id ||
      cue.shot !== occurrence.shot ||
      cue.entry !== occurrence.entry ||
      cue.actor !== source.entity ||
      cue.globalTime !== seconds
    )
      return { success: false, type: "incomparable", side, reason: "cue" };
  } else if (frame === null)
    return { success: false, type: "incomparable", side, reason: "clock" };
  if (
    frame !== null &&
    (seconds >= record.durationSeconds || seconds !== frame / record.fps)
  )
    return { success: false, type: "incomparable", side, reason: "clock" };

  const found: readonly ISample[] = samplesAt(
    row.motionTrails ?? [],
    source.rootPath,
    seconds,
  );
  if (found.length === 0)
    return { success: false, type: "missing", side, reason: "sample" };
  if (found.length !== 1)
    return { success: false, type: "incomparable", side, reason: "sample" };
  const sample: ISample = found[0]!;
  const time: IAutoMovieInspectionDiagnostics.ITime = sample.detail.time;
  if (time.outputFrame !== (frame ?? undefined))
    return { success: false, type: "incomparable", side, reason: "clock" };
  if (
    cue !== undefined &&
    (sample.detail.entry !== cue.entry ||
      time.shot?.path !== cue.shot ||
      time.shot.seconds !== cue.shotTime)
  )
    return { success: false, type: "incomparable", side, reason: "cue" };

  // Producer snapshots bind the record to the source it actually measured.
  const inputs: readonly Root.IInputFile[] | null = readInputs(manifest.inputs);
  if (inputs === null)
    return { success: false, type: "unsupported", side, reason: "source" };
  if (
    inputs.some(
      (file: Root.IInputFile): boolean =>
        file.beforeSha256 !== file.afterSha256,
    ) ||
    hashValue(
      inputs.map((file: Root.IInputFile): readonly [string, string] => [
        file.file,
        file.beforeSha256,
      ]),
    ) !== source.manifestSha256
  )
    return { success: false, type: "stale", side, reason: "source" };
  for (const file of inputs) {
    const bytes: Uint8Array | null = await input.readSource(file.file);
    if (bytes === null)
      return { success: false, type: "missing", side, reason: "source" };
    if (sha256(bytes) !== file.beforeSha256)
      return { success: false, type: "stale", side, reason: "source" };
  }

  const fileSha256: string | undefined = row.fileSha256;
  if (!isDigest(fileSha256) || !record.files.includes(row.file))
    return { success: false, type: "unsupported", side, reason: "record" };
  const still: Uint8Array | null = await input.readStill(row.file);
  if (still === null)
    return { success: false, type: "missing", side, reason: "still" };
  if (sha256(still) !== fileSha256)
    return { success: false, type: "stale", side, reason: "still" };

  const witness: Root.IWitness = {
    subject: record.subject,
    cellIndex: row.index,
    source,
    recordSha256: manifest.recordSha256,
    file: row.file,
    fileSha256,
    time: row.time,
    sampleTime: time,
    ...(cue === undefined ? {} : { cue }),
    root: sample.root,
    sampleSha256: hashValue([
      manifest.recordSha256,
      source.manifestSha256,
      source.role,
      source.entity,
      source.rootPath,
      source.worldFrameSha256,
      row.index,
      row.file,
      fileSha256,
      seconds,
      frame,
      sample.detail.entry,
      time.shot?.path ?? null,
      time.shot?.seconds ?? null,
      cue?.id ?? null,
      cue?.source ?? null,
      cue?.kind ?? null,
      sample.root.x,
      sample.root.y,
      sample.root.z,
    ]),
  };
  return {
    success: true,
    fps: record.fps,
    witness,
    projection: cameraKey(row.camera),
  };
}

function samplesAt(
  trails: readonly IAutoMovieInspectionTrail[],
  path: string,
  seconds: number,
): readonly ISample[] {
  const matches: ISample[] = [];
  for (const trail of trails) {
    if (trail.path !== path || trail.motion === undefined) continue;
    for (const [index, detail] of trail.motion.samples.entries()) {
      if (detail.time.filmSeconds !== seconds) continue;
      const at: number = index * 3;
      matches.push({
        detail,
        root: {
          x: trail.positions[at]!,
          y: trail.positions[at + 1]!,
          z: trail.positions[at + 2]!,
        },
      });
      if (matches.length > 1) return matches;
    }
  }
  return matches;
}

function readInputs(value: unknown): readonly Root.IInputFile[] | null {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > MAXIMUM_INPUT_FILES
  )
    return null;
  const inputs: Root.IInputFile[] = [];
  const names: Set<string> = new Set();
  for (const item of value) {
    const fields: Fields | undefined = objectFields(item);
    if (
      fields === undefined ||
      typeof fields.file !== "string" ||
      !fields.file.split("/").every(AutoMovieEngineCaptureRecord.isFileName) ||
      !isDigest(fields.beforeSha256) ||
      !isDigest(fields.afterSha256) ||
      names.has(fields.file.toLowerCase())
    )
      return null;
    names.add(fields.file.toLowerCase());
    inputs.push({
      file: fields.file,
      beforeSha256: fields.beforeSha256,
      afterSha256: fields.afterSha256,
    });
  }
  return inputs;
}

function sameSource(recorded: Root.ISource, sealed: unknown): boolean {
  const source: Fields | undefined = objectFields(sealed);
  return (
    source !== undefined &&
    source.role === recorded.role &&
    source.entity === recorded.entity &&
    source.rootPath === recorded.rootPath &&
    source.worldFrameSha256 === recorded.worldFrameSha256 &&
    source.manifestSha256 === recorded.manifestSha256
  );
}

/* The fraction of a declared interval an output second lies at. */
function phaseOf(interval: Root.IPhaseInterval, seconds: number): number {
  return (seconds - interval.from) / (interval.to - interval.from);
}

/*
 * The exact projection key of a row's recorded camera, or null when the row
 * records no camera, the text is not a camera, or the camera predates its
 * projection identity.
 */
function cameraKey(camera: string | null): string | null {
  if (camera === null) return null;
  const decoded: IAutoMovieResult<IAutoMovieInspectionCamera> =
    decodeRecordedCamera(camera);
  return decoded.success
    ? AutoMovieRenderInspectionCamera.projectionKey(
        decoded.value.projectionIdentity,
      )
    : null;
}

/*
 * A JSON object read from UTF-8 bytes, or null when the bytes are not UTF-8,
 * not JSON or not an object. Only those decode failures, the strict decoder's
 * `TypeError` and the parser's `SyntaxError`, are taken as null.
 */
function readObject(bytes: Uint8Array): Fields | null {
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (error) {
    if (error instanceof TypeError || error instanceof SyntaxError) return null;
    throw error;
  }
  return objectFields(value) ?? null;
}

function objectFields(value: unknown): Fields | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Fields)
    : undefined;
}

function isDigest(value: unknown): value is string {
  return typeof value === "string" && SHA256.test(value);
}

function hashValue(value: unknown): string {
  return sha256(new TextEncoder().encode(JSON.stringify(value)));
}

function sha256(bytes: Uint8Array): string {
  return AutoMovieEnginePicture.digestAutoMovieBytes(bytes).slice(
    "sha256:".length,
  );
}
