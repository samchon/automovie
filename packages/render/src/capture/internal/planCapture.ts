import { AutoMovieEngineBuildup } from "@automovie/engine";
import type {
  AutoMovieCaptureStages,
  AutoMovieInspectionShade,
  IAutoMovieBuildup,
  IAutoMovieBuildupState,
  IAutoMovieCaptureCell,
  IAutoMovieCaptureInstant,
  IAutoMovieCapturePlan,
  IAutoMovieCapturePlanProps,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureSelection,
  IAutoMovieCaptureSubject,
  IAutoMovieCaptureTime,
  IAutoMovieInspectionColorAssignment,
  IAutoMovieInspectionDrawable,
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionView,
  IAutoMoviePlaybackEvent,
} from "@automovie/interface";

import { AutoMovieRenderInspectionPalette } from "../../scene/AutoMovieRenderInspectionPalette";
import { expandInspectionSweep } from "../../scene/inspection/internal/expandInspectionSweep";
import { matchInspectionPath } from "../../scene/inspection/internal/matchInspectionPath";
import { parseInspectionView } from "../../scene/inspection/internal/parseInspectionView";
import { planCaptureFrames } from "./planCaptureFrames";
import { planCaptureLayout } from "./planCaptureLayout";
import { resolveCaptureCue } from "./resolveCaptureCue";

/*
 * Plan a capture as data before anything is drawn: check the request against
 * what the subject offers, then list every cell, fixed by selection, time, view
 * and pass, and lay them out for the reader budget.
 *
 * Cells are ordered by stage when stages are drawn, then by selection, then
 * time, then view, then pass, so the views and passes of one instant sit
 * together and every pass of a view shares its camera. A cell's name is its
 * second written to the millisecond (`t002.000`), its view and pass, for a
 * swept selection its kind and unit, and for a stage `stage` and its id, with
 * every character other than letters, digits, `_` and `-` written `_`; a
 * cell's caption names the frame, when the second lies on one, and the second
 * to the millisecond, as the name writes it, then the label of the subject's
 * named instant written the same to the millisecond, which the cell also
 * carries as label, then whichever of view, pass and selection vary in the
 * plan, then `stage` and the stage label, so a caption fits its cell whatever
 * the second's digits. Times come from
 * `planCaptureFrames` and the sheet layout from
 * `planCaptureLayout`, with a row's group being the views times the
 * passes.
 *
 * Frames around cuts are planned like those around events, for a video file
 * whose cuts were detected before planning.
 *
 * With `stages`, every cell above is planned once per stage of the subject's
 * build-up, stage outermost, so one stage's stills sit together on the sheets.
 * A stage cell hides the parts absent at its stage, which also keeps them out
 * of the inspection's measured defects, and under `color` shades each present
 * part by the stage it entered in the beauty and clay passes, whose captions
 * then end with the legend, each stage so far as its label and colour name:
 * `stage frame - foundation blue / frame orange`. A part pattern matches a
 * drawn object by its path or by its stable identity path.
 *
 * It throws, before anything is drawn and naming what it refuses: a subject
 * without a name or with a raster that is not a positive whole number of
 * pixels; a view the subject does not offer, listing those it does; a `marks`
 * pattern that matches none of the subject's mark kinds; a sweep that matches
 * no drawn object; times outside the subject; and two cells that would take one
 * name. Every view text is read by `parseInspectionView`, which
 * refuses malformed text; `film` and a fixed camera need no name. With
 * `stages` it also throws for a subject without a build-up or stages, for parts
 * matching no drawable, for `color` beyond the palette's stage colours, and
 * for the build-up refusals of `AutoMovieEngineBuildup.resolve`.
 */
