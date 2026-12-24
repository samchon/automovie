import { AutoMovieGeometryMotionKeys, AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieMotionInterval, IAutoMovieResolvedRig, IAutoMovieStagedSampleBody } from "@automovie/interface";

import type { IAutoMovieRenderBodyMotion } from "../../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderSkinWorkers } from "../../scene/mesh/IAutoMovieRenderSkinWorkers";
import type { IContactPoser } from "./IContactPoser";
import type { ISkinKeyChoice } from "./ISkinKeyChoice";
import type { ISkinKeyLanes } from "./ISkinKeyLanes";
import type { ISkinKeyWorkers } from "./ISkinKeyWorkers";
import type { IStagedFold } from "./IStagedFold";
import type { IStagedOutputs } from "./IStagedOutputs";
import type { IStagedPose } from "./IStagedPose";
import type { IStagedSkin } from "./IStagedSkin";

import type { IStagedSkinPlayer } from "./IStagedSkinPlayer";
import { listStagedFolds } from "./listStagedFolds";
import { stagedSkinSteps } from "./stagedSkinSteps";
import { stagedWay } from "./stagedWay";

/** The keys of one skin, from the begin of the motion on. */
interface ITrack {
  readonly keys: { readonly second: number; readonly value: AutoMovieGeometrySkinKeys.ISurface }[];

  /** Whether the keys reach the end of the motion. */
  whole: boolean;
}

/** One interval without a jump, as the choice of keys reads it. */
interface IPart {
  readonly choice: ISkinKeyChoice;
  readonly secondOf: (pose: number) => number;
}

/**
 * Greatest seconds between the poses that choose the keys. The curves decide a
 * shorter step where they are quick.
 *
 * @todo Leave this limit out once the longer steps of slow motions were compared
 *   with the solved skins of a human.
 */
const LONGEST_STEP: number = 0.02;

/** How far the drawn skin may lie from the solved one between keys, metres. */
const SURFACE_TOLERANCE: number = 0.005;

/** The share of its lever that a small fold may miss at most, so that a lid is as exact as a hip. */
const LEVER_SHARE: number = 1 / 50;

/**
 * Prepare the contacts and correctives of the skins of a body, live or from keys
 * that are solved before a motion plays.
 *
 * @param linkOf Number of the link that carries a bone.
 */
