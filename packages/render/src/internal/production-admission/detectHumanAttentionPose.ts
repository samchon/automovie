import { withFrameGrid } from "../encoded-timing/withFrameGrid";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { countEncodedFrames } from "../encoded-timing/countEncodedFrames";
import type { IProjectedMotionInterval } from "./IProjectedMotionInterval";

interface IRhythmHoldSpan {
  readonly subject?: unknown;
  readonly start?: unknown;
  readonly end?: unknown;
}

interface IAttentionPerformanceLike {
  readonly end?: number;
  readonly performers?: readonly { readonly subject?: unknown }[];
  readonly bones?: (subject: string) => (t: number) => IAutoMovieResolvedBones;
}

const SAMPLE_STEP_SECONDS: number = 0.25;
const MIN_ATTENTION_DURATION_SECONDS: number = 1.5;
const MAX_STILL_SPEED_MPS: number = 0.03;
const TRUNK_UPRIGHT_COS: number = Math.cos((12 * Math.PI) / 180);
const KNEE_STRAIGHT_COS: number = Math.cos((15 * Math.PI) / 180);
const ARM_DOWN_COS: number = Math.cos((22 * Math.PI) / 180);
const ELBOW_STRAIGHT_COS: number = Math.cos((22 * Math.PI) / 180);

/**
 * Detect performers holding a rigid upright attention pose (straight knees and
 * both straight arms hanging still at their sides) for at least 1.5 s without a
 * declared hold beat, and project each span as a non-blocking `acting-rhythm`
 * warning matching `projectMotionDiagnostics`'s interval semantics.
 */