export function planCapture(
  props: IAutoMovieCapturePlanProps,
): IAutoMovieCapturePlan {
  const { request, subject } = props;
  if (subject.name.trim() === "")
    throw new Error("A capture subject has no name");
  if (
    ![subject.width, subject.height].every((size: number): boolean => size > 0)
  )
    throw new Error(
      `Subject ${subject.name}'s raster ${subject.width}x${subject.height} is not a positive whole number of pixels`,
    );

  // Views: well-formed, and a named one offered by the subject.
  for (const view of request.views) {
    const parsed: IAutoMovieInspectionView = parseInspectionView(view);
    if (parsed.type === "named" && !subject.views.includes(parsed.name))
      throw new Error(
        `Subject ${subject.name} has no view "${parsed.name}"; it offers ${subject.views.join(", ")}, film, or a camera by coordinates`,
      );
  }

  // Marks: every kind pattern matches a kind the subject supplies.
  for (const pattern of request.inspection.marks)
    if (
      !subject.marks.some((kind: string): boolean =>
        matchInspectionPath(kind, pattern),
      )
    )
      throw new Error(
        `Mark pattern "${pattern}" matches none of subject ${subject.name}'s mark kinds: ${subject.marks.join(", ") || "none"}`,
      );

  // Selections: the request's own, or each swept unit alone and with its neighbours.
  const selections: IAutoMovieCaptureSelection[] =
    request.sweep === null
      ? [{ kind: "whole", parts: request.inspection.parts }]
      : sweep(request, subject);

  // Stages: each completed stage of the subject's build-up, or one unstaged pass.
  const stages: (IStaged | null)[] =
    request.stages === undefined ? [null] : stage(request.stages, subject);

  // Times, then every cell.
  const playedCue: Readonly<IAutoMoviePlaybackEvent> | undefined =
    request.cue === undefined
      ? undefined
      : resolveCaptureCue(subject, request.cue);
  const frames: ReturnType<typeof planCaptureFrames> = planCaptureFrames({
    durationSeconds: subject.durationSeconds,
    fps: subject.fps,
    sampling:
      playedCue === undefined ? request.sampling : { kind: "at", seconds: [] },
    events: playedCue === undefined ? request.events : [playedCue.globalTime],
    cuts: props.cuts,
    window: request.window,
  });
  const { times, windows } = frames;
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
  const names: Map<string, string> = new Map();

  // Named instants by their second to the millisecond, the resolution a cell is named at.
  const labels: Map<string, string> = new Map(
    (subject.instants ?? []).map(
      (instant: IAutoMovieCaptureInstant): [string, string] => [
        instant.seconds.toFixed(3),
        instant.label,
      ],
    ),
  );
  for (const staged of stages)
    for (const selection of selections)
      for (const time of times)
        for (const view of request.views)
          for (const pass of request.passes) {
            const atCue: boolean =
              playedCue !== undefined && playedCue.globalTime === time.seconds;
            const name: string = [
              `t${time.seconds.toFixed(3).padStart(7, "0")}`,
              ...(atCue && time.frame === null ? ["pose"] : []),
              slug(view),
              pass,
              ...(selection.kind === "whole"
                ? []
                : [selection.kind, slug(selection.unit)]),
              ...(staged === null
                ? []
                : ["stage", slug(staged.state.stage.id)]),
            ].join("-");
            const key: string = name.toLowerCase();
            const previous: string | undefined = names.get(key);
            if (previous !== undefined)
              throw new Error(
                `Capture cells "${previous}" and "${name}" would write the same PNG on a case-insensitive file system. Choose times, views, swept units or stage ids that give distinct file names.`,
              );
            names.set(key, name);
            const label: string | null = atCue
              ? playedCue!.id
              : (labels.get(time.seconds.toFixed(3)) ?? null);
            cells.push({
              index: cells.length,
              name,
              selection,
              time,
              view,
              pass,
              ...(staged === null ? {} : { stage: staged.state.stage }),
              request: inspect(request.inspection, pass, selection, staged),
              label,
              caption: caption(
                request,
                selections.length,
                time,
                label,
                view,
                pass,
                selection,
                staged,
              ),
            });
          }

  return {
    subject,
    request,
    times,
    windows,
    ...(playedCue === undefined ? {} : { playedCue }),
    cells,
    layout: planCaptureLayout({
      width: subject.width,
      height: subject.height,
      count: cells.length,
      group: request.views.length * request.passes.length,
      budget: request.budget,
      // A cell the draw fails is captioned with " not drawn" after its caption.
      captions: cells.map(
        (cell: IAutoMovieCaptureCell): string => `${cell.caption} not drawn`,
      ),
    }),
  };
}

