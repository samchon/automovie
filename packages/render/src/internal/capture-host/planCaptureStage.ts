import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieCaptureStages,
  IAutoMovieBuildup,
  IAutoMovieBuildupState,
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCaptureSubject,
  IAutoMovieConstraintError,
  IAutoMovieInspectionColorAssignment,
  IAutoMovieInspectionDrawable,
  IAutoMovieInspectionRequest,
  IAutoMovieResult,
} from "@automovie/interface";

import { INSPECTION_PALETTE } from "../inspection-identity/INSPECTION_PALETTE";
import { prepareInspectionPatterns } from "../inspection-identity/prepareInspectionPatterns";
import type { ICaptureStage } from "./ICaptureStage";
import { refuseCaptureAdmission } from "./refuseCaptureAdmission";

/**
 * Every stage of the subject's build-up as the engine resolves it.
 *
 * A part pattern must match a drawable by its path or by one of its identity
 * paths, because a staged part the scene does not draw is the "missing part"
 * this capture exists to catch, and catching it here refuses before any cell
 * is drawn instead of failing every cell. A stage colour follows from the index
 * of the stage the part enters at. No two stages share one, since a part
 * landing in the wrong stage would then be invisible.
 *
 * The legend numbers the stages from the first to the cell's own: every part standing
 * at a stage entered at or before it, so no later stage's colour can appear in
 * its picture, and the caption stays as short as the picture allows.
 */
export function planCaptureStage(
  stages: AutoMovieCaptureStages,
  subject: IAutoMovieCaptureSubject,
  inspection: IAutoMovieInspectionRequest,
  drawColors: boolean,
): IAutoMovieResult<ICaptureStage[], IAutoMovieCaptureAdmissionError | IAutoMovieConstraintError, null> {
  const buildup: IAutoMovieBuildup | undefined = subject.buildup;
  if (buildup === undefined)
    return refuseCaptureAdmission(
      "buildup", "request.stages", stages, "A subject with a declared build-up.",
      `Capture stages=${stages} needs a build-up, and subject ${subject.name} declares none`,
      "Supply a build-up or draw the subject without its stages.",
    );
  if (buildup.stages.length === 0)
    return refuseCaptureAdmission(
      "buildup", "subject.buildup.stages", buildup.stages, "At least one build-up stage.",
      `Subject ${subject.name}'s build-up declares no stage`,
      "Declare a stage to capture or remove the stage request.",
    );
  const missing: string[] = buildup.parts
    .map((part: IAutoMovieBuildup.IPart): string => part.pattern)
    .filter((pattern: string): boolean => {
      const matches: ReturnType<typeof prepareInspectionPatterns> =
        prepareInspectionPatterns([pattern]);
      return !subject.drawables.some(
        ({ path, identities }: IAutoMovieInspectionDrawable): boolean =>
          matches(path) ||
          (identities ?? []).some((identity: string): boolean => matches(identity)),
      );
    });
  if (missing.length !== 0)
    return refuseCaptureAdmission(
      "buildup", "subject.buildup.parts", missing, "Patterns matching drawn paths or identities.",
      `Build-up parts of subject ${subject.name} match no drawn object: ${missing.join(", ")}`,
      "Name drawn parts in the build-up or stage the missing parts.",
    );
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const prepared: IAutoMovieResult<
      IAutoMovieBuildup.IPrepared,
      IAutoMovieConstraintError,
      null
    > = compiler.film.buildup(buildup);
    if (!prepared.success) return prepared;
    const { positions, at } = prepared.value;
    const value: ICaptureStage[] = [];
    for (const entry of buildup.stages) {
      const resolved: IAutoMovieResult<
        IAutoMovieBuildupState,
        IAutoMovieConstraintError,
        null
      > = at(entry.id);
      if (!resolved.success) return resolved;
      const state: IAutoMovieBuildupState = resolved.value;
      const hide: string[] = [
        ...inspection.hide,
        ...state.absent.map((part: IAutoMovieBuildup.IPart): string => part.pattern),
      ];
      if (stages === "plain" || !drawColors) {
        value.push({ state, hide, color: inspection.color, legend: "" });
        continue;
      }
      value.push({
        state,
        hide,
        color: [
          ...state.present
            .filter(
              (part: IAutoMovieBuildup.IPart): boolean => part.enters !== null,
            )
            .map(
              (
                part: IAutoMovieBuildup.IPart,
              ): IAutoMovieInspectionColorAssignment => ({
                pattern: part.pattern,
                color: INSPECTION_PALETTE.stage(positions.get(part.enters!)!).color,
              }),
            ),
          ...inspection.color,
        ],
        legend: buildup.stages
          .slice(0, state.index + 1)
          .map(
            (completed: IAutoMovieBuildup.IStage, index: number): string =>
              `${index + 1} ${completed.label} ${INSPECTION_PALETTE.stage(index).name}`,
          )
          .join(" / "),
      });
    }
    return { ...prepared, value };
  } finally {
    compiler.close();
  }
}
