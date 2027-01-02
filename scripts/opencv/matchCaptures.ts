import type { IAutoMovieCaptureCellRecord } from "@automovie/interface";
import { isDeepStrictEqual } from "node:util";

interface IInput {
  record: unknown;
  path: string;
}

interface IStill {
  record: string;
  round: string | null;
  revision: string;
  index: number;
  view: string;
  pass: string;
  file: string;
  sha256: string;
  width: number;
  height: number;
  backend: string;
  time: IAutoMovieCaptureCellRecord["time"];
}

interface ICandidate {
  still: IStill;
  identity: Record<string, unknown>;
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function matrix(value: unknown): boolean {
  if (!Array.isArray(value) || value.length !== 16 || !value.every(Number.isFinite)) return false;
  // A camera cannot erase an entire input axis or output coordinate.
  for (let i = 0; i < 4; ++i) {
    if ([0, 1, 2, 3].every((j) => value[4 * i + j] === 0) ||
        [0, 1, 2, 3].every((j) => value[i + 4 * j] === 0)) return false;
  }
  return true;
}

function cameraIdentity(camera: unknown, width: number, height: number): unknown {
  if (!text(camera)) return null;
  let decoded: unknown;
  try {
    decoded = JSON.parse(camera);
  } catch {
    return null;
  }
  if (!object(decoded) || !object(decoded.projectionIdentity)) return null;
  const { view, ...settings } = decoded;
  const projection = decoded.projectionIdentity;
  if (!text(view) || projection.width !== width || projection.height !== height ||
      !matrix(projection.worldToView) || !matrix(projection.viewToClip) ||
      !Number.isInteger(projection.layers)) return null;
  // A fixed repeat request can name the same resolved camera differently.
  return settings;
}

function readMasks(input: IInput, missing: string[]): ICandidate[] {
  const { record, path } = input;
  if (!object(record) || record.state !== "complete" || !text(record.revision) ||
      !object(record.subject) || !text(record.subject.name) ||
      !Number.isFinite(record.subject.durationSeconds) || !Number.isFinite(record.subject.fps) ||
      !Array.isArray(record.request) || !record.request.every((entry) =>
        Array.isArray(entry) && entry.length === 2 && text(entry[0]) && typeof entry[1] === "string") ||
      !Array.isArray(record.files) || !Array.isArray(record.rows)) {
    missing.push(`${path} needs a complete capture record with its subject, request and files.`);
    return [];
  }
  const { width, height } = record.subject;
  if (typeof width !== "number" || typeof height !== "number" ||
      !Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) {
    missing.push(`${path} has an invalid subject raster.`);
    return [];
  }
  // The resolved camera identifies the view. Round names and comparison tolerance do not affect drawing.
  const request = record.request.filter(([key]) =>
    !["out", "views", "round", "compare", "tolerance"].includes(key));
  const round = record.request.find(([key]) => key === "round")?.[1] ?? null;
  const masks: ICandidate[] = [];
  const files = new Map<string, number>();
  for (const file of record.files)
    if (text(file)) files.set(file, (files.get(file) ?? 0) + 1);
  const claims = new Map<string, number>();
  for (const row of record.rows)
    if (object(row) && text(row.file))
      claims.set(row.file, (claims.get(row.file) ?? 0) + 1);
  for (const row of record.rows) {
    if (!object(row) || !text(row.pass)) {
      missing.push(`${path} has a row without a pass.`);
      continue;
    }
    if (row.pass !== "mask") continue;
    const label = `${path} row ${row.index} (${row.view})`;
    if (row.success !== true) {
      missing.push(`${label} failed. ${row.cause ?? "Redraw the mask."}`);
      continue;
    }
    if (!text(row.backend) || /^(unknown|unavailable|null|undefined)$/i.test(row.backend.trim())) {
      missing.push(`${label} has no known renderer backend.`);
      continue;
    }
    const camera = cameraIdentity(row.camera, width, height);
    if (!camera) {
      missing.push(`${label} needs a resolved camera projection at ${width} × ${height}.`);
      continue;
    }
    if (!text(row.file) || /[\\/:\0]/u.test(row.file) || !/\.png$/i.test(row.file) ||
        files.get(row.file) !== 1 || claims.get(row.file) !== 1 ||
        !text(row.fileSha256) || !/^[a-f0-9]{64}$/.test(row.fileSha256)) {
      missing.push(`${label} needs a unique recorded PNG and its SHA-256.`);
      continue;
    }
    if (!text(row.view) || typeof row.index !== "number" || !Number.isSafeInteger(row.index) ||
        row.index < 0 || !object(row.time) || typeof row.time.seconds !== "number" ||
        !Number.isFinite(row.time.seconds) || row.time.seconds < 0 ||
        !(row.time.frame === null || (typeof row.time.frame === "number" &&
          Number.isSafeInteger(row.time.frame) && row.time.frame >= 0)) ||
        !object(row.selection) || !Array.isArray(row.selection.parts) ||
        !row.selection.parts.every(text) || !(row.selection.kind === "whole" ||
          ((row.selection.kind === "alone" || row.selection.kind === "neighbours") && text(row.selection.unit)))) {
      missing.push(`${label} needs the original view, clock and selection.`);
      continue;
    }
    const model = object(row.inspection) && object(row.inspection.model)
      ? row.inspection.model : undefined;
    const section = object(record.section) ? record.section : undefined;
    masks.push({
      still: {
        record: path, round, revision: record.revision, index: row.index, view: row.view,
        pass: row.pass, file: row.file, sha256: row.fileSha256, width, height,
        backend: row.backend, time: { seconds: row.time.seconds, frame: row.time.frame },
      },
      identity: {
        subject: record.subject, request, camera, backend: row.backend, time: row.time,
        selection: row.selection, resolved: row.resolved, stage: row.stage, cue: record.playedCue,
        pose: model?.pose, lighting: model?.lighting, sectionPose: section?.pose, lights: section?.lights,
      },
    });
  }
  if (!masks.length) missing.push(`${path} has no usable mask cells.`);
  return masks;
}

interface IGroup {
  cell: ICandidate;
  count: number;
}

/** Index simultaneous views independently. Exact comparison resolves key collisions. */
function groupCells(cells: ICandidate[]): Map<ICandidate, IGroup> {
  const index = new Map<string, IGroup[]>();
  const groups = new Map<ICandidate, IGroup>();
  for (const cell of cells) {
    const { camera, selection, stage, resolved } = cell.identity;
    const key = JSON.stringify([cell.still.time, camera, selection, stage, resolved],
      (_, value) => object(value)
        ? Object.fromEntries(Object.keys(value).sort().map((name) => [name, value[name]]))
        : value);
    const bucket = index.get(key) ?? [];
    let group = bucket.find((item) => isDeepStrictEqual(item.cell.identity, cell.identity));
    if (!group) {
      group = { cell, count: 0 };
      bucket.push(group);
      index.set(key, bucket);
    }
    ++group.count;
    groups.set(cell, group);
  }
  return groups;
}

/** Match by the drawn inputs, independently of sheet order and file names. */
export function matchCaptures(before: IInput, after: IInput): {
  pairs: { before: IStill; after: IStill }[];
  missing: string[];
} {
  const missing: string[] = [];
  const left = readMasks(before, missing);
  const right = readMasks(after, missing);
  const groups = groupCells([...left, ...right]);
  const later = new Map(right.map((cell) => [groups.get(cell)!, cell]));
  const pairs: { before: IStill; after: IStill }[] = [];
  const used = new Set<ICandidate>();
  for (const cell of left) {
    const group = groups.get(cell)!;
    const match = later.get(group);
    if (group.count !== 2 || !match) {
      missing.push(`${before.path} row ${cell.still.index} (${cell.still.view}) needs one match with the same subject, request, camera, raster, backend, selection, pose, lighting and time.`);
      continue;
    }
    used.add(match);
    pairs.push({ before: cell.still, after: match.still });
  }
  for (const cell of right)
    if (!used.has(cell)) missing.push(`${after.path} row ${cell.still.index} (${cell.still.view}) has no unique earlier mask.`);
  return { pairs, missing };
}