export function prepareStagedSkin({ contacts, rig, outputs, poseOf, linkOf }: {
  readonly contacts: readonly IContactPoser[];
  readonly rig: IAutoMovieResolvedRig;
  readonly outputs: IStagedOutputs;
  readonly poseOf: (values: Float64Array) => IStagedPose;
  readonly linkOf: (bone: string) => number;
}): IStagedSkin {
  /** Each solver with the shape it was prepared from. */
  const solvers: Map<IContactPoser, readonly [AutoMovieGeometrySkinKeys.ISource, AutoMovieGeometrySkinKeys.ISolver]> = new Map();
  function solverOf(contact: IContactPoser, source: AutoMovieGeometrySkinKeys.ISource): AutoMovieGeometrySkinKeys.ISolver {
    const known = solvers.get(contact);
    if (known && known[0] === source) return known[1];
    const solver: AutoMovieGeometrySkinKeys.ISolver = AutoMovieGeometrySkinKeys.prepareSolver(source);
    solvers.set(contact, [source, solver]);
    return solver;
  }
  function draw(values: Float64Array): void {
    if (!contacts.length) return;
    const { pose, bones }: IStagedPose = poseOf(values);
    for (const contact of contacts) contact(pose, bones);
  }

  /** Cut the motion for one skin, and tell how its surface is asked for. */
  function partsOf(contact: IContactPoser, source: AutoMovieGeometrySkinKeys.ISource, { motion, body, interval, read }: IAutoMovieRenderBodyMotion): readonly IPart[] {
    const folds: readonly IStagedFold[] = listStagedFolds(source.mesh, source.rest, linkOf, (link): number => rig.links[link]!.parent);
    const reaches: ReadonlyMap<number, number> = channelReaches(source, outputs);
    const tolerance = (lever: number): number => Math.min(SURFACE_TOLERANCE, lever * LEVER_SHARE);
    const widest: number = Math.max(0, ...folds.map(({ radius }): number => radius));
    /** Whether each coordinate moves the skin, for the others must not ask for a solve. */
    const links: ReadonlySet<number> = new Set(folds.flatMap(({ from, to }): readonly number[] => stagedWay(rig, from, to).map(({ link }): number => link)));
    const moving: readonly number[] = rig.coordinates.flatMap(({ link }, i): readonly number[] => links.has(link) || reaches.has(i) ? [i] : []);
    return stagedSkinSteps({ motion, body, interval, folds, reaches, tolerance, longest: LONGEST_STEP }).map(({ start, end, count }): IPart => {
      const secondOf = (pose: number): number => pose === count ? end : start + (pose * (end - start)) / count;
      function valuesOf(pose: number): Float64Array {
        const side: AutoMovieCompilerSide = pose === count && end > start ? "left" : "right";
        const sample: IAutoMovieStagedSampleBody = read(secondOf(pose), side);
        if (sample.type === "absent") throw new Error(`The body ${motion.bodies[body]!.id} does not exist at ${secondOf(pose)} s, which its motion says it does.`);
        return sample.values;
      }
      const requests: Map<number, AutoMovieGeometrySkinKeys.IRequest> = new Map();
      return {
        secondOf,
        choice: {
          program: AutoMovieGeometryMotionKeys.describe() + AutoMovieGeometrySkinKeys.prepareMiss.toString(),
          tolerance: widest > 0 ? tolerance(widest) : SURFACE_TOLERANCE,
          // Turns count in radians, so that a turn and a slide weigh alike.
          poses: Array.from({ length: count + 1 }, (_, pose): Float64Array => {
            const values: Float64Array = valuesOf(pose);
            return Float64Array.from(moving, (i): number => rig.coordinates[i]!.unit === "deg" ? values[i]! * Math.PI / 180 : values[i]!);
          }),
          requestOf: (pose): AutoMovieGeometrySkinKeys.IRequest => {
            let request: AutoMovieGeometrySkinKeys.IRequest | undefined = requests.get(pose);
            if (!request) {
              const values: Float64Array = valuesOf(pose);
              const posed: IStagedPose = poseOf(values);
              request = outputs.during(values, (): AutoMovieGeometrySkinKeys.IRequest => contact.request(posed.pose, posed.bones));
              requests.set(pose, request);
            }
            return request;
          },
        },
      };
    });
  }

  function prepare(motion: IAutoMovieRenderBodyMotion, workers?: IAutoMovieRenderSkinWorkers): IStagedSkinPlayer {
    const { interval: { start, end } }: { readonly interval: IAutoMovieMotionInterval } = motion;
    const tracks: readonly ITrack[] = contacts.map((): ITrack => ({ keys: [], whole: false }));
    /** The seconds that someone waits for. */
    const waiting: Map<() => void, number> = new Map();
    let stop: () => void = (): void => undefined;
    const stopped: Promise<void> = new Promise((resolve): void => {
      stop = resolve;
    });

    /** Whether no later key can change what is drawn at a second. */
    function holds({ keys, whole }: ITrack, second: number): boolean {
      return whole || (keys.length > 0 && second < keys.at(-1)!.second);
    }
    function tell(): void {
      for (const [resolve, second] of waiting) if (tracks.every((track): boolean => holds(track, second))) {
        waiting.delete(resolve);
        resolve();
      }
    }
    async function solve(contact: IContactPoser, track: ITrack): Promise<void> {
      const source: AutoMovieGeometrySkinKeys.ISource = contact.source();
      const parts: readonly IPart[] = partsOf(contact, source, motion);
      const miss: ReturnType<typeof AutoMovieGeometrySkinKeys.prepareMiss> = AutoMovieGeometrySkinKeys.prepareMiss(source.reach, source.mesh.positions.length / 3);
      if (!workers || !source.portable) {
        const solver: AutoMovieGeometrySkinKeys.ISolver = solverOf(contact, source);
        for (const { choice: { poses, tolerance, requestOf }, secondOf } of parts)
          for (const { pose, value } of AutoMovieGeometryMotionKeys.select(poses, (at): AutoMovieGeometrySkinKeys.ISurface => solver.solve(requestOf(at)), miss, tolerance))
            track.keys.push({ second: secondOf(pose), value: { ...value, shading: solver.shade(requestOf(pose), value.offsets), offsets: null } });
        track.whole = true;
        return;
      }
      const lanes: ISkinKeyLanes = (workers as ISkinKeyWorkers).bind(source);
      try {
        /** The keys found so far, in their order, each with its normals. */
        let shaded: Promise<void> = Promise.resolve();
        for (const { choice, secondOf } of parts)
          await chooseKeys(lanes, choice, miss, (pose, value): void => {
            shaded = Promise.all([lanes.shade(choice.requestOf(pose), value), shaded]).then(([shading]): void => {
              track.keys.push({ second: secondOf(pose), value: { ...value, shading, offsets: null } });
              tell();
            });
            // The whole track fails with it.
            shaded.catch((): void => undefined);
          });
        await shaded;
        track.whole = true;
        tell();
      } finally {
        lanes.close();
      }
    }

    // Without workers every key is there before the first await returns.
    const done: Promise<void> = Promise.race([stopped, Promise.all(contacts.map((contact, i): Promise<void> => solve(contact, tracks[i]!))).then((): void => undefined)]);
    return {
      done, stop,
      ready: (second): Promise<void> => {
        if (tracks.every((track): boolean => holds(track, second))) return Promise.resolve();
        const reached: Promise<void> = new Promise((resolve): void => {
          waiting.set(resolve, second);
        });
        return Promise.race([done, reached]);
      },
      draw: (values, second, side = "right"): void => {
        if (!contacts.length) return;
        if (second < start || second > end) throw new Error(`The skin was prepared from ${start} to ${end} s and is asked for ${second} s.`);
        const { pose, bones }: IStagedPose = poseOf(values);
        for (const [i, contact] of contacts.entries()) {
          const track: ITrack = tracks[i]!;
          const { keys }: ITrack = track;
          if (!holds(track, second)) {
            contact(pose, bones);
            continue;
          }
          // Two keys at one second are both sides of a jump.
          const found: number = keys.findIndex((key): boolean => side === "left" ? key.second >= second : key.second > second);
          const next: number = found === -1 ? keys.length - 1 : found;
          const to: ITrack["keys"][number] = keys[next]!;
          const from: ITrack["keys"][number] = found > 0 ? keys[next - 1]! : to;
          contact.replay(pose, from.value, to.value, to.second > from.second ? (second - from.second) / (to.second - from.second) : 0);
        }
      },
    };
  }
  return { draw, prepare };
}

