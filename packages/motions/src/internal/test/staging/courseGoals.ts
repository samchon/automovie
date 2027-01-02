import type {
  IAutoMovieStagingAimFrame,
  IAutoMovieStagingGoal,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { findStatement } from "./findStatement";

/** Read the public goals at a named beat independently of their generated ids. */
export function courseGoals(course: IAutoMovieStagingGroup, body: string) {
  const way = findStatement(course, "way", "group");
  const goals = way.statements.filter((one) => one.type === "goal");
  const at = (beat: string): readonly IAutoMovieStagingGoal[] =>
    goals.filter(({ when }) => when.type === "moment" && when.at.type === "instant" && when.at.id === "@Passage/" + beat);
  const frames = (beat: string): readonly IAutoMovieStagingAimFrame[] =>
    at(beat).flatMap(({ aim }) => aim.type === "frame" && aim.frame.type === "body" && aim.frame.body === body ? [aim] : []);
  const frame = (beat: string, part?: string): IAutoMovieStagingAimFrame => {
    const matches = at(beat).filter((goal): goal is IAutoMovieStagingGoal & { readonly aim: IAutoMovieStagingAimFrame } =>
      goal.aim.type === "frame" && goal.aim.frame.type === "body" && goal.aim.frame.body === body && goal.aim.frame.frame === part);
    const chosen = part === undefined && matches.length > 1
      ? matches.filter(({ id }) => id.startsWith("root"))
      : matches;
    assert.equal(chosen.length, 1, `${body} ${part ?? "root"} at ${beat}`);
    return chosen[0]!.aim;
  };
  return { at, frames, frame };
}
