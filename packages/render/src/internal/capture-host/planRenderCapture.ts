import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCaptureCell,
  IAutoMovieCaptureInstant,
  IAutoMovieCapturePlan,
  IAutoMovieCapturePlanProps,
  IAutoMovieCaptureSelection,
  IAutoMovieCaptureTime,
  IAutoMovieConstraintError,
  IAutoMovieInspectionPass,
  IAutoMovieInspectionViewError,
  IAutoMoviePlaybackEvent,
  IAutoMovieResult,
} from "@automovie/interface";

import { planCaptureFrames } from "../capture-layout/planCaptureFrames";
import { planCaptureLayout } from "../capture-layout/planCaptureLayout";
import { portableFileNames } from "../capture-layout/portableFileNames";
import { matchInspectionPath } from "../inspection-identity/matchInspectionPath";
import { readInspectionView } from "../inspection-identity/readInspectionView";
import { refuseRecomposition } from "../inspection-identity/refuseRecomposition";
import { listMissingLabelLetters } from "../raster-processing/listMissingLabelLetters";
import { describeRenderPasses } from "../render-passes/describeRenderPasses";
import type { ICaptureStage } from "./ICaptureStage";
import { captureTimeDigits } from "./captureTimeDigits";
import { nameCaptureTime } from "./nameCaptureTime";
import { planCaptureCaption } from "./planCaptureCaption";
import { planCaptureStage } from "./planCaptureStage";
import { planCaptureSweep } from "./planCaptureSweep";
import { refuseCaptureAdmission } from "./refuseCaptureAdmission";
import { refuseCapturePass } from "./refuseCapturePass";
import { resolveCaptureCue } from "./resolveCaptureCue";
import { stageCaptureInspection } from "./stageCaptureInspection";

/**
 * Plan a capture as data before anything is drawn: check the request against
 * what the subject offers, then list every cell, fixed by selection, time,
 * view and pass, and lay them out for the reader budget.
 *
 * Cells are ordered by stage when stages are drawn, then selection, then
 * time, then view, then pass, so the views and passes of one instant sit
 * together and every pass of a view shares its camera. A cell's name is its
 * frame (`f48`), or its second when that lies between frames (`t2_0104`), its
 * view and pass, and for a swept selection its kind and unit, in any script,
 * as `portableFileNames` writes them; a cell's caption names the frame,
 * when the second lies on one, and the second, with the digits that tell it
 * from every other second of the plan, then the label of the subject's named
 * instant there, which the cell also carries as label, then whichever of
 * view, pass and selection vary in the plan. A named instant belongs to the
 * planned second nearest to it, when both read the same at the frame
 * rate's own digits. Times come from `planCaptureFrames` and the
 * sheet layout from `planCaptureLayout`, with a row's group being the views
 * times the passes.
 *
 * Frames around cuts are planned like those around events, for a video file
 * whose cuts were detected before planning.
 *
 * With `stages`, every cell above is planned once per stage of the subject's
 * build-up, stage first, as `compiler.film.buildup` answers it: the
 * cell carries its stage, its name ends in `stage-` and the stage id, its
 * caption ends in `stage` and the stage label, and its request adds every
 * part absent at the stage to `hide`, so absent parts are neither drawn nor
 * measured. Under `color` each present part that entered at a stage also
 * takes that stage's `AutoMovieRenderInspectionPalette.stage` colour, before
 * the request's own `color` entries so those still win; a part standing
 * before the first stage keeps its shade. Stage colours apply only in the
 * passes that draw assigned colours, where the caption then ends with the legend of every
 * stage so far, as number, label and colour: `stage frame - 1 foundation red
 * ff0000 / 2 frame spring green ...`. A part's pattern matches a drawable by its path or by one of
 * its `identities`, so a model or part with a display name still matches the
 * id a lineage names it by.
 *
 * A letter of the names that the label font lacks is told in a warning that lists
 * each of them; the stamp spells it by its code points.
 *
 * It reports, before anything is drawn and naming what it refuses: a subject
 * without a name or with a raster that is not a positive whole number of
 * pixels; for a subject drawn only as composed, every view that is not its own
 * and every selection that takes something away; a view or a pass the subject
 * does not offer, listing those it does;
 * settings a pass does not take; a `marks`
 * pattern that matches none of the subject's mark kinds; a sweep that matches
 * no drawn object; times outside the subject; and two cells that would take
 * one name. Every view text is read by `readInspectionView`, which refuses
 * malformed text; `film` and a fixed camera need no name. With `stages` it
 * also reports a subject without a build-up or without stages,
 * build-up parts whose patterns match no drawable path, listing them, and the
 * build-up refusals of `compiler.film.buildup`.
 */
