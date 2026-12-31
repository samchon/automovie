import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { classifyDeliveryInterval } from "./classifyDeliveryInterval";
import { compareDeliveryTimestamps } from "./compareDeliveryTimestamps";
import { deliveryCoversFilm } from "./deliveryCoversFilm";
import { deliveryDetectorJudges } from "./deliveryDetectorJudges";
import { deliveryDurationAtLeast } from "./deliveryDurationAtLeast";
import { deliveryLoudnessFindings } from "./deliveryLoudnessFindings";
import { deliveryOutputFrame } from "./deliveryOutputFrame";
import { deliveryReferenceWindows } from "./deliveryReferenceWindows";
import { listDeliveryTracks } from "./listDeliveryTracks";
import { mergeDeliveryAllowances } from "./mergeDeliveryAllowances";
import { validDeliveryRatio } from "./validDeliveryRatio";
import { validDeliveryTimestamp } from "./validDeliveryTimestamp";

/**
 * Checks the intervals each detector found in the decoded presentation, such as
 * black, frozen and silent ones. An allowance for a detector without thresholds
 * throws, and an observation of one is invalid.
 *
 * The picture and each sound track are judged in the order of the file. Where
 * the commission lists its sound tracks, one that is absent, stands in another's
 * place or was not ordered is a finding that names its role.
 *
 * Each interval is compared with the encoder's own input (the drawn frames or
 * the padded sound track of the same place, measured the same way). Where the input does not show
 * the condition, encoding introduced it, and an authored allowance does not
 * cover it. Where the input shows it, it is intentional inside an allowance and
 * drawn outside one. An input that could not be measured leaves its stream's
 * intervals unclassified; without any input to compare, an allowance alone
 * decides. Unexpected and unclassified intervals always block; drawn ones
 * block unless the production waives authored approval. When the commission
 * carries loudness targets, the decoded audio's measured integrated loudness
 * must lie within the tolerance of the target and its true peak at or under
 * the maximum; each miss blocks with the measured value. The audit reads the
 * decoded delivery, because lossy encoding can raise true peak above the value
 * before encoding. Findings retain the effective thresholds and the source
 * evidence needed to reproduce the audit.
 *
 * @param props The hashed artifact, commissioned clock, decoded stream evidence
 *   and the reference measurement of the encoder's input.
 * @returns The coverage and content findings and whether they permit delivering
 *   the artifact.
 */
