import type { IAutoMovieCaptureCompleteRecord, IAutoMovieInspectionCamera } from "@automovie/interface";
import { isDeepStrictEqual } from "node:util";

import type { IHumanInspectionView } from "../../test/src/internal/inspection/human/IHumanInspectionView.ts";
import { selectHumanBodyRegions } from "../../test/src/internal/inspection/human/selectHumanBodyRegions.ts";
import { selectHumanHeadRegions } from "../../test/src/internal/inspection/human/selectHumanHeadRegions.ts";
import { matchCaptures } from "./matchCaptures.ts";

type Input = Parameters<typeof matchCaptures>[0];
type Still = ReturnType<typeof matchCaptures>["pairs"][number]["before"];
type Direction = IHumanInspectionView["direction"];
type Camera = IAutoMovieInspectionCamera;

// These are the named, age-checked adult subjects in the neutral shape module.
// Naked default subjects and arbitrary props have no such provenance.
const ADULTS = new Set(["caio.shape", "imani.shape", "hana.shape", "tomas.shape"]);
const VIEWS: readonly Direction[] = ["front", "back", "left", "right", "leftOblique", "rightOblique"];

/** Route even an unsupported shape to Human so it cannot fall back to generic measurement. */
export function isHumanCapture(record: unknown): boolean {
  const name = (record as Partial<IAutoMovieCaptureCompleteRecord> | null)?.subject?.name;
  return typeof name === "string" && /(^|\.)shape(?:\.|$)/u.test(name);
}

/** Direction of the camera in the neutral stage's +X left, +Y up, +Z forward frame. */
function directionOf({ position, target }: Camera): Direction | undefined {
  const x = position.x - target.x;
  const y = position.y - target.y;
  const z = position.z - target.z;
  if (y < 0 && z > 0 && x === 0) return "belowFront";
  if (y !== 0) return;
  if (x === 0) return z > 0 ? "front" : z < 0 ? "back" : undefined;
  if (z === 0) return x > 0 ? "left" : "right";
  if (z > 0) return x > 0 ? "leftOblique" : "rightOblique";
  return;
}

/** The fixed cases used for the two 1.68 m adults, in world metres. */
function regionOf(camera: Camera): string {
  const { target, metresPerPixel } = camera;
  if (target.x !== 0 || target.z !== 0) return "unclassified";
  for (const [height, scale, name] of [
    [0.84, 0.0019, "whole"], [1.54, 0.00036, "head"], [1.29, 0.0008, "trunk"],
    [0.84, 0.0008, "pelvis"], [0.48, 0.00057, "knee"], [0.13, 0.0006, "foot"],
    [0.81, 0.00055, "left-hand"],
  ] as const) if (target.y === height && metresPerPixel === scale) return name;
  return "unclassified";
}

