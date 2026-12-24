import { AutoMovieCompilerStaging } from "@automovie/compiler";
import type { IAutoMovieDeclaration, IAutoMovieStaging, IAutoMovieStagingBody, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";

import { STAGE_LOCATION } from "./STAGE_LOCATION";
import { STAGE_START } from "./STAGE_START";

/**
 * Compile acts through the public SDK, whether that succeeds or not.
 *
 * The staging begins at 0 with the moment `start`. What a builder returns must be plain
 * data, so it is compared with its own copy.
 *
 * @param props.declarations Models that bodies name by a reference.
 * @param props.seconds Its length.
 * @param props.gravity Metres per second squared downward. Absent, 9.81.
 */
export function compileActs(props: {
  readonly bodies: readonly IAutoMovieStagingBody[];
  readonly declarations?: readonly IAutoMovieDeclaration[];
  readonly statements: readonly IAutoMovieStagingStatement[];
  readonly seconds: number;
  readonly gravity?: number;
}): ReturnType<AutoMovieCompilerStaging["compile"]> {
  const { bodies, declarations = [], statements, seconds, gravity = 9.81 } = props;
  assert.deepStrictEqual(JSON.parse(JSON.stringify(statements)), statements);
  const staging: IAutoMovieStaging = {
    type: "staging", id: "acts", location: STAGE_LOCATION, tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    gravity: { x: 0, y: -gravity, z: 0 }, clearance: null, end: { type: "instant", id: "close" }, bodies,
    statements: [
      { type: "instant", id: STAGE_START.id, location: STAGE_LOCATION, at: { type: "second", second: 0 } },
      { type: "instant", id: "close", location: STAGE_LOCATION, at: { type: "second", second: seconds } },
      ...statements,
    ],
  };
  const session: AutoMovieCompilerStaging = new AutoMovieCompilerStaging();
  const declared = session.replace(declarations);
  assert.ok(declared.success, JSON.stringify(declared));
  const compiled = session.compile({ staging });
  session.close();
  return compiled;
}