/*
 * Each unit the sweep pattern matches, alone and with its neighbours.
 */
function sweep(
  request: IAutoMovieCapturePlanRequest,
  subject: IAutoMovieCaptureSubject,
): IAutoMovieCaptureSelection[] {
  const units: ReturnType<typeof expandInspectionSweep> = expandInspectionSweep(
    {
      objects: subject.drawables,
      pattern: request.sweep!,
      margin: request.margin,
    },
  );

  // A unit with no neighbour draws once, since its neighbour cell would equal its alone cell.
  return units.flatMap(
    (
      unit: ReturnType<typeof expandInspectionSweep>[number],
    ): IAutoMovieCaptureSelection[] => {
      const self: string[] = unit.unit === "" ? ["**"] : [...unit.alone];
      return [
        { kind: "alone", unit: unit.unit, parts: self },
        ...(unit.neighbours.length === 0
          ? []
          : [
              {
                kind: "neighbours",
                unit: unit.unit,
                parts: [...self, ...unit.neighbours],
              } satisfies IAutoMovieCaptureSelection,
            ]),
      ];
    },
  );
}
/*
 * One completed stage of a build-up, with the colours its present parts take
 * and the legend that names them.
 */
interface IStaged {
  state: IAutoMovieBuildupState;
  color: IAutoMovieInspectionColorAssignment[];

  /*
   * Each stage up to this one as its label and colour name, such as
   * `foundation blue`; empty under `plain`.
   */
  legend: string[];
}

/*
 * Every stage of the subject's build-up as the engine resolves it.
 *
 * A part pattern must match a drawable by its path or by one of its identity
 * paths, because a staged part the scene does not draw is the "missing part"
 * this capture exists to catch, and catching it here refuses before any cell
 * is drawn instead of failing every cell. A stage colour is the palette entry
 * at the index of the stage the part enters at; the palette is never cycled,
 * since two stages sharing a colour would make a part landing in the wrong one
 * of them invisible, so `color` refuses a build-up with more stages than the
 * palette has colours.
 *
 * The legend runs from the first stage to the cell's own: every part standing
 * at a stage entered at or before it, so no later stage's colour can appear in
 * its picture, and the caption stays as short as the picture allows.
 */
function stage(
  stages: AutoMovieCaptureStages,
  subject: IAutoMovieCaptureSubject,
): IStaged[] {
  const buildup: IAutoMovieBuildup | undefined = subject.buildup;
  if (buildup === undefined)
    throw new Error(
      `Capture stages=${stages} needs a build-up, and subject ${subject.name} declares none`,
    );
  if (buildup.stages.length === 0)
    throw new Error(`Subject ${subject.name}'s build-up declares no stage`);
  const palette: readonly AutoMovieRenderInspectionPalette.IStageColor[] =
    AutoMovieRenderInspectionPalette.stage;
  if (stages === "color" && buildup.stages.length > palette.length)
    throw new Error(
      `Subject ${subject.name}'s build-up has ${buildup.stages.length} stages, but stages=color has ${palette.length} distinct stage colours; group stages or use stages=plain`,
    );
  const missing: string[] = buildup.parts
    .map((part: IAutoMovieBuildup.IPart): string => part.pattern)
    .filter(
      (pattern: string): boolean =>
        !subject.drawables.some(
          (drawable: IAutoMovieInspectionDrawable): boolean =>
            matchInspectionPath(drawable.path, pattern) ||
            (drawable.identities ?? []).some((identity: string): boolean =>
              matchInspectionPath(identity, pattern),
            ),
        ),
    );
  if (missing.length !== 0)
    throw new Error(
      `Build-up parts of subject ${subject.name} match no drawn object: ${missing.join(", ")}`,
    );
  const positions: Map<string, number> = new Map(
    buildup.stages.map(
      (entry: IAutoMovieBuildup.IStage, index: number): [string, number] => [
        entry.id,
        index,
      ],
    ),
  );
  return buildup.stages.map((entry: IAutoMovieBuildup.IStage): IStaged => {
    const state: IAutoMovieBuildupState = AutoMovieEngineBuildup.resolve(
      buildup,
      entry.id,
    );
    if (stages === "plain") return { state, color: [], legend: [] };
    return {
      state,
      color: state.present
        .filter(
          (part: IAutoMovieBuildup.IPart): boolean => part.enters !== null,
        )
        .map(
          (
            part: IAutoMovieBuildup.IPart,
          ): IAutoMovieInspectionColorAssignment => ({
            pattern: part.pattern,
            color: palette[positions.get(part.enters!)!]!.color,
          }),
        ),
      legend: buildup.stages
        .slice(0, state.index + 1)
        .map(
          (completed: IAutoMovieBuildup.IStage, index: number): string =>
            `${completed.label} ${palette[index]!.name}`,
        ),
    };
  });
}

