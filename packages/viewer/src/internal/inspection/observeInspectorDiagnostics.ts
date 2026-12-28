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
 * again. The spans themselves are render's, so a capture of the same samples has
 * the same first and worst witness.
 */
export function observeInspectorDiagnostics(
  log: IInspectorDiagnosticLog,
  packet: IAutoMovieInspectionDiagnostics,
  playhead: IInspectorPlayhead,
): void {
  if (log.report.diagnosticIncident === undefined) return;
  const { scope, time } = packet;
  const previous: IInspectorDiagnosticLog["previous"] = log.previous;
  const retry: boolean = previous?.scope === scope && previous.time.filmTime === time.filmTime;
  // A completed sample is final, but a time-limited one can still gain witnesses.
  if (retry && !log.open?.packet.coverage.some((row) =>
    !row.success && row.code === "time-limit")) return;
  const link: IAutoMovieViewerInspectorScene.EpisodeBasis | undefined =
    linkInspectorDiagnosticSample(previous, scope, time, playhead);
  const findings: readonly IAutoMovieInspectionDiagnostics.IFinding[] =
    packet.findings.filter(({ category, confidence }): boolean =>
      category === "error" && confidence === "confirmed");
  // A span has one basis, so it ends where playback stops or starts.
  const open: AutoMovieRenderInspectionMarks.IOpenEpisodes =
    AutoMovieRenderInspectionMarks.extendEpisodes(
      { ...packet, findings },
      link !== undefined && previous?.playing === playhead.playing
        ? log.open
        : undefined,
    );

  const next: Map<string, IInspectorDiagnosticEpisode> = new Map();
  for (const [index, finding] of findings.entries()) {
    const key: string = diagnosticIdentityKey(
      scope,
      finding.check,
      finding.key,
      finding.code,
      finding.paths,
    );
    const old: IInspectorDiagnosticEpisode | undefined = log.active.get(key);
    if (retry && old !== undefined) {
      // Keep the checked span in the new coverage map. Rechecking the same
      // picture is neither a second observation nor a break in that span.
      const episode = open.found[index]!;
      Object.assign(episode, old.episode);
      next.set(key, { ...old, episode });
      continue;
    }
    const memory: "known" | "extended" | "new" = rememberInspectorFinding(
      log.seen,
      key,
      time,
      old === undefined || link === undefined ? undefined : previous?.time,
    );
    const fresh: boolean = memory !== "known";
    const episode: IAutoMovieInspectionDiagnostics.IEpisode = open.found[index]!;
    if (old?.episode === episode) {
      old.fresh ||= fresh;
      next.set(key, old);
    } else {
      if (old !== undefined)
        completeInspectorDiagnosticEpisode(log.report, old);
      if (
        memory === "new" &&
        (old === undefined || (!playhead.playing && link === undefined))
      )
        log.report.diagnosticIncident({
          kind: "first",
          observation: episode.first,
        });
      next.set(key, {
        episode,
        basis: playhead.playing ? "playback" : "frames",
        firstSample: time,
        fresh,
      });
    }
  }
  for (const [key, episode] of log.active)
    if (!next.has(key)) completeInspectorDiagnosticEpisode(log.report, episode);
  log.active = next;
  log.open = open;
  if (retry) return;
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
