import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerStaging,
  IAutoMovieSkinTrack,
} from "@automovie/interface";

import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyMotion } from "../../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderBodyPlayer } from "../../scene/mesh/IAutoMovieRenderBodyPlayer";
import { locateSkinKey } from "./locateSkinKey";

/**
 * Resolve only demanded points while the supplying session and its snapshot are live.
 * Keep refusals separate so a later interval can supply the missing side.
 */
export function prepareSkinSamples(
  player: Pick<IAutoMovieRenderBodyPlayer, "take">,
  { motion, body, interval }: IAutoMovieRenderBodyMotion,
  { staging, request, tracks, samples, report }: IAutoMovieRenderBodyBinding.ISkins,
): Partial<Record<AutoMovieCompilerSide, ReadonlySet<number>>> {
  const { start, end } = interval;
  const terminal: number = motion.interval.end;
  const seen: Record<AutoMovieCompilerSide, Set<number>> = { left: new Set(), right: new Set() };
  const reports: Parameters<IAutoMovieRenderBodyBinding.ISkins["report"]>[] = [];
  const refused: Partial<Record<AutoMovieCompilerSide, Set<number>>> = {};
  const prior = request.demand?.point;
  const given: AutoMovieCompilerSide = start === terminal || (prior?.second === start && prior.side === "left")
    ? "left"
    : "right";
  if (tracks) player.take(tracks, interval, given);
  for (const sample of samples) {
    const { second } = sample;
    const side: AutoMovieCompilerSide = second === terminal ? "left" : sample.side ?? "right";
    if (seen[side].has(second)) continue;
    seen[side].add(second);
    // Each interval owns its inside limits. Its last key may be the other side of a jump.
    const inside: boolean = start === end
      ? second === start && side === given
      : (second > start || (second === start && side === "right")) &&
        (second < end || (second === end && side === "left"));
    if (inside && tracks?.every((track: IAutoMovieSkinTrack): boolean =>
      locateSkinKey(track, second, side) >= 0,
    )) continue;
    const point: IAutoMovieCompilerStaging.ISkinRequest = {
      ...request,
      body: motion.bodies[body]!.id,
      interval: { start: second, end: second },
      demand: { ...request.demand, point: { second, side } },
    };
    const answer = staging.skins(point);
    reports.push([point, answer]);
    if (answer.value !== null) player.take(answer.value, point.interval, side);
    else (refused[side] ??= new Set()).add(second);
  }
  // Reporting may edit or close the live session. Finish the reads from this snapshot first.
  for (const [point, answer] of reports) report(point, answer);
  return refused;
}