/** Find the keys of one part on several threads, or read the choice of an earlier motion. */
async function chooseKeys(
  lanes: ISkinKeyLanes,
  choice: ISkinKeyChoice,
  miss: ReturnType<typeof AutoMovieGeometrySkinKeys.prepareMiss>,
  add: (pose: number, value: AutoMovieGeometrySkinKeys.ISurface) => void,
): Promise<void> {
  const known: readonly number[] | null = (await lanes.choices?.read(choice)) ?? null;
  if (known) {
    // The first keys play first, so later ones only fill the lanes.
    const values: Promise<AutoMovieGeometrySkinKeys.ISurface>[] = [];
    for (const [i, pose] of known.entries()) {
      while (values.length < Math.min(known.length, i + 1 + lanes.count)) {
        const value: Promise<AutoMovieGeometrySkinKeys.ISurface> = lanes.solve(choice.requestOf(known[values.length]!), Promise.resolve());
        // A failure is met where the loop comes to it.
        value.catch((): void => undefined);
        values.push(value);
      }
      add(pose, await values[i]!);
    }
    return;
  }
  const asked: number[] = [];
  const keys: number[] = [];
  await AutoMovieGeometryMotionKeys.solve(
    choice.poses,
    (pose, needed): Promise<AutoMovieGeometrySkinKeys.ISurface> => {
      void needed.then((): void => void asked.push(pose));
      return lanes.solve(choice.requestOf(pose), needed);
    },
    miss, choice.tolerance, lanes.count,
    ({ pose, value }): void => {
      keys.push(pose);
      add(pose, value);
    },
  );
  lanes.choices?.write(choice, asked, keys);
}

/**
 * The greatest way that each channel moves a point of a skin by its targets, metres.
 *
 * A target that follows a channel through a curve is not listed, because its rate
 * jumps at the corners of the curve. The longest step alone limits it.
 */
function channelReaches({ mesh: { targets = [] } }: AutoMovieGeometrySkinKeys.ISource, { channelsOf }: IStagedOutputs): ReadonlyMap<number, number> {
  const names: ReadonlySet<string> = new Set(targets.map(({ name }): string => name));
  const reaches: Map<number, number> = new Map();
  for (const { name, driver, positions } of targets) {
    if (driver) continue;
    let most: number = 0;
    for (let at: number = 0; at < positions.length; at += 3) most = Math.max(most, Math.hypot(positions[at]!, positions[at + 1]!, positions[at + 2]!));
    for (const channel of channelsOf(name, names)) reaches.set(channel, (reaches.get(channel) ?? 0) + most);
  }
  return reaches;
}
