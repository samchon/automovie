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
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { exportFrameError } from "./exportFrameError";
import { ownExportTemplates } from "./ownExportTemplates";
import { prepareExportClip } from "./prepareExportClip";
import { prepareExportStaged } from "./prepareExportStaged";

/**
 * State the request and the source of a scene in which every subject of a staged motion plays.
 *
 * Each subject is one placement at the origin, whose links and parts the motion moves. All
 * subjects share one clip and one live motion read per sample. A cold seek into a gap also
 * reads each missing departure once, shared by the subjects leaving together. The models are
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
  const times: readonly number[] = (props.times ?? []).filter((
    time,
  ): boolean => {
    const inside: boolean = time >= interval.start && time <= interval.end;
    if (!inside)
      findings.push(exportFrameError("times", time, "a mandatory observation inside the interval"));
    return inside;
  });
  const additional: readonly IAutoMovieExportSource.IClip[] = (props.additional ?? []).filter((
    clip,
  ): boolean => {
    const fits: boolean = clip.duration === duration && Boolean(clip.channels?.length && clip.sample);
    if (!fits)
      findings.push(exportFrameError("additional", clip.id, "a complete clip as long as the interval"));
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
    models: [
      ...new Set<IAutoMovieModel>([...(props.models ?? []), ...[...shown.values()].map((
        { model },
      ) => model)]),
    ],
    clips: [{ id, duration }],
    format,
    recipient,
    request: {
      revision: [id, motion.digest, ...shown.keys()].join("/"),
      ...props.request,
    },
    generation: props.generation,
  });
  return {
    request,
    source: {
      acquire(asked, reject): IAutoMovieExportSource.IGeneration | null {
        for (const finding of findings) reject?.(finding);
        const generation: IAutoMovieExportSource.IGeneration | null = source.acquire(
          asked,
          reject,
        );
        if (!generation) return null;
        const templates: Map<IAutoMovieModel, IAutoMovieRenderPreparedModel> = new Map();
        const release = ownExportTemplates(generation, templates.values());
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
    const leaving: Map<number, Set<number>> = new Map();
    const departures: Map<number, Map<number, IAutoMovieStagedSampleBody>> = new Map();
    const order: number[] = [];
    const lastSlot: Map<number, number> = new Map();
    let borrowed: boolean = false;
    function bodiesAt(
      second: number,
      side: AutoMovieCompilerSide,
    ): IAutoMovieStagedSample["bodies"] {
      if (last?.second !== second || last.side !== side) {
        last = { second, side, bodies: props.read(second, side).bodies };
        borrowed = true;
      }
      return last.bodies;
    }
    function departure(end: number, slot: number): IAutoMovieStagedSampleBody {
      const known = departures.get(end);
      if (known) return known.get(order[slot]!)!;
      // A new read can overwrite the live pose. Preserve only subjects still
      // to be consumed, once even when several different departures follow.
      if (last && borrowed) {
        const bodies: IAutoMovieStagedSampleBody[] = [];
        for (let i = slot + 1; i < order.length; ++i) {
          const body: number = order[i]!;
          bodies[body] ??= copyPose(last.bodies[body]!);
        }
        last = { ...last, bodies };
        borrowed = false;
      }
      const poses = props.read(end, "left").bodies;
      const leavingTogether = leaving.get(end)!;
      const current: number = order[slot]!;
      if (leavingTogether.size === 1 && lastSlot.get(current) === slot) return poses[current]!;
      const group: Map<number, IAutoMovieStagedSampleBody> = new Map();
      for (const body of leavingTogether)
        if (lastSlot.get(body)! > slot) group.set(body, copyPose(poses[body]!));
      departures.set(end, group);
      return poses[current]!;
    }
    const clips: IAutoMovieExportSource.IClip[] = [];
    const outcomes: IAutoMovieExportOutcome[] = [];
    for (const [name, { model, number, joints, webs, target }] of shown) {
      let template: IAutoMovieRenderPreparedModel | undefined = templates.get(
        model,
      );
      if (!target && !template) {
        template = prepareSceneModel(model);
        templates.set(model, template);
      }
      const slot: number = order.length;
      const staged: ReturnType<typeof prepareExportStaged> = prepareExportStaged({
        id: name,
        source: ["scene", id, "placement", name],
        model,
        target: target ?? template!.instantiate().model,
        body: {
          rig: motion.bodies[number]!.rig,
          ...(joints && { joints }),
          ...(webs && { webs }),
        },
        motion: {
          motion,
          body: number,
          interval,
          read: (second, side): IAutoMovieStagedSampleBody => bodiesAt(second, side)[number]!,
        },
        times,
      }, (end) => departure(end, slot));
      if (!staged.success)
        for (const error of staged.errors)
          reject?.({ ...error, path: JSON.stringify(["placement", name]) + "." + error.path });
      if (!staged.value) continue;
      order.push(number);
      lastSlot.set(number, slot);
      for (const { start, end } of motion.bodies[number]!.exists) {
        if (end <= interval.start || end >= interval.end || start >= end) continue;
        let group = leaving.get(end);
        if (!group) {
          group = new Set();
          leaving.set(end, group);
        }
        group.add(number);
      }
      clips.push(staged.value);
      outcomes.push(...staged.value.outcomes);
    }
    const joined: ReturnType<typeof prepareExportClip> = prepareExportClip({
      id,
      duration,
      channels: [],
      read: (): AutoMovieRenderExport.IFrame => ({
        world: new Map(),
        weights: new Map(),
      }),
      additional: [...clips, ...additional],
    });
    if (!joined.success) {
      for (const error of joined.errors) reject?.(error);
      return { clip: null, outcomes };
    }
    const clip = joined.value;
    return {
      clip: {
        ...clip,
        sample(time, side) {
          try {
            return clip.sample!(time, side);
          } finally {
            last = null;
            departures.clear();
          }
        },
      },
      outcomes,
    };
  }
}

/** Own just what the staged binding reads, without solver or resume state. */
function copyPose(body: IAutoMovieStagedSampleBody): IAutoMovieStagedSampleBody {
  if (body.type === "absent") return { type: "absent" };
  return {
    type: "present",
    frames: body.frames.slice(),
    values: body.values.slice(),
    loose: body.loose.map((points) => points.slice()),
    cells: body.cells.map((cells) => cells?.slice() ?? null),
    velocities: null,
    rates: null,
    looseSpeeds: null,
  };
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
