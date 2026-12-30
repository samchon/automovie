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
    const matches = frames(beat).filter(({ frame }) => frame.type === "body" && frame.frame === part);
    assert.equal(matches.length, 1, `${body} ${part ?? "root"} at ${beat}`);
    return matches[0]!;
  };
  return { at, frames, frame };
}
