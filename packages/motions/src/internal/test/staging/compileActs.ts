import { AutoMovieCompilerStaging } from "@automovie/compiler";
import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieDeclaration, IAutoMovieStaging, IAutoMovieStagingBody, IAutoMovieStagingStatement } from "@automovie/interface";

import { STAGE_GRAVITY } from "./STAGE_GRAVITY";
import { STAGE_START } from "./STAGE_START";
import { assure } from "./assure";
import { withStageCompiler } from "./withStageCompiler";

/**
 * Compile acts through the public SDK, whether that succeeds or not.
 *
 * The staging begins at 0 with the moment `start`. What a builder returns must be plain
 * data, so anything else stops it.
 *
 * @param props.declarations Models that bodies name by a reference.
 * @param props.seconds Its length. Absent, it ends with the last moment that a statement names.
 * @param props.gravity Metres per second squared downward. Absent, {@link STAGE_GRAVITY}.
 * @param props.report What the report shall tell beside its answers.
 * @param props.compiler Owned compiler session to reuse. Absent, uses the active scoped session or opens a standalone one.
 */
export function compileActs(props: {
  readonly bodies: readonly IAutoMovieStagingBody[];
  readonly declarations?: readonly IAutoMovieDeclaration[];
  readonly statements: readonly IAutoMovieStagingStatement[];
  readonly seconds?: number;
  readonly gravity?: number;
  readonly report?: NonNullable<IAutoMovieStaging["report"]>;
  readonly compiler?: AutoMovieCompiler;
}): ReturnType<AutoMovieCompilerStaging["compile"]> {
  const { bodies, declarations = [], statements, seconds, gravity = STAGE_GRAVITY, report = [], compiler } = props;
  assure(isPlain(statements), "a builder returned something that is no plain data");
  const staging: IAutoMovieStaging = {
    type: "staging", id: "acts", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    gravity: { x: 0, y: -gravity, z: 0 }, clearance: null, ...(seconds === undefined ? {} : { end: { type: "instant", id: "close" } }), report, bodies,
    statements: [
      { type: "instant", id: STAGE_START.id, at: { type: "second", second: 0 } },
      ...(seconds === undefined ? [] : [{ type: "instant" as const, id: "close", at: { type: "second" as const, second: seconds } }]),
      ...statements,
    ],
  };
  const owned: AutoMovieCompiler | undefined = compiler ?? withStageCompiler.current();
  const session: AutoMovieCompilerStaging = owned === undefined ? new AutoMovieCompilerStaging() : owned.staging;
  try {
    const declared = session.replace(declarations);
    assure(declared.success, () => JSON.stringify(declared));
    return session.compile({ staging });
  } finally {
    if (owned === undefined) session.close();
  }
}

/** Numbers, texts, truth values, `null`, and lists and records of them. */
function isPlain(data: unknown): boolean {
  if (Array.isArray(data)) return data.every(isPlain);
  if (typeof data === "number") return Number.isFinite(data);
  if (typeof data !== "object" || data === null) return data === null || typeof data === "string" || typeof data === "boolean";
  return Object.getPrototypeOf(data) === Object.prototype && Object.values(data).every(isPlain);
}