function readView(input: Input, still: Still, missing: string[]): IHumanInspectionView | undefined {
  // The generic reader admitted the journal, file, time, raster and both applied matrices.
  const record = input.record as IAutoMovieCaptureCompleteRecord;
  const fail = (cause: string) => {
    missing.push(`${input.path} row ${still.index} ${cause}`);
    return undefined;
  };
  const rows = record.rows.filter((row) => row?.index === still.index);
  const row = rows[0];
  if (rows.length !== 1 || !row?.success || row.file !== still.file || !row.camera)
    return fail("has no unique still at this index.");
  if (!ADULTS.has(record.subject.name) || record.video || record.playedCue || row.stage !== undefined ||
    record.subject.fps !== 30 || record.subject.durationSeconds !== 1 / 30 ||
    row.time.seconds !== 0 || row.time.frame !== 0)
    return fail("needs a named neutral adult shape at its native frame zero.");
  if (row.selection.kind !== "whole" || row.selection.parts.length || row.undrawn?.length ||
    row.source || !Array.isArray(row.resolved) || row.resolved.some((r) => !r || r.role !== "focus" || !(r.count > 0)) ||
    record.request.some(([key, value]) => value && [
      "hide", "parts", "marks", "layers", "section", "color", "label", "underlay", "props",
    ].includes(key)))
    return fail("needs an unannotated whole surface without hidden or undrawn parts.");
  const camera = JSON.parse(row.camera) as Camera;
  const { metresPerPixel, near, far } = camera;
  const { width, height, worldToView, viewToClip, layers } = camera.projectionIdentity!;
  if (camera.projection !== "orthographic" || camera.fovDeg !== null ||
    metresPerPixel === null || !Number.isFinite(metresPerPixel) || metresPerPixel <= 0 ||
    !Number.isFinite(near) || !Number.isFinite(far) || near < 0 || far <= near ||
    ![camera.position, camera.target, camera.up].every((v) => v && [v.x, v.y, v.z].every(Number.isFinite)) ||
    !(Math.hypot(camera.up.x, camera.up.y, camera.up.z) > 0) ||
    !worldToView.some(Boolean) || !viewToClip.some(Boolean))
    return fail("needs a resolved orthographic pose, clip range and positive scale.");
  const direction = directionOf(camera);
  if (!direction) return fail("does not show a supported anatomical direction.");
  const projectionKey = JSON.stringify([width, height, worldToView, viewToClip, layers]);
  const view: IHumanInspectionView = {
    subject: record.subject.name, view: still.view, sha256: still.sha256, pass: still.pass,
    width, height, projectionKey, metresPerPixel, pose: "neutral", direction,
    region: regionOf(camera), landmarks: {},
  };
  // The capture record can carry owner observations. Do not use labels, a
  // different pass's landmarks or a guessed mirror to fill an occluded side.
  const observations = record.section?.humanInspection;
  if (!Array.isArray(observations)) return view;
  const same = observations.filter((item) => item?.sha256 === view.sha256 &&
    item.projectionKey === projectionKey && item.subject === view.subject &&
    item.pose === view.pose && item.pass === view.pass && item.frame === 0);
  const landmarks = same[0]?.landmarks;
  if (same.length !== 1 || !landmarks || typeof landmarks !== "object" || Array.isArray(landmarks)) return view;
  const points = Object.entries(landmarks as IHumanInspectionView["landmarks"]).filter(([, point]) =>
    point && Number.isFinite(point.x) && Number.isFinite(point.y) && typeof point.visible === "boolean" &&
    typeof point.source === "string" && point.source.trim().length > 0);
  return { ...view, landmarks: Object.fromEntries(points) };
}

/**
 * Only the unlit semantic pass is comparable without a light record.
 * A neutral shape has one static placement. No mask supplies evidence for
 * bending, twisting, an occluded landmark or the appearance of a lit surface.
 */
export function matchHumanCaptures(before: Input, after: Input) {
  const { pairs: candidates, missing } = matchCaptures(before, after);
  const coverage = new Set<string>();
  const pairs = candidates.flatMap((pair) => {
    const left = readView(before, pair.before, missing);
    const right = readView(after, pair.after, missing);
    if (!left || !right) return [];
    const a = before.record as IAutoMovieCaptureCompleteRecord;
    const b = after.record as IAutoMovieCaptureCompleteRecord;
    if (left.projectionKey !== right.projectionKey || left.metresPerPixel !== right.metresPerPixel ||
      left.direction !== right.direction || left.region !== right.region ||
      !isDeepStrictEqual(a.section?.lights, b.section?.lights) ||
      !isDeepStrictEqual(a.section?.pose, b.section?.pose) ||
      (a.section?.pose !== undefined && a.section.pose !== "neutral")) {
      missing.push(`${pair.before.file} and ${pair.after.file} differ in camera, scale, lights or neutral pose.`);
      return [];
    }
    coverage.add(left.region + "/" + left.direction);
    const attach = (still: Still, view: IHumanInspectionView) => ({
      ...still, inspection: view, lighting: "unlit semantic mask" as const,
      regions: [...selectHumanHeadRegions(view), ...selectHumanBodyRegions(view)],
    });
    return [{ before: attach(pair.before, left), after: attach(pair.after, right) }];
  });
  const uncovered = ["bend", "twist", "lit surface", "normals", "wireframe", "sections"];
  for (const region of ["whole", "head"]) {
    for (const direction of region === "head" ? [...VIEWS, "belowFront"] : VIEWS)
      if (!coverage.has(region + "/" + direction)) uncovered.push(region + "/" + direction);
  }
  for (const request of ["trunk/front", "pelvis/back", "knee/front", "foot/front", "left-hand/left"])
    if (!coverage.has(request)) uncovered.push(request);
  return { pairs, missing, uncovered };
}
