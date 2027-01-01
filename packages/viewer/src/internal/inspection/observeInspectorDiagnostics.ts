import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { AutoMovieRenderInspectionMarks } from "@automovie/render";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorDiagnosticEpisode } from "./IInspectorDiagnosticEpisode";
import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";
import type { IInspectorPlayhead } from "./IInspectorPlayhead";
import { completeInspectorDiagnosticEpisode } from "./completeInspectorDiagnosticEpisode";
import { shareInspectorIncidentIdentity } from "./shareInspectorIncidentIdentity";
import { linkInspectorDiagnosticSample } from "./linkInspectorDiagnosticSample";
import { rememberInspectorFinding } from "./rememberInspectorFinding";
import { tellHeldInspectorEpisodes } from "./tellHeldInspectorEpisodes";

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
 *
 * Another packet of the same scope and film second replaces the earlier ones of
 * that instant: it goes on from the sample before the instant, so a repeat adds
 * no sample and a finding that a later packet confirms is reported then. While
 * checks of the instant are unfinished, a run that the packet ends is held until
 * the playhead leaves the instant, since a later packet may continue it.
 */
export function observeInspectorDiagnostics(
  log: IInspectorDiagnosticLog,
  packet: IAutoMovieInspectionDiagnostics,
  playhead: IInspectorPlayhead,
): void {
  if (log.report.diagnosticIncident === undefined) return;
  const { scope, time } = packet;
  const revision: boolean =
    log.previous?.scope === scope &&
    log.previous.time.filmTime === time.filmTime;
  if (!revision) {
    tellHeldInspectorEpisodes(log);
    log.base = {
      previous: log.previous,
      open: log.open,
      active: new Map(
        [...log.active].map(([key, run]) => [
          key,
          { run, episode: { ...run.episode }, fresh: run.fresh },
        ]),
      ),
      told: new Set(),
      openings: new Map(),
      observed: new Set(),
    };
  }
  const base: IInspectorDiagnosticLog.IBase = log.base!;
  if (revision) {
    // Take the earlier runs back to what they held before this instant.
    for (const { run, episode, fresh } of base.active.values()) {
      Object.assign(run.episode, episode);
      run.fresh = fresh;
    }
    log.held = [];
  }

  const link: IAutoMovieViewerInspectorScene.EpisodeBasis | undefined =
    linkInspectorDiagnosticSample(base.previous, scope, time, playhead);
  const findings: readonly IAutoMovieInspectionDiagnostics.IFinding[] =
    packet.findings.filter(({ category, confidence }): boolean =>
      category === "error" && confidence === "confirmed");
  // A span has one basis, so it ends where playback stops or starts.
  const open: AutoMovieRenderInspectionMarks.IOpenEpisodes =
    AutoMovieRenderInspectionMarks.extendEpisodes(
      { ...packet, findings },
      link !== undefined && base.previous?.playing === playhead.playing
        ? base.open
        : undefined,
    );
  const unfinished: boolean = packet.coverage.some(
    (row) => !row.success && row.code === "time-limit",
  );
  const end = (run: IInspectorDiagnosticEpisode): void => {
    if (unfinished) log.held.push(run);
    else if (!base.told.has(run)) {
      base.told.add(run);
      completeInspectorDiagnosticEpisode(log.report, run);
    }
  };

  const next: Map<string, IInspectorDiagnosticEpisode> = new Map();
  for (const [index, finding] of findings.entries()) {
    const key: string = diagnosticIdentityKey(
      scope,
      finding.check,
      finding.key,
      finding.code,
      finding.paths,
    );
    const old: IInspectorDiagnosticEpisode | undefined =
      base.active.get(key)?.run;
    const memory: "known" | "extended" | "new" = rememberInspectorFinding(
      log.seen,
      key,
      time,
      old === undefined || link === undefined ? undefined : base.previous?.time,
    );
    // Replacing a hit with a clean packet and then restoring it does not
    // erase the evidence first observed at this instant.
    if (memory !== "known") base.observed.add(key);
    const fresh: boolean = base.observed.has(key);
    const episode: IAutoMovieInspectionDiagnostics.IEpisode = open.found[index]!;
    if (old?.episode === episode) {
      old.fresh ||= fresh;
      next.set(key, old);
    } else {
      // Only new openings belong to this instant. A revision that changes
      // playback mode must never reassign an earlier span's identity.
      const opening = base.openings.get(key);
      if (opening === undefined) base.openings.set(key, episode.first);
      else shareInspectorIncidentIdentity(opening, episode.first);
      if (old !== undefined) end(old);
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
        firstSample: opening?.time ?? time,
        fresh,
      });
    }
  }
  for (const [key, { run }] of base.active) if (!next.has(key)) end(run);
  log.active = next;
  log.open = open;
  log.previous = {
    scope,
    time,
    shotClock:
      link === undefined
        ? time
        : (base.previous?.shotClock ?? base.previous?.time ?? time),
    playing: playhead.playing,
    jump: playhead.jump,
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