export function planRenderCapture(
  props: IAutoMovieCapturePlanProps,
): IAutoMovieResult<IAutoMovieCapturePlan, IAutoMovieCaptureAdmissionError | IAutoMovieConstraintError | IAutoMovieInspectionViewError, null> {
  const { request, subject } = props;
  const warnings: (IAutoMovieCaptureAdmissionError | IAutoMovieConstraintError | IAutoMovieInspectionViewError)[] = [];
  if (subject.name.trim() === "")
    return refuseCaptureAdmission(
      "source", "subject.name", subject.name, "A nonempty subject name.",
      "A capture subject has no name", "Name the subject being captured.",
    );
  if (
    ![subject.width, subject.height].every(
      (size: number): boolean => Number.isSafeInteger(size) && size > 0,
    )
  )
    return refuseCaptureAdmission(
      "source", "subject", { width: subject.width, height: subject.height },
      "Positive whole pixel dimensions.",
      `Subject ${subject.name}'s raster ${subject.width}x${subject.height} is not a positive whole number of pixels`,
      "Use the subject's actual whole-pixel raster dimensions.",
    );

  // A subject drawn only as composed: its own views, with nothing taken away.
  const recomposed: IAutoMovieCaptureAdmissionError[] = refuseRecomposition(
    subject,
    request,
  );
  if (recomposed.length !== 0)
    return { success: false, value: null, errors: recomposed };

  // Views: well-formed, and a named one offered by the subject.
  for (const [index, view] of request.views.entries()) {
    const read: ReturnType<typeof readInspectionView> = readInspectionView(
      view,
    );
    if (!read.success)
      return { ...read, errors: read.errors.map((error) => ({ ...error, path: `request.views[${index}]` })) };
    warnings.push(...(read.warnings ?? []));
    const parsed = read.value;
    if (parsed.type === "named" && !subject.views.includes(parsed.name))
      return refuseCaptureAdmission(
        "selection", `request.views[${index}]`, view,
        "A subject view, the film camera, or a camera by coordinates.",
        `Subject ${subject.name} has no view "${parsed.name}"; it offers ${subject.views.join(", ")}, film, or a camera by coordinates`,
        "Choose an offered view or specify a camera.",
      );
  }

  // Passes: offered by the subject, with settings they take.
  const offered: readonly IAutoMovieInspectionPass[] =
    subject.passes ?? describeRenderPasses();
  const refused: ReturnType<typeof refuseCapturePass> = refuseCapturePass(
    request,
    subject,
    offered,
  );
  if (refused !== null) return refused;
  const passes: IAutoMovieInspectionPass[] = request.passes.map(
    (id: string): IAutoMovieInspectionPass =>
      offered.find(
        (pass: IAutoMovieInspectionPass): boolean => pass.id === id,
      )!,
  );

  // Marks: every kind pattern matches a kind the subject supplies.
  for (const [index, pattern] of request.inspection.marks.entries())
    if (
      !subject.marks.some((kind: string): boolean =>
        matchInspectionPath(kind, pattern),
      )
    )
      return refuseCaptureAdmission(
        "selection", `request.inspection.marks[${index}]`, pattern,
        "A pattern matching a mark kind the subject supplies.",
        `Mark pattern "${pattern}" matches none of subject ${subject.name}'s mark kinds: ${subject.marks.join(", ") || "none"}`,
        "Choose a mark kind the subject reports.",
      );

  // Selections: the request's own, or each swept unit alone and with its neighbours.
  const swept: ReturnType<typeof planCaptureSweep> | undefined =
    request.sweep === null ? undefined : planCaptureSweep(request, subject);
  if (swept !== undefined && !swept.success) return swept;
  warnings.push(...(swept?.warnings ?? []));
  const selections: IAutoMovieCaptureSelection[] =
    swept?.value ?? [{ kind: "whole", parts: request.inspection.parts }];

  // Stages: each completed stage of the subject's build-up, or one unstaged pass.
  const stagedPlan: ReturnType<typeof planCaptureStage> | undefined =
    request.stages === undefined
      ? undefined
      : planCaptureStage(
          request.stages,
          subject,
          request.inspection,
          passes.some(
            ({ colors }: IAutoMovieInspectionPass): boolean => colors,
          ),
        );
  if (stagedPlan !== undefined && !stagedPlan.success) return stagedPlan;
  warnings.push(...(stagedPlan?.warnings ?? []));
  const stages: (ICaptureStage | null)[] = stagedPlan?.value ?? [null];

  // Times, then every cell.
  const cue: ReturnType<typeof resolveCaptureCue> | undefined =
    request.cue === undefined
      ? undefined
      : resolveCaptureCue(subject, request.cue);
  if (cue !== undefined && !cue.success) return cue;
  warnings.push(...(cue?.warnings ?? []));
  const playedCue: Readonly<IAutoMoviePlaybackEvent> | undefined = cue?.value;
  const frames: ReturnType<typeof planCaptureFrames> = planCaptureFrames({
    durationSeconds: subject.durationSeconds,
    fps: subject.fps,
    sampling:
      playedCue === undefined ? request.sampling : { kind: "at", seconds: [] },
    events: playedCue === undefined ? request.events : [playedCue.globalTime],
    cuts: props.cuts,
    window: request.window,
  });
  if (!frames.success) return frames;
  warnings.push(...(frames.warnings ?? []));
  const { times, windows } = frames.value;
  if (
    playedCue !== undefined &&
    !times.some(
      (time: IAutoMovieCaptureTime): boolean =>
        time.seconds === playedCue.globalTime,
    )
  ) {
    // The neighboring native frame never stands in for an exact played pose.
    times.push({ seconds: playedCue.globalTime, frame: null });
    times.sort(
      (left: IAutoMovieCaptureTime, right: IAutoMovieCaptureTime): number =>
        left.seconds - right.seconds,
    );
  }
  const cells: IAutoMovieCaptureCell[] = [];
  const planned: Set<string> = new Set();

  const digits: number = captureTimeDigits(times, subject.fps);

  // Each named instant labels the planned second nearest to it, when both read
  // the same at the frame rate's own digits.
  const labels: Map<number, string> = new Map();
  const near: number = captureTimeDigits([], subject.fps);
  for (const instant of subject.instants ?? []) {
    const nearest: IAutoMovieCaptureTime | undefined = nearestTime(
      times,
      instant,
    );
    if (nearest?.seconds.toFixed(near) === instant.seconds.toFixed(near))
      labels.set(nearest.seconds, instant.label);
  }
  for (const staged of stages)
    for (const selection of selections)
      for (const time of times)
        for (const view of request.views)
          for (const pass of passes) {
            const atCue: boolean =
              playedCue !== undefined && playedCue.globalTime === time.seconds;
            const name: string = [
              nameCaptureTime(time),
              ...(atCue && time.frame === null ? ["pose"] : []),
              view,
              pass.id,
              ...(selection.kind === "whole"
                ? []
                : [selection.kind, selection.unit]),
              ...(staged === null
                ? []
                : ["stage", staged.state.stage.id]),
            ]
              .join("-")
              .normalize("NFC");
            if (planned.has(name))
              return refuseCaptureAdmission(
                "layout", "request", name,
                "One name per planned still.",
                `Two capture cells are named "${name}" and would write the same PNG. Choose distinct times, views, swept units and stage ids.`,
                "Choose distinct times, views, swept units and stages.",
              );
            planned.add(name);
            const label: string | null = atCue
              ? playedCue!.id
              : (labels.get(time.seconds) ?? null);
            cells.push({
              index: cells.length,
              name,
              selection,
              time,
              view,
              pass: pass.id,
              ...(staged === null ? {} : { stage: staged.state.stage }),
              request: stageCaptureInspection(
                request.inspection,
                pass,
                selection,
                staged,
              ),
              label,
              caption: planCaptureCaption(
                request,
                selections.length,
                time,
                digits,
                label,
                view,
                pass,
                selection,
                staged,
              ),
            });
          }

  for (const [index, name] of portableFileNames(
    cells.map((cell: IAutoMovieCaptureCell): string => cell.name),
  ).entries())
    cells[index]!.name = name;

  const layout: ReturnType<typeof planCaptureLayout> = planCaptureLayout({
      width: subject.width,
      height: subject.height,
      count: cells.length,
      group: request.views.length * request.passes.length,
      budget: request.budget,
      // A cell the draw fails is captioned with " not drawn" after its caption, the
      // longest addition.
      captions: cells.map(
        (cell: IAutoMovieCaptureCell): string => `${cell.caption} not drawn`,
      ),
      ...(subject.labelFont === undefined ? {} : { labelFont: subject.labelFont }),
  });
  if (!layout.success) return layout;
  warnings.push(...(layout.warnings ?? []));
  const missing: readonly string[] = listMissingLabelLetters(
    [
      ...cells.map(({ caption }): string => caption),
      ...(cells.some((cell): boolean => cell.request.label.length !== 0)
        ? subject.drawables.map(({ path }): string => path)
        : []),
    ],
    subject.labelFont,
  );
  if (missing.length !== 0)
    warnings.push({
      domain: "inspection",
      kind: "capture-admission",
      severity: "warning",
      type: "source",
      path: "subject.labelFont",
      value: missing,
      expected: "A label font that has every letter of the names.",
      reason: `The labels spell ${missing.length} letters by their code points, because their font lacks them: ${missing.join(" ")}`,
      fix: "Supply a label font that has these letters.",
    });
  const value: IAutoMovieCapturePlan = {
    subject,
    request,
    times,
    windows,
    ...(playedCue === undefined ? {} : { playedCue }),
    cells,
    layout: layout.value,
  };
  return {
    success: true,
    value,
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}

/** The planned instant closest to a named one, the earlier of two as close. */
function nearestTime(
  times: readonly IAutoMovieCaptureTime[],
  instant: IAutoMovieCaptureInstant,
): IAutoMovieCaptureTime | undefined {
  let nearest: IAutoMovieCaptureTime | undefined;
  for (const time of times)
    if (
      nearest === undefined ||
      Math.abs(time.seconds - instant.seconds) <
        Math.abs(nearest.seconds - instant.seconds)
    )
      nearest = time;
  return nearest;
}