/*
 * Whether a pass draws `color` assignments: only the beauty and clay shades
 * do, because every other shade encodes a quantity in colour and the
 * inspection refuses a colour assignment there.
 */
function colors(pass: AutoMovieInspectionShade): boolean {
  return pass === "beauty" || pass === "clay";
}

/*
 * The plan's inspection with a cell's pass, selection and stage.
 *
 * A stage hides its absent parts after the request's own hides, and its stage
 * colours come before the request's own colours, so an explicit assignment
 * still wins where both match. A pass that draws no colour assignment takes no
 * stage colour, so `stages=color` over a `faces` or `normal` pass hides as
 * `plain` does instead of failing every such cell.
 */
function inspect(
  inspection: IAutoMovieInspectionRequest,
  pass: AutoMovieInspectionShade,
  selection: IAutoMovieCaptureSelection,
  staged: IStaged | null,
): IAutoMovieInspectionRequest {
  return {
    ...inspection,
    shade: pass,
    parts: [...selection.parts],
    ...(staged === null
      ? {}
      : {
          hide: [
            ...inspection.hide,
            ...staged.state.absent.map(
              (part: IAutoMovieBuildup.IPart): string => part.pattern,
            ),
          ],
          color: colors(pass)
            ? [...staged.color, ...inspection.color]
            : inspection.color,
        }),
  };
}

/*
 * A view text as a file-name part: runs of other characters than letters,
 * digits, `_` and `-` become `_`.
 */
function slug(text: string): string {
  return text.replace(/[^A-Za-z0-9_-]+/gu, "_");
}

/*
 * What a sheet cell says: frame and second, the named instant's label, then
 * whatever varies in the plan.
 */
function caption(
  request: IAutoMovieCapturePlanRequest,
  selections: number,
  time: IAutoMovieCaptureTime,
  label: string | null,
  view: string,
  pass: AutoMovieInspectionShade,
  selection: IAutoMovieCaptureSelection,
  staged: IStaged | null,
): string {
  return [
    ...(time.frame === null ? [] : [`f${time.frame}`]),
    `${time.seconds.toFixed(3)}s`,
    ...(label === null ? [] : [label]),
    ...(request.views.length > 1 ? [view] : []),
    ...(request.passes.length > 1 ? [pass] : []),
    ...(selections > 1
      ? [
          selection.kind === "whole"
            ? "whole"
            : `${selection.kind} ${selection.unit}`,
        ]
      : []),
    ...(staged === null ? [] : [`stage ${staged.state.stage.label}`]),
    ...(staged === null || staged.legend.length === 0 || !colors(pass)
      ? []
      : ["-", staged.legend.join(" / ")]),
  ].join(" ");
}
