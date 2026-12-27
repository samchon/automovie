import { AutoMovieExport } from "@automovie/exchange";
import type {
  AutoMovieCompilerSide,
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieExportSource,
  IAutoMovieModel,
  IAutoMovieSceneDisplay,
  IAutoMovieSceneNode,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { exportFrameError } from "./exportFrameError";
import { prepareExportClip } from "./prepareExportClip";
import { prepareExportStaged } from "./prepareExportStaged";

/**
 * State the request and the source of a scene in which every subject of a staged motion plays.
 *
 * Each subject is one placement at the origin, whose links and parts the motion moves. All
 * subjects share one clip, and the motion is read once for each of its samples. The models are
 * drawn when the source is acquired and released with it.
 */
export function prepareExportPerformance(
  props: AutoMovieRenderExport.IPerformance,
): AutoMovieExport.IProps {
  const { id, motion, subjects, scene = {}, format, recipient }: AutoMovieRenderExport.IPerformance = props;
  const { interval = motion.interval }: AutoMovieRenderExport.IPerformance = props;
  const duration: number = interval.end - interval.start;
  const findings: IAutoMovieExportError[] = [];
  const shown: Map<string, IShown> = new Map();
  const indices: Map<string, number> = new Map();
  for (const [index, body] of motion.bodies.entries())
    if (!indices.has(body.id)) indices.set(body.id, index);
  for (const [i, subject] of subjects.entries()) {
    const number: number = indices.get(subject.body) ?? -1;
    const name: string = subject.id ?? subject.body;
    if (number < 0)
      findings.push(exportFrameError(`subjects[${i}].body`, subject.body, "a body of the motion"));
    else if (shown.has(name))
      findings.push(exportFrameError(`subjects[${i}].id`, name, "an id of its own for each subject"));
    else shown.set(name, { ...subject, number });
  }
  const times: readonly number[] = (props.times ?? []).filter((time): boolean => {
    const inside: boolean = time >= interval.start && time <= interval.end;
    if (!inside) findings.push(exportFrameError("times", time, "a mandatory observation inside the interval"));
    return inside;
  });
  const additional: readonly IAutoMovieExportSource.IClip[] = (props.additional ?? []).filter((clip): boolean => {
    const fits: boolean = clip.duration === duration && Boolean(clip.channels?.length && clip.sample);
    if (!fits) findings.push(exportFrameError("additional", clip.id, "a complete clip as long as the interval"));
    return fits;
  });
  const display: IAutoMovieSceneDisplay = {
    name: null,
    cameras: [],
    lights: [],
    ...scene,
    id,
    nodes: [
      ...(scene.nodes ?? []),
      ...[...shown].map(([name, { model }]): IAutoMovieSceneNode => ({
        id: name,
        model: model.id,
        transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
        motion: null,
        pose: null,
      })),
    ],
  };
  const { request, source }: AutoMovieExport.IProps = AutoMovieExport.scene({
    scene: display,
    models: [...new Set<IAutoMovieModel>([...(props.models ?? []), ...[...shown.values()].map(({ model }) => model)])],
    clips: [{ id, duration }],
    format,
    recipient,
    request: { revision: [id, motion.digest, ...shown.keys()].join("/"), ...props.request },
    generation: props.generation,
  });
  return {
    request,
    source: {
      acquire(asked, reject): IAutoMovieExportSource.IGeneration | null {
        for (const finding of findings) reject?.(finding);
        const generation: IAutoMovieExportSource.IGeneration | null = source.acquire(asked, reject);
        if (!generation) return null;
        const templates: Map<IAutoMovieModel, IAutoMovieRenderPreparedModel> = new Map();
        const release = restoreSceneRenderModeOnce((): void => {
          const actions: (() => void)[] = [];
          for (const template of templates.values())
            actions.push((): void => template.dispose(true));
          actions.push((): void => generation.release());
          restoreRenderModeState(actions);
        });
        try {
          const { clip, outcomes }: IPlayed = play(templates, reject);
          return {
            ...generation,
            clips: clip ? [clip] : [],
            outcomes: [...generation.outcomes, ...outcomes],
            release,
          };
        } catch (error) {
          return restoreRenderModeState([release], { error });
        }
      },
    },
  };

  /** Draw every subject and join their clips. */
  function play(
    templates: Map<IAutoMovieModel, IAutoMovieRenderPreparedModel>,
    reject?: (error: IAutoMovieExportError) => void,
  ): IPlayed {
    let last: { readonly second: number; readonly side: AutoMovieCompilerSide; readonly bodies: IAutoMovieStagedSample["bodies"] } | null = null;
    function bodiesAt(second: number, side: AutoMovieCompilerSide): IAutoMovieStagedSample["bodies"] {
      if (last?.second !== second || last.side !== side)
        last = { second, side, bodies: props.read(second, side).bodies };
      return last.bodies;
    }
    const clips: IAutoMovieExportSource.IClip[] = [];
    const outcomes: IAutoMovieExportOutcome[] = [];
    for (const [name, { model, number, joints, target }] of shown) {
      let template: IAutoMovieRenderPreparedModel | undefined = templates.get(model);
      if (!target && !template) {
        template = prepareSceneModel(model);
        templates.set(model, template);
      }
      const staged: ReturnType<typeof prepareExportStaged> = prepareExportStaged({
        id: name,
        source: ["scene", id, "placement", name],
        model,
        target: target ?? template!.instantiate().model,
        body: { rig: motion.bodies[number]!.rig, ...(joints && { joints }) },
        motion: {
          motion,
          body: number,
          interval,
          read: (second, side): IAutoMovieStagedSampleBody => bodiesAt(second, side)[number]!,
        },
        times,
      });
      if (!staged.success)
        for (const error of staged.errors) reject?.({ ...error, path: JSON.stringify(["placement", name]) + "." + error.path });
      if (!staged.value) continue;
      clips.push(staged.value);
      outcomes.push(...staged.value.outcomes);
    }
    const joined: ReturnType<typeof prepareExportClip> = prepareExportClip({
      id,
      duration,
      channels: [],
      read: (): AutoMovieRenderExport.IFrame => ({ world: new Map(), weights: new Map() }),
      additional: [...clips, ...additional],
    });
    if (!joined.success) for (const error of joined.errors) reject?.(error);
    return { clip: joined.value, outcomes };
  }
}

/** A subject with the number of its body in the motion. */
interface IShown extends AutoMovieRenderExport.ISubject {
  readonly number: number;
}

/** The clip of all subjects, `null` where none moves, and what it cannot hold. */
interface IPlayed {
  readonly clip: IAutoMovieExportSource.IClip | null;
  readonly outcomes: readonly IAutoMovieExportOutcome[];
}