export function auditDeliveryContent(
  props: IAutoMovieDeliveryContentAudit.IProps,
): IAutoMovieDeliveryContentAudit.IResult {
  const { source, expected, thresholds } = props;
  if (
    source.file.length === 0 ||
    expected.frameCount < 1 ||
    !validDeliveryRatio(expected.frameRate)
  )
    throw new Error("Invalid delivery artifact identity or commissioned clock");

  for (const settings of Object.values(thresholds)) {
    const { minimumDuration, levels } = settings;
    if (!validDeliveryTimestamp(minimumDuration) || minimumDuration.ticks < 0)
      throw new Error("Invalid delivery detector duration");
    for (const level of [
      ...Object.values(settings),
      ...Object.values(levels ?? {}),
    ])
      if (typeof level === "number" && (level < 0 || level > 1))
        throw new Error("Invalid delivery detector threshold");
  }
  for (const { detector } of expected.allowances ?? [])
    if (!Object.hasOwn(thresholds, detector))
      throw new Error(
        `A delivery allowance names the detector "${detector}", which has no thresholds; they name ${Object.keys(thresholds).join(", ")}`,
      );

  if (expected.loudness !== undefined && expected.loudness.toleranceLu < 0)
    throw new Error("Invalid delivery loudness targets");

  const [frames, seconds] = expected.frameRate;
  const filmEnd: IAutoMovieDeliveryContentAudit.ITimestamp = {
    ticks: expected.frameCount,
    timeBase: [seconds, frames],
  };
  const allowances = mergeDeliveryAllowances(
    expected.allowances ?? [],
    filmEnd,
  );
  const strict = expected.contentRequired !== false;
  const findings: IAutoMovieDeliveryContentAudit.IFinding[] = [];
  for (const { media, stream, reference, required, role, misplaced } of
    listDeliveryTracks(props)) {
    const drawn =
      reference === undefined
        ? undefined
        : deliveryReferenceWindows(media, reference, filmEnd, thresholds);
    const named = role === undefined ? {} : { role };
    if (!stream.success && stream.type === "missing") {
      if (required)
        findings.push({
          kind: "missing-stream",
          blocking: true,
          media,
          ...named,
          reason: "The commissioned stream is absent",
        });
      continue;
    }
    if (!stream.success && stream.type === "uncovered") {
      findings.push({
        kind: "uncovered",
        blocking: required,
        media,
        ...named,
        reason: stream.reason,
      });
      continue;
    }
    if (misplaced !== undefined) {
      findings.push({
        kind: misplaced.kind,
        blocking: true,
        media,
        streamIndex: stream.index,
        ...named,
        reason: misplaced.reason,
      });
      if (misplaced.kind === "extra-stream") continue;
    }
    if (!deliveryCoversFilm(media, stream, filmEnd)) {
      findings.push({
        kind: "timing-mismatch",
        blocking: true,
        media,
        streamIndex: stream.index,
        ...named,
        reason:
          "The decoded stream does not cover the commissioned presentation",
      });
      continue;
    }

    const positions: Map<IAutoMovieDeliveryContentAudit.Detector, [number, number]> = new Map();
    for (const observation of stream.observations) {
      const { detector, start } = observation;
      const end = observation.end ?? stream.end;
      if (
        !deliveryDetectorJudges(detector, media, thresholds) ||
        !validDeliveryTimestamp(start) ||
        !validDeliveryTimestamp(end) ||
        start.ticks < 0 ||
        compareDeliveryTimestamps(start, end) >= 0 ||
        compareDeliveryTimestamps(end, stream.end) > 0
      ) {
        findings.push({
          kind: "invalid-observation",
          blocking: true,
          media,
          streamIndex: stream.index,
          ...named,
          reason: "The detector interval does not belong to the decoded stream",
        });
        continue;
      }
      const usableEnd =
        compareDeliveryTimestamps(end, filmEnd) > 0 ? filmEnd : end;
      const minimum = thresholds[detector]!.minimumDuration;
      if (
        compareDeliveryTimestamps(start, usableEnd) >= 0 ||
        !deliveryDurationAtLeast(start, usableEnd, minimum)
      )
        continue;

      let position: [number, number] | undefined = positions.get(detector);
      if (!position) {
        position = [0, 0];
        positions.set(detector, position);
      }
      for (const piece of classifyDeliveryInterval(
        { start, end: usableEnd },
        allowances.get(detector) ?? [],
        drawn === undefined || drawn === null
          ? drawn
          : (drawn.get(detector) ?? []),
        position,
      )) {
        if (
          piece.outcome !== "intentional" &&
          !deliveryDurationAtLeast(piece.start, piece.end, minimum)
        )
          continue;
        findings.push({
          kind: "content",
          outcome: piece.outcome,
          blocking:
            piece.outcome === "drawn"
              ? strict
              : piece.outcome !== "intentional",
          media,
          streamIndex: stream.index,
          ...named,
          detector,
          start: piece.start,
          end: piece.end,
          ...(media === "video"
            ? {
                firstOutputFrame: deliveryOutputFrame(
                  piece.start,
                  expected.frameRate,
                ),
              }
            : {}),
        });
      }
    }
    if (media === "audio" && expected.loudness !== undefined)
      findings.push(...deliveryLoudnessFindings(stream, expected.loudness, role));
  }
  return {
    source,
    expected,
    thresholds,
    streams: props.streams,
    ...(props.reference === undefined ? {} : { reference: props.reference }),
    findings,
    passed: findings.every((finding) => !finding.blocking),
  };
}
