import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { gazeMiss } from "./gazeMiss";

/** Check each eye's world +Z against its own line of sight, including any parent turns. */
export function assertGaze(played: IPlayedActs, body: string, aim: IAutoMovieVector3, second: number): void {
  for (const eye of ["leftEye", "rightEye"]) {
    // The goal is a one-degree cone. compileActs allows half a degree outside it.
    const angle = gazeMiss(played, body, eye, aim, second);
    if (angle - 1 <= 0.5) continue;
    const answers = played.report.statements.filter(({ statement }) => statement.path.includes(eye) && statement.path.at(-1) === "points");
    assert.fail(`${body} ${eye} misses by ${angle} degrees at ${second} s. ${JSON.stringify(answers)}`);
  }
}
