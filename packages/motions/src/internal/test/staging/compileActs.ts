import { type AutoMovieCompiler, AutoMovieCompilerStaging } from "@automovie/compiler";
import type { IAutoMovieDeclaration, IAutoMovieStaging, IAutoMovieStagingBody, IAutoMovieStagingStatement } from "@automovie/interface";

import { STAGE_GRAVITY } from "./STAGE_GRAVITY";
import { assure } from "./assure";
import { stageMoments } from "./stageMoments";
import { stageWork } from "./stageWork";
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
 * @param props.clearance Separation required between solids. Absent, no general clearance.
 * @param props.report What the report shall tell beside its answers.
 * @param props.compiler Owned compiler session to reuse. Absent, uses the active scoped session or opens a standalone one.
 * @param props.onStaging Read the same declaration again through the public session.
 */
export function compileActs(props: {
  readonly bodies: readonly IAutoMovieStagingBody[];
  readonly declarations?: readonly IAutoMovieDeclaration[];
  readonly statements: readonly IAutoMovieStagingStatement[];
  readonly seconds?: number;
  readonly gravity?: number;
  readonly clearance?: IAutoMovieStaging["clearance"];
  readonly report?: NonNullable<IAutoMovieStaging["report"]>;
  readonly compiler?: AutoMovieCompiler;
  readonly onStaging?: (staging: IAutoMovieStaging) => void;
}): ReturnType<AutoMovieCompilerStaging["compile"]> {
  const { bodies, declarations = [], statements, seconds, gravity = STAGE_GRAVITY, report = [], compiler } = props;
  const work = stageWork.current();
  work?.mark("setup", {
    bodies: bodies.map(({ id }) => id), seconds, statements: statements.length,
    manners: statements.flatMap((one) => one.type === "manner"
      ? [{ id: one.id, body: one.body, seed: one.seed, values: one.values }]
      : []),
  });
  assure(isPlain(statements), "a builder returned something that is no plain data");
  const staging: IAutoMovieStaging = {
    type: "staging", id: "acts", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    gravity: { x: 0, y: -gravity, z: 0 }, clearance: props.clearance ?? null,
    ...(seconds === undefined ? {} : { end: { type: "instant", id: "close" } }), report, bodies,
    statements: [...stageMoments(seconds), ...statements],
  };
  const owned: AutoMovieCompiler | undefined = compiler ?? withStageCompiler.current();
  const session: AutoMovieCompilerStaging = owned === undefined ? new AutoMovieCompilerStaging(stageWork.options()) : owned.staging;
  try {
    work?.mark("replace", { declarations: declarations.length });
    const declared = session.replace(declarations);
    assure(declared.success, () => JSON.stringify(declared));
    work?.mark("compile");
    const result = session.compile({ staging });
    work?.mark("compiled", {
      errors: result.success ? [] : result.errors.map(({ kind, path, reason }) => ({ kind, path, reason })),
      warnings: result.warnings?.map(({ kind, path, reason }) => ({ kind, path, reason })),
      limits: result.value?.report.limits.flatMap(({ limit, answer }) => answer.outcome.type === "met"
        ? [] : [{ body: limit.body, part: limit.part, field: limit.field, answer }]),
      rounds: result.value?.report.rounds, counts: work.totals(),
    });
    props.onStaging?.(staging);
    work?.mark("assertions");
    return result;
  } finally {
    if (owned === undefined) session.close();
  }
}

/** Numbers, texts, truth values, `null`, and lists and records of them. */
function isPlain(data: unknown): boolean {
  if (Array.isArray(data)) return data.every(isPlain);
  if (typeof data !== "object" || data === null) return data === null || typeof data === "number" || typeof data === "string" || typeof data === "boolean";
  return Object.getPrototypeOf(data) === Object.prototype && Object.values(data).every(isPlain);
}
