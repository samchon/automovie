import type { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";

import type { IFindingReport } from "../findings/IFindingReport";

type FrameDoubt = AutoMovieGeometryFrameRuleOperations.FrameDoubt;

/** What each doubt is, what is taken, and what tells it. */
const TOLD: Readonly<Record<FrameDoubt, readonly [expected: string, reason: string, fix: string]>> = {
  "attitudes-apart": [
    "attitudes with one nearest rotation",
    "the frames of which it is made are turned so far apart that no single rotation is nearest to all. That of the greatest weight counts there",
    "Give one of them more weight, or name frames that are turned less against each other.",
  ],
  "no-direction": [
    "a target apart from the frame",
    "the target lies at its origin, so nothing tells where it points. It keeps the attitude from which it is aimed there",
    "Name a target that stays apart from it.",
  ],
  "upright-along-axis": [
    "an upright axis across the aimed one",
    "the axis that stays upright is the aimed one. The least turn is taken",
    "Name another axis that stays upright.",
  ],
  "upright-along-aim": [
    "an aim across the upright direction",
    "it is aimed along the direction that is upright. The least turn is taken there",
    "Name another upright direction, or a target beside it.",
  ],
  backwards: [
    "a target that is not straight behind",
    "the target lies straight behind the aimed axis, and any half turn would meet it. That about its own +Y is taken there, or about +X where +Y is aimed",
    "Turn the frame from which it is aimed toward the target, or state what stays upright.",
  ],
  "meets-nothing": [
    "a surface on its line",
    "its line meets no surface. It stays where the line begins there",
    "Name a surface on that line.",
  ],
  "runs-along": [
    "a surface across its line",
    "its line runs along the surface that it meets. It stays where the line begins there",
    "Name a line across the surface.",
  ],
  "stands-upright": [
    "a frame whose +Z does not stand upright on the surface",
    "its +Z stands upright on the surface. Its +Y gives the direction along the surface there",
    "Turn the frame that is laid down.",
  ],
};

/** Tell once for each statement and doubt that a rule names no single frame. */
export function tellDoubt(
  report: IFindingReport,
  statement: number,
  second: number,
  doubt: FrameDoubt,
): void {
  if (!report.once(`made/${statement}/${doubt}`)) return;
  const [expected, reason, fix] = TOLD[doubt];
  report.tell(
    "undecided",
    [statement, second],
    expected,
    `A frame of statement ${statement} has no single answer at second ${second}: ${reason}.`,
    fix,
    [statement],
  );
}
