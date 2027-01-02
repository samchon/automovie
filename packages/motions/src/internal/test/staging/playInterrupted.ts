import type { IAutoMovieStagingBody, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { assertActJoins } from "./assertActJoins";
import { assertCutParity } from "./assertCutParity";
import { assertMovingCut } from "./assertMovingCut";
import { assertRelationChange } from "./assertRelationChange";
import { playActs } from "./playActs";

/** Call off a single moving act with no successor. Its clock survives, its contacts do not. */
export function playInterrupted(
  act: IAutoMovieStagingGroup,
  bodies: readonly IAutoMovieStagingBody[],
  body: string,
  part: string,
  second: number,
  contacts: readonly string[],
  seconds?: number,
): Required<IPlayedActs> {
  const played = playActs({
    bodies,
    ...(seconds === undefined ? {} : { seconds }),
    statements: [{ type: "instant", id: "cut", at: { type: "second", second } }, act],
  });
  assertInterrupted(played, act, body, part, second, contacts);
  return played;
}

/** Check the planned clock and release even when the outgoing motion has a finding. */
export function assertInterrupted(
  played: Required<IPlayedActs>,
  act: IAutoMovieStagingGroup,
  body: string,
  part: string,
  second: number,
  contacts: readonly string[],
): void {
  assert.ok(played.second(act.id + "/end") > second, "the planned end must survive cancellation");
  const beats = act.statements.filter(({ type }) => type === "instant").map(({ id }) => id);
  const cues = played.motion.events.filter(({ kind, statement }) =>
    kind === "instant" && statement.path.length === 2 && statement.path[0] === act.id);
  assert.deepEqual(cues.map(({ statement }) => statement.path[1]!).sort(), beats.sort(), "each public cue survives once");
  for (const { statement, second: at } of cues)
    assert.equal(at, played.second(statement.path.join("/")), statement.path.join("/"));
  assertMovingCut(played, body, part, second);
  assertCutParity.release(played, second);
  assertActJoins(played, body, [null, part], ["cut"]);
  assertRelationChange(played, second, contacts.map((path) => act.id + "/way/" + path), []);
  for (const { interval, statement } of played.motion.relations)
    assert.ok(interval.end <= second, statement.path.join("/") + " outlasted cancellation");
}
