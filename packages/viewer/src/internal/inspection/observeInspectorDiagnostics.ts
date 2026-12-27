import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { AutoMovieRenderInspectionMarks } from "@automovie/render";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorDiagnosticEpisode } from "./IInspectorDiagnosticEpisode";
import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";
import type { IInspectorPlayhead } from "./IInspectorPlayhead";
import { completeInspectorDiagnosticEpisode } from "./completeInspectorDiagnosticEpisode";
import { linkInspectorDiagnosticSample } from "./linkInspectorDiagnosticSample";
import { rememberInspectorFinding } from "./rememberInspectorFinding";

/**
 * Read the confirmed findings of one successfully painted pose, with the
 * playhead state it was painted at: report confirmed problems when first seen
 * and summarize observed multi-sample spans.
 *
 * Two links can extend a span. Checks at actual neighboring frame indices make
 * a `frames` span, as a stepped or exact review visits them. Painted samples of
 * one uninterrupted playback, forward in time with no seek or restart between
 * them, make a `playback` span: its first, worst and last are the painted
 * samples, and the film between them was not checked frame by frame. Sparse,
 * reversed and skipped samples may show individual findings. Where each finding
 * was seen is kept for the life of the mount, so a replay reports none of it
 * again.
 */
export function observeInspectorDiagnostics(
  log: IInspectorDiagnosticLog,
  packet: IAutoMovieInspectionDiagnostics,
  playhead: IInspectorPlayhead,
): void {
  if (log.report.diagnosticIncident === undefined) return;
  const { scope, time } = packet;
  const previous: IInspectorDiagnosticLog["previous"] = log.previous;
  if (previous?.scope === scope && previous.time.filmTime === time.filmTime)
    return;
  const link: IAutoMovieViewerInspectorScene.EpisodeBasis | undefined =
    linkInspectorDiagnosticSample(previous, scope, time, playhead);
  const checked: Set<string> = new Set();
  for (const row of packet.coverage)
    if (row.success)
      checked.add(AutoMovieRenderInspectionMarks.coverageKey(row));

  const next: Map<string, IInspectorDiagnosticEpisode> = new Map();
  for (const finding of packet.findings) {
    if (finding.category !== "error" || finding.confidence !== "confirmed")
      continue;
    const key: string = diagnosticIdentityKey(
      scope,
      finding.check,
      finding.key,
      finding.code,
      finding.paths,
    );
    const old: IInspectorDiagnosticEpisode | undefined = log.active.get(key);
    const memory: "known" | "extended" | "new" = rememberInspectorFinding(
      log.seen,
      key,
      time,
      old === undefined || link === undefined ? undefined : previous?.time,
    );
    const fresh: boolean = memory !== "known";
    const observation: IAutoMovieInspectionDiagnostics.IObservation = {
      time: finding.witness.time ?? time,
      finding,
    };
    const covered: boolean = checked.has(
      AutoMovieRenderInspectionMarks.coverageKey(finding),
    );
    if (
      old !== undefined &&
      link !== undefined &&
      old.basis === link &&
      old.checked &&
      covered
    ) {
      if (
        (finding.witness.rank ?? -Infinity) >
        (old.worst.finding.witness.rank ?? -Infinity)
      )
        old.worst = observation;
      old.last = time;
      old.fresh ||= fresh;
      ++old.samples;
      next.set(key, old);
    } else {
      if (old !== undefined)
        completeInspectorDiagnosticEpisode(log.report, old);
      if (
        memory === "new" &&
        (old === undefined || (!playhead.playing && link === undefined))
      )
        log.report.diagnosticIncident({ kind: "first", observation });
      next.set(key, {
        scope,
        basis: playhead.playing ? "playback" : "frames",
        first: observation,
        firstSample: time,
        worst: observation,
        last: time,
        samples: 1,
        checked: covered,
        fresh,
      });
    }
  }
  for (const [key, episode] of log.active)
    if (!next.has(key)) completeInspectorDiagnosticEpisode(log.report, episode);
  log.active = next;
  log.previous = {
    scope,
    time,
    shotClock:
      link === undefined ? time : (previous?.shotClock ?? previous?.time ?? time),
    ...playhead,
  };
}

function diagnosticIdentityKey(
  scope: string,
  check: string,
  key: string,
  code: string | undefined,
  paths: readonly string[],
): string {
  const parts: string[] = [
    encodePart(scope),
    encodePart(check),
    encodePart(key),
    code === undefined ? "-" : `+${encodePart(code)}`,
    String(paths.length),
  ];
  for (const path of paths) parts.push(encodePart(path));
  return parts.join("|");
}

function encodePart(value: string): string {
  return `${value.length}:${value}`;
}
