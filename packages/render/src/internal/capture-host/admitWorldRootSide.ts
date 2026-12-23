import { AutoMovieGeometryCaptureRecord } from "@automovie/geometry";
import type {
  IAutoMovieCaptureCellRecord,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieRetainedWorldRootComparison,
} from "@automovie/interface";

import { createRecordedInspectionProjectionKey } from "../camera-inspection/createRecordedInspectionProjectionKey";
import { withFrameGrid } from "../encoded-timing/withFrameGrid";
import type { IWorldRootSample } from "./IWorldRootSample";
import type { WorldRootAdmission } from "./WorldRootAdmission";
import type { WorldRootAdmissionSide } from "./WorldRootAdmissionSide";
import type { WorldRootDrawnRow } from "./WorldRootDrawnRow";
import type { WorldRootFields } from "./WorldRootFields";
import { hashWorldRootValue } from "./hashWorldRootValue";
import { isWorldRootDigest } from "./isWorldRootDigest";
import { readWorldRootInputs } from "./readWorldRootInputs";
import { readWorldRootObject } from "./readWorldRootObject";
import { sameWorldRootSource } from "./sameWorldRootSource";
import { worldRootSamplesAt } from "./worldRootSamplesAt";
import { worldRootSha256 } from "./worldRootSha256";

export async function admitWorldRootSide(
  input: IAutoMovieRetainedWorldRootComparison.IInput,
  side: WorldRootAdmissionSide,
  occurrence: IAutoMovieRetainedWorldRootComparison.IOccurrence | undefined,
): Promise<WorldRootAdmission> {
  if (input.record === null)
    return { success: false, type: "missing", side, reason: "record" };
  if (input.manifest === null)
    return { success: false, type: "missing", side, reason: "manifest" };
  if (worldRootSha256(input.manifest) !== input.manifestSha256)
    return { success: false, type: "stale", side, reason: "manifest" };

  const manifest: WorldRootFields | null = readWorldRootObject(input.manifest);
  if (manifest?.version !== 1 || !isWorldRootDigest(manifest.recordSha256))
    return { success: false, type: "unsupported", side, reason: "manifest" };
  if (worldRootSha256(input.record) !== manifest.recordSha256)
    return { success: false, type: "stale", side, reason: "record" };

  const record: IAutoMovieRetainedWorldRootComparison.IAdmittedRecord | null =
    AutoMovieGeometryCaptureRecord.worldRoot(readWorldRootObject(input.record));
  if (record === null)
    return { success: false, type: "unsupported", side, reason: "record" };
  const source: IAutoMovieRetainedWorldRootComparison.ISource | undefined =
    record.source;
  if (source === undefined)
    return { success: false, type: "unsupported", side, reason: "source" };
  if (!sameWorldRootSource(source, manifest.source))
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
  const row: WorldRootDrawnRow = rows[0]!;
  const frame: number | null = row.time.frame;
  const seconds: number = row.time.seconds;
  const cue: IAutoMovieRetainedWorldRootComparison.ICue | undefined =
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
    (seconds >= record.durationSeconds ||
      withFrameGrid(record.fps, (grid) => grid.exact(seconds)) !== frame)
  )
    return { success: false, type: "incomparable", side, reason: "clock" };

  const found: readonly IWorldRootSample[] = worldRootSamplesAt(
    row.motionTrails ?? [],
    source.rootPath,
    seconds,
  );
  if (found.length === 0)
    return { success: false, type: "missing", side, reason: "sample" };
  if (found.length !== 1)
    return { success: false, type: "incomparable", side, reason: "sample" };
  const sample: IWorldRootSample = found[0]!;
  const time: IAutoMovieInspectionDiagnostics.ITime = sample.detail.time;
  if (time.outputFrame !== (frame ?? undefined))
    return { success: false, type: "incomparable", side, reason: "clock" };
  if (
    cue !== undefined &&
    (sample.detail.entry !== cue.entry ||
      time.shot?.path !== cue.shot ||
      time.shot.time !== cue.shotTime)
  )
    return { success: false, type: "incomparable", side, reason: "cue" };

  // Producer snapshots bind the record to the source it actually measured.
  const inputs:
    | readonly IAutoMovieRetainedWorldRootComparison.IInputFile[]
    | null = readWorldRootInputs(manifest.inputs);
  if (inputs === null)
    return { success: false, type: "unsupported", side, reason: "source" };
  if (
    inputs.some(
      (file: IAutoMovieRetainedWorldRootComparison.IInputFile): boolean =>
        file.beforeSha256 !== file.afterSha256,
    ) ||
    hashWorldRootValue(
      inputs.map(
        (
          file: IAutoMovieRetainedWorldRootComparison.IInputFile,
        ): readonly [string, string] => [file.file, file.beforeSha256],
      ),
    ) !== source.manifestSha256
  )
    return { success: false, type: "stale", side, reason: "source" };
  for (const file of inputs) {
    const bytes: Uint8Array | null = await input.readSource(file.file);
    if (bytes === null)
      return { success: false, type: "missing", side, reason: "source" };
    if (worldRootSha256(bytes) !== file.beforeSha256)
      return { success: false, type: "stale", side, reason: "source" };
  }

  const fileSha256: string | undefined = row.fileSha256;
  if (!isWorldRootDigest(fileSha256) || !record.files.includes(row.file))
    return { success: false, type: "unsupported", side, reason: "record" };
  const still: Uint8Array | null = await input.readStill(row.file);
  if (still === null)
    return { success: false, type: "missing", side, reason: "still" };
  if (worldRootSha256(still) !== fileSha256)
    return { success: false, type: "stale", side, reason: "still" };

  const witness: IAutoMovieRetainedWorldRootComparison.IWitness = {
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
    sampleSha256: hashWorldRootValue([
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
      time.shot?.time ?? null,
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
    projection: createRecordedInspectionProjectionKey(row.camera),
  };
}