export function detectHumanAttentionPose(
  source: unknown,
  fps: number,
  duration: number,
):
  | ((
      filmTime: number,
      window?: IAutoMovieInspectionDiagnostics.IInterval,
      exact?: boolean,
    ) => Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">)
  | undefined {
  if (
    source === null ||
    typeof source !== "object" ||
    !("performance" in
    source)
  )
    return undefined;
  const perf: IAttentionPerformanceLike | undefined =
    source.performance !== null && typeof source.performance === "object"
      ? (source.performance as IAttentionPerformanceLike)
      : undefined;
  if (
    perf === undefined ||
    !Array.isArray(perf.performers) ||
    typeof perf.bones !== "function" ||
    typeof perf.end !== "number" ||
    !Number.isFinite(perf.end)
  )
    return undefined;
  const perfStart: number =
    "start" in source && typeof source.start === "number" && Number.isFinite(source.start)
      ? source.start
      : 0;
  const perfEnd: number =
    "end" in source && typeof source.end === "number" && Number.isFinite(source.end)
      ? Math.min(source.end, perf.end)
      : perf.end;
  if (perfEnd - perfStart < MIN_ATTENTION_DURATION_SECONDS) return undefined;

  const pathMap: Readonly<Record<string, string>> =
    "paths" in source && source.paths !== null && typeof source.paths === "object"
      ? (source.paths as Readonly<Record<string, string>>)
      : {};
  const holdsList: readonly IRhythmHoldSpan[] =
    "rhythm" in source &&
    source.rhythm !== null &&
    typeof source.rhythm === "object" &&
    "holds" in source.rhythm &&
    Array.isArray(source.rhythm.holds)
      ? (source.rhythm.holds as readonly IRhythmHoldSpan[])
      : [];

  const lastFrame: number = Math.max(0, countEncodedFrames(fps, duration) - 1);
  function frameAt(second: number): number {
    return Math.max(0, Math.min(lastFrame, withFrameGrid(fps, (grid) => grid.frame(Math.max(0, second)))));
  }

  const intervals: IProjectedMotionInterval[] = [];
  const coverage: Map<string, IAutoMovieInspectionDiagnostics.ICoverage> = new Map();
  let findingIndex: number = 0;

  for (const person of perf.performers) {
    if (typeof person?.subject !== "string") continue;
    const subject: string = person.subject;
    const subjectPath: string =
      typeof pathMap[subject] === "string" ? pathMap[subject]! : subject;
    const readBones = perf.bones(subject);
    const subjectHolds: readonly { start: number; end: number }[] = holdsList
      .filter(
        (h: IRhythmHoldSpan): boolean =>
          h.subject === subject &&
          typeof h.start === "number" &&
          typeof h.end === "number" &&
          h.end > h.start,
      )
      .map((h: IRhythmHoldSpan): { start: number; end: number } => ({
        start: h.start as number,
        end: h.end as number,
      }));
    function isHeld(mid: number): boolean {
      for (const h of subjectHolds)
        if (h.start <= mid && mid <= h.end) return true;
      return false;
    }

    let prevT: number = perfStart;
    let prevBones: IAutoMovieResolvedBones = readBones(prevT);
    let prevAttention: IAutoMovieVector3 | null = isAttentionPosture(prevBones);
    let spanStart: number | undefined;
    let spanEnd: number = prevT;
    let spanPoint: IAutoMovieVector3 | undefined;

    function flushSpan(): void {
      if (spanStart === undefined || spanPoint === undefined) return;
      const spanDuration: number = spanEnd - spanStart;
      if (spanDuration >= MIN_ATTENTION_DURATION_SECONDS) {
        const startFilm: number = Math.max(0, spanStart - perfStart);
        const endFilm: number = Math.min(duration, spanEnd - perfStart);
        if (endFilm >= 0 && startFilm <= duration) {
          const interval: IAutoMovieInspectionDiagnostics.IInterval = {
            start: startFilm,
            end: endFilm,
          };
          const key: string = JSON.stringify([
            subject,
            "attention-pose",
            findingIndex++,
          ]);
          const finding: IAutoMovieInspectionDiagnostics.IFinding = {
            check: "acting-rhythm",
            key,
            code: "attention-pose",
            paths: [subjectPath],
            category: "warning",
            confidence: "confirmed",
            message:
              "Performer holds a rigid upright attention pose with straight arms at the sides. Give them an athletic stance, weight shift, or active gesture.",
            witness: {
              time: { filmTime: endFilm },
              point: { x: spanPoint.x, y: spanPoint.y, z: spanPoint.z },
              interval,
              rank: spanDuration,
              measurements: [
                {
                  name: "duration",
                  value: spanDuration,
                  limit: MIN_ATTENTION_DURATION_SECONDS,
                  unit: "s",
                },
              ],
            },
          };
          coverage.set(key, {
            check: finding.check,
            key,
            paths: finding.paths,
            required: false,
            success: true,
          });
          const { point: _point, ...summaryWitness } = finding.witness;
          intervals.push({
            finding,
            summary: { ...finding, witness: summaryWitness },
            firstFrame: frameAt(startFilm),
            endFrame: frameAt(endFilm),
            witnessFrame: frameAt(endFilm),
          });
        }
      }
      spanStart = undefined;
      spanPoint = undefined;
    }

    for (
      let t: number = perfStart +
      SAMPLE_STEP_SECONDS;
      t <= perfEnd + 1e-9;
      t += SAMPLE_STEP_SECONDS
    ) {
      const clamped: number = t > perfEnd ? perfEnd : t;
      const dt: number = clamped - prevT;
      if (dt <= 1e-6) break;
      const currBones: IAutoMovieResolvedBones = readBones(clamped);
      const currAttention: IAutoMovieVector3 | null = isAttentionPosture(
        currBones,
      );
      const mid: number = (prevT + clamped) * 0.5;
      if (
        prevAttention !== null &&
        currAttention !== null &&
        !isHeld(mid) &&
        movedWithin(prevBones, currBones, dt * MAX_STILL_SPEED_MPS)
      ) {
        if (spanStart === undefined) spanStart = prevT;
        spanEnd = clamped;
        spanPoint = currAttention;
      } else {
        flushSpan();
      }
      prevT = clamped;
      prevBones = currBones;
      prevAttention = currAttention;
      if (clamped >= perfEnd) break;
    }
    flushSpan();
  }

  if (intervals.length === 0) return undefined;
  return (
    filmTime: number,
    window?: IAutoMovieInspectionDiagnostics.IInterval,
    exact: boolean = false,
  ): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> => {
    const frame: number = frameAt(filmTime);
    const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
    for (
      const { finding, summary, firstFrame, endFrame, witnessFrame } of
      intervals
    ) {
      if (window !== undefined) {
        const interval: IAutoMovieInspectionDiagnostics.IInterval = finding.witness.interval!;
        if (interval.start < window.end && interval.end >= window.start)
          findings.push(
            interval.end >= window.start && interval.end < window.end ? finding : summary,
          );
      } else if (exact) {
        const interval: IAutoMovieInspectionDiagnostics.IInterval = finding.witness.interval!;
        if (filmTime >= interval.start && filmTime <= interval.end)
          findings.push(filmTime === interval.end ? finding : summary);
      } else if (frame >= firstFrame && frame <= endFrame) {
        findings.push(frame === witnessFrame ? finding : summary);
      }
    }
    return { findings, coverage: [...coverage.values()] };
  };
}

function unitCos(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): number {
  const ux: number = b.x - a.x;
  const uy: number = b.y - a.y;
  const uz: number = b.z - a.z;
  const vx: number = c.x - b.x;
  const vy: number = c.y - b.y;
  const vz: number = c.z - b.z;
  const ul: number = Math.hypot(ux, uy, uz);
  const vl: number = Math.hypot(vx, vy, vz);
  if (ul <= 1e-6 || vl <= 1e-6) return -1;
  return (ux * vx + uy * vy + uz * vz) / (ul * vl);
}

function posOf(
  bones: IAutoMovieResolvedBones,
  index: number,
): IAutoMovieVector3 | undefined {
  const bone: IAutoMovieResolvedBone | undefined = bones[index];
  return bone?.worldPosition;
}

function isAttentionPosture(
  bones: IAutoMovieResolvedBones,
): IAutoMovieVector3 | null {
  const hips = posOf(bones, AutoMovieGeometryBoneIndex.hips);
  const chest =
    posOf(bones, AutoMovieGeometryBoneIndex.upperChest) ??
    posOf(bones, AutoMovieGeometryBoneIndex.chest);
  const lShoulder = posOf(bones, AutoMovieGeometryBoneIndex.leftUpperArm);
  const lElbow = posOf(bones, AutoMovieGeometryBoneIndex.leftLowerArm);
  const lHand = posOf(bones, AutoMovieGeometryBoneIndex.leftHand);
  const rShoulder = posOf(bones, AutoMovieGeometryBoneIndex.rightUpperArm);
  const rElbow = posOf(bones, AutoMovieGeometryBoneIndex.rightLowerArm);
  const rHand = posOf(bones, AutoMovieGeometryBoneIndex.rightHand);
  const lHip = posOf(bones, AutoMovieGeometryBoneIndex.leftUpperLeg);
  const lKnee = posOf(bones, AutoMovieGeometryBoneIndex.leftLowerLeg);
  const lFoot = posOf(bones, AutoMovieGeometryBoneIndex.leftFoot);
  const rHip = posOf(bones, AutoMovieGeometryBoneIndex.rightUpperLeg);
  const rKnee = posOf(bones, AutoMovieGeometryBoneIndex.rightLowerLeg);
  const rFoot = posOf(bones, AutoMovieGeometryBoneIndex.rightFoot);
  if (
    hips === undefined || chest === undefined ||
    lShoulder === undefined || lElbow === undefined || lHand === undefined ||
    rShoulder === undefined || rElbow === undefined || rHand === undefined ||
    lHip === undefined || lKnee === undefined || lFoot === undefined ||
    rHip === undefined || rKnee === undefined || rFoot === undefined
  )
    return null;

  const trunkLen: number = Math.hypot(
    chest.x - hips.x,
    chest.y - hips.y,
    chest.z - hips.z,
  );
  if (trunkLen <= 1e-4 || (chest.y -
    hips.y) / trunkLen < TRUNK_UPRIGHT_COS)
    return null;

  const lLegLen: number = Math.hypot(
    lHip.x - lFoot.x,
    lHip.y - lFoot.y,
    lHip.z - lFoot.z,
  );
  const rLegLen: number = Math.hypot(
    rHip.x - rFoot.x,
    rHip.y - rFoot.y,
    rHip.z - rFoot.z,
  );
  if (
    lLegLen <= 1e-4 || rLegLen <= 1e-4 ||
    hips.y - lFoot.y < 0.5 * lLegLen || hips.y - rFoot.y < 0.5 * rLegLen ||
    unitCos(lHip, lKnee, lFoot) < KNEE_STRAIGHT_COS ||
    unitCos(rHip, rKnee, rFoot) < KNEE_STRAIGHT_COS
  )
    return null;

  const lUpperLen: number = Math.hypot(
    lElbow.x - lShoulder.x,
    lElbow.y - lShoulder.y,
    lElbow.z - lShoulder.z,
  );
  const rUpperLen: number = Math.hypot(
    rElbow.x - rShoulder.x,
    rElbow.y - rShoulder.y,
    rElbow.z - rShoulder.z,
  );
  if (
    lUpperLen <= 1e-4 || rUpperLen <= 1e-4 ||
    (lElbow.y - lShoulder.y) / lUpperLen > -ARM_DOWN_COS ||
    (rElbow.y - rShoulder.y) / rUpperLen > -ARM_DOWN_COS ||
    unitCos(lShoulder, lElbow, lHand) < ELBOW_STRAIGHT_COS ||
    unitCos(rShoulder, rElbow, rHand) < ELBOW_STRAIGHT_COS ||
    lHand.y > hips.y + 0.12 ||
    rHand.y > hips.y + 0.12
  )
    return null;

  return chest;
}

function movedWithin(
  prev: IAutoMovieResolvedBones,
  curr: IAutoMovieResolvedBones,
  maxDist: number,
): boolean {
  for (const index of [
    AutoMovieGeometryBoneIndex.chest,
    AutoMovieGeometryBoneIndex.leftHand,
    AutoMovieGeometryBoneIndex.rightHand,
  ]) {
    const a = posOf(prev, index);
    const b = posOf(curr, index);
    if (a === undefined || b === undefined) return false;
    if (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > maxDist) return false;
  }
  return true;
}
