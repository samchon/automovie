import {
  AutoMovieGeometryMotionKeys,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometrySkinKeys,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieModelOutput,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import type { AutoMovieKinematicsSkinKeys } from "@automovie/kinematics";

import type { IAutoMovieRenderBodyMotion } from "../../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderSkinWorkers } from "../../scene/mesh/IAutoMovieRenderSkinWorkers";
import { DRAWN_SIZE_SHARE } from "./DRAWN_SIZE_SHARE";
import type { IContactPoser } from "./IContactPoser";
import type { IRigOutputs } from "./IRigOutputs";
import type { ISkinKeyChoice } from "./ISkinKeyChoice";
import type { ISkinKeyLanes } from "./ISkinKeyLanes";
import type { ISkinKeyWorkers } from "./ISkinKeyWorkers";
import type { ISkinReaches } from "./ISkinReaches";
import type { IStagedFold } from "./IStagedFold";
import type { IStagedSkin } from "./IStagedSkin";
import type { IStagedSkinPlayer } from "./IStagedSkinPlayer";
import { limitStagedSkin } from "./limitStagedSkin";
import { listStagedFolds } from "./listStagedFolds";
import { measureSkinReaches } from "./measureSkinReaches";
import { stagedSkinSteps } from "./stagedSkinSteps";
import { stagedWay } from "./stagedWay";

type Miss = ReturnType<typeof AutoMovieGeometrySkinKeys.prepareMiss>;

/** One solved surface that a skin is drawn from. */
interface IKey {
  readonly second: number;

  /** The part of the motion that it belongs to, and its pose there. */
  readonly part: number;
  readonly pose: number;

  readonly value: AutoMovieGeometrySkinKeys.ISurface;
}

/** The keys of one skin, from the begin of the motion on. */
interface ITrack {
  readonly keys: IKey[];

  /** Whether the keys reach the end of the motion. */
  whole: boolean;
}

/** One interval without a jump, as the choice of keys reads it. */
interface IPart {
  readonly choice: ISkinKeyChoice;
  readonly secondOf: (pose: number) => number;

  /** The same interval in steps of half the length. */
  readonly halve: () => IPart;
}

/**
 * Greatest seconds between the poses that choose the keys: a frame of film. The curves
 * decide a shorter step where they are quick.
 */
const LONGEST_STEP: number = 1 / 24;


/** The share of its lever that a small fold may miss at most, so that a lid is as exact as a hip. */
const LEVER_SHARE: number = 1 / 50;

/**
 * Prepare the contacts and correctives of the skins of a body, live or from keys
 * that are solved before a motion plays.
 *
 * @param rig The rig that the staging moves.
 * @param drawn The rig of the model, which follows it.
 * @param stated What the channels of the model move.
 * @param tell Hears of a second where the drawn skin lies further from the solved
 *   one than it may, by how many times, although the steps were halved there.
 */
export function prepareStagedSkin({ contacts, rig, drawn, outputs, stated, tell: tellMiss }: {
  readonly contacts: readonly IContactPoser[];
  readonly rig: IAutoMovieResolvedRig;
  readonly drawn: AutoMovieKinematicsSkinKeys.IDrawn;
  readonly outputs: IRigOutputs;
  readonly stated: readonly IAutoMovieModelOutput[];
  readonly tell: (second: number, times: number) => void;
}): IStagedSkin {
  const { links, coordinates }: AutoMovieGeometryRigPoseOperations.INumberedRig = drawn.poser.rig;
  const carriers: ReadonlyMap<string, number> = new Map(
    links.map(({ id }, link): [string, number] => [id, drawn.carriers[link]!]),
  );
  /** The coordinates of the links that the model alone has. Its own rig tells what moves them. */
  const beside: readonly number[] = coordinates.flatMap(({ link }, i): readonly number[] =>
    link >= 0 && rig.links.every(({ id }): boolean => id !== links[link]!.id) ? [i] : [],
  );
  /** Each solver with the shape it was prepared from. */
  const solvers: Map<IContactPoser, readonly [AutoMovieGeometrySkinKeys.ISource, AutoMovieGeometrySkinKeys.ISolver]> = new Map();
  function solverOf(
    contact: IContactPoser,
    source: AutoMovieGeometrySkinKeys.ISource,
  ): AutoMovieGeometrySkinKeys.ISolver {
    const known = solvers.get(contact);
    if (known && known[0] === source) return known[1];
    const solver: AutoMovieGeometrySkinKeys.ISolver = AutoMovieGeometrySkinKeys.prepareSolver(
      source,
    );
    solvers.set(contact, [source, solver]);
    return solver;
  }
  function draw(bones: readonly IAutoMovieResolvedBone[]): void {
    for (const contact of contacts) contact(bones);
  }

  /** Cut the motion for one skin, and tell how its surface is asked for and judged. */
  function partsOf(
    contact: IContactPoser,
    source: AutoMovieGeometrySkinKeys.ISource,
    { motion, body, interval, read }: IAutoMovieRenderBodyMotion,
  ): { readonly parts: readonly IPart[]; readonly miss: Miss } {
    const levers: ISkinReaches = measureSkinReaches(source.mesh, source.rest);
    const folds: readonly IStagedFold[] = listStagedFolds(
      source.mesh,
      levers,
      (bone): number => carriers.get(bone)!,
      (link): number => rig.links[link]!.parent,
    );
    const reaches: ReadonlyMap<number, number> = channelReaches(
      source,
      rig,
      drawn.poser.rig,
      stated,
    );
    const most: number = sizeOf(source.mesh.positions) * DRAWN_SIZE_SHARE;
    const tolerance = (lever: number): number => Math.min(
      most,
      lever * LEVER_SHARE,
    );
    const limits: Float64Array = limitStagedSkin(
      source.mesh,
      levers,
      tolerance,
    );
    /** Whether each coordinate moves the skin, for the others must not ask for a solve. */
    const turning: ReadonlySet<number> = new Set(
      folds.flatMap(({ from, to }): readonly number[] =>
        stagedWay(rig, from, to).map(({ link }): number => link),
      ),
    );
    const moving: readonly number[] = rig.coordinates.flatMap(
      ({ link }, i): readonly number[] =>
        turning.has(link) || reaches.has(i) ? [i] : [],
    );
    return {
      miss: AutoMovieGeometrySkinKeys.prepareMiss(
        source.reach,
        limits.length,
        limits,
      ),
      parts: stagedSkinSteps({ motion, body, interval, folds, reaches, tolerance, longest: LONGEST_STEP }).map(
        partOf,
      ),
    };

    function partOf(
      { start, end, count }: ReturnType<typeof stagedSkinSteps>[number],
    ): IPart {
      const secondOf = (pose: number): number => pose === count
        ? end
        : start + (pose * (end - start)) / count;
      function valuesOf(pose: number): Float64Array {
        const side: AutoMovieCompilerSide = pose === count && end > start
          ? "left"
          : "right";
        const sample: IAutoMovieStagedSampleBody = read(secondOf(pose), side);
        // A body is hidden while it does not exist, so any pose may stand there.
        return sample.type === "absent"
          ? motion.bodies[body]!.still
          : sample.values;
      }
      const requests: Map<number, AutoMovieGeometrySkinKeys.IRequest> = new Map();
      return {
        secondOf,
        halve: (): IPart => partOf({ start, end, count: 2 * count }),
        choice: {
          program: AutoMovieGeometryMotionKeys.describe() + AutoMovieGeometrySkinKeys.prepareMiss.toString(),
          tolerance: 1,
          limits,
          poses: Array.from({ length: count + 1 }, (_, pose): Float64Array => {
            const values: Float64Array = valuesOf(pose);
            const { values: posed } = drawn.pose(values);
            return Float64Array.of(
              ...moving.map((i): number => scaled(rig.coordinates[i]!, values[i]!)),
              ...beside.map((i): number => scaled(coordinates[i]!, posed[i]!)),
            );
          }),
          requestOf: (pose): AutoMovieGeometrySkinKeys.IRequest => {
            let request: AutoMovieGeometrySkinKeys.IRequest | undefined = requests.get(pose);
            if (!request) {
              const posed: AutoMovieGeometryRigPoseOperations.IPosedRig = drawn.pose(valuesOf(pose));
              const bones: readonly IAutoMovieResolvedBone[] =
                AutoMovieGeometryRigPoseOperations.linkBones(drawn.poser.rig, posed.frames);
              request = outputs.during(posed, (): AutoMovieGeometrySkinKeys.IRequest => contact.request(bones));
              requests.set(pose, request);
            }
            return request;
          },
        },
      };
    }
  }

  function prepare(
    motion: IAutoMovieRenderBodyMotion,
    workers?: IAutoMovieRenderSkinWorkers,
  ): IStagedSkinPlayer {
    const { interval: { start, end } }: { readonly interval: IAutoMovieMotionInterval } = motion;
    const tracks: readonly ITrack[] = contacts.map(
      (): ITrack => ({ keys: [], whole: false }),
    );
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
      for (const [resolve, second] of waiting) if (
        tracks.every((
        track,
      ): boolean => holds(track, second))
      ) {
        waiting.delete(resolve);
        resolve();
      }
    }
    async function solve(contact: IContactPoser, track: ITrack): Promise<void> {
      const source: AutoMovieGeometrySkinKeys.ISource = contact.source();
      const { parts, miss }: ReturnType<typeof partsOf> = partsOf(
        contact,
        source,
        motion,
      );
      /** Tell of a part whose skin is still too far off where its folds are deepest. */
      function admit(
        { secondOf }: IPart,
        { pose }: IProbe,
        times: number,
      ): void {
        if (times > 1) tellMiss(secondOf(pose), times);
      }
      if (!workers || !source.portable) {
        const solver: AutoMovieGeometrySkinKeys.ISolver = solverOf(
          contact,
          source,
        );
        const choose = (
          { choice: { poses, tolerance, requestOf }, secondOf }: IPart,
          part: number,
        ): readonly IKey[] =>
          AutoMovieGeometryMotionKeys.select(poses, (
            at,
          ): AutoMovieGeometrySkinKeys.ISurface => solver.solve(requestOf(at)), miss, tolerance)
            .map(({ pose, value }): IKey => ({ second: secondOf(pose), part, pose, value: { ...value, shading: solver.shade(requestOf(pose), value.offsets), offsets: null } }));
        const measure = (
          { choice }: IPart,
          { pose, from, to, share }: IProbe,
        ): number =>
          miss(
            from.value,
            to.value,
            share,
            solver.solve(choice.requestOf(pose)),
          );
        for (const [i, part] of parts.entries()) {
          let keys: readonly IKey[] = choose(part, i);
          const probe: IProbe | null = probeDeepest(keys);
          if (probe && measure(part, probe) > 1) {
            const half: IPart = part.halve();
            keys = choose(half, i);
            const again: IProbe | null = probeDeepest(keys);
            if (again) admit(half, again, measure(half, again));
          }
          track.keys.push(...keys);
        }
        track.whole = true;
        return;
      }
      const lanes: ISkinKeyLanes = (workers as ISkinKeyWorkers).bind(source);
      try {
        /** The keys found so far, in their order, each with its normals. */
        let shaded: Promise<void> = Promise.resolve();
        async function choose(
          { choice, secondOf }: IPart,
          part: number,
          found: (key: IKey) => void,
        ): Promise<void> {
          await chooseKeys(lanes, choice, miss, (pose, value): void => {
            shaded = Promise.all([lanes.shade(choice.requestOf(pose), value), shaded]).then((
              [shading],
            ): void =>
              found({ second: secondOf(pose), part, pose, value: { ...value, shading, offsets: null } }));
            // The whole track fails with it.
            shaded.catch((): void => undefined);
          });
        }
        const measure = async (
          { choice }: IPart,
          { pose, from, to, share }: IProbe,
        ): Promise<number> =>
          miss(
            from.value,
            to.value,
            share,
            await lanes.solve(choice.requestOf(pose), Promise.resolve()),
          );
        for (const [i, part] of parts.entries())
          await choose(part, i, (key): void => {
            track.keys.push(key);
            tell();
          });
        await shaded;
        track.whole = true;
        tell();
        // The motion can play by now. What is found between its keys replaces them.
        const probes: readonly (IProbe | null)[] = parts.map(
          (_, i): IProbe | null =>
            probeDeepest(track.keys.filter(({ part }): boolean => part === i)),
        );
        const misses: readonly number[] = await Promise.all(
          parts.map(async (part, i): Promise<number> =>
            probes[i] ? measure(part, probes[i]) : 0,
          ),
        );
        for (const [i, part] of parts.entries()) if (misses[i]! > 1) {
          const half: IPart = part.halve();
          const keys: IKey[] = [];
          await choose(half, i, (key): void => void keys.push(key));
          await shaded;
          const first: number = track.keys.findIndex(
            (key): boolean => key.part === i,
          );
          track.keys.splice(
            first,
            track.keys.filter((key): boolean => key.part === i).length,
            ...keys,
          );
          const again: IProbe | null = probeDeepest(keys);
          if (again) admit(half, again, await measure(half, again));
        }
      } finally {
        lanes.close();
      }
    }

    // Without workers every key is there before the first await returns.
    const done: Promise<void> = Promise.race([
      stopped,
      Promise.all(contacts.map((contact, i): Promise<void> => solve(contact, tracks[i]!))).then(
        (): void => undefined,
      ),
    ]);
    return {
      done, stop,
      ready: (second): Promise<void> => {
        if (tracks.every((track): boolean => holds(track, second)))
          return Promise.resolve();
        const reached: Promise<void> = new Promise((resolve): void => {
          waiting.set(resolve, second);
        });
        return Promise.race([done, reached]);
      },
      draw: (bones, second, side = "right"): void => {
        if (second < start || second > end) {
          draw(bones);
          return;
        }
        for (const [i, contact] of contacts.entries()) {
          const track: ITrack = tracks[i]!;
          const { keys }: ITrack = track;
          if (!holds(track, second)) {
            contact(bones);
            continue;
          }
          // Two keys at one second are both sides of a jump.
          const found: number = keys.findIndex((key): boolean => side === "left" ? key.second >= second : key.second > second);
          const next: number = found === -1 ? keys.length - 1 : found;
          const to: ITrack["keys"][number] = keys[next]!;
          const from: ITrack["keys"][number] = found > 0 ? keys[next - 1]! : to;
          contact.replay(from.value, to.value, to.second > from.second ? (second - from.second) / (to.second - from.second) : 0);
        }
      },
    };
  }
  return { draw, prepare };
}

/** A value in which a turn and a slide weigh alike: radians or metres. */
function scaled({ unit }: IAutoMovieResolvedCoordinate, value: number): number {
  return unit === "deg" ? (value * Math.PI) / 180 : value;
}

/** The greatest side of the box around a skin at rest, metres. */
function sizeOf(positions: ArrayLike<number>): number {
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < positions.length; ++i) {
    low[i % 3] = Math.min(low[i % 3]!, positions[i]!);
    high[i % 3] = Math.max(high[i % 3]!, positions[i]!);
  }
  return Math.max(...high.map((value, axis): number => value - low[axis]!));
}

/** A pose between two keys at which the drawn skin is compared with the solved one. */
interface IProbe {
  readonly pose: number;
  readonly from: IKey;
  readonly to: IKey;

  /** The share of the way from one key to the other. */
  readonly share: number;
}

/**
 * Find the middle of the step in which the skins of a part press each other most.
 *
 * The choice of keys infers what happens inside a step from the poses at its ends.
 * Where two skins are deepest in each other that is least sure, so one more pose is
 * solved there. A part whose skins never press each other has nothing to compare.
 */
function probeDeepest(keys: readonly IKey[]): IProbe | null {
  let deepest: IKey | undefined;
  let most: number = 0;
  for (const key of keys)
    for (const shift of key.value.shifts) if (Math.abs(shift) > most) {
      most = Math.abs(shift);
      deepest = key;
    }
  if (!deepest) return null;
  // The last pose of a part has no step after it.
  const pose: number = Math.min(Math.floor(deepest.pose), Math.ceil(keys.at(-1)!.pose) - 1) +
    0.5;
  const next: number = keys.findIndex((key): boolean => key.pose > pose);
  if (next <= 0) return null;
  const [from, to]: readonly [IKey, IKey] = [keys[next - 1]!, keys[next]!];
  return { pose, from, to, share: (pose - from.pose) / (to.pose - from.pose) };
}

/** Find the keys of one part on several threads, or read the choice of an earlier motion. */
async function chooseKeys(
  lanes: ISkinKeyLanes,
  choice: ISkinKeyChoice,
  miss: Miss,
  add: (pose: number, value: AutoMovieGeometrySkinKeys.ISurface) => void,
): Promise<void> {
  const known: readonly number[] | null = (await lanes.choices?.read(choice)) ??
    null;
  if (known) {
    // The first keys play first, so later ones only fill the lanes.
    const values: Promise<AutoMovieGeometrySkinKeys.ISurface>[] = [];
    for (const [i, pose] of known.entries()) {
      while (values.length < Math.min(known.length, i + 1 + lanes.count)) {
        const value: Promise<AutoMovieGeometrySkinKeys.ISurface> = lanes.solve(
          choice.requestOf(known[values.length]!),
          Promise.resolve(),
        );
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
    miss,
    choice.tolerance,
    lanes.count,
    ({ pose, value }): void => {
      keys.push(pose);
      add(pose, value);
    },
  );
  lanes.choices?.write(choice, asked, keys);
}

/**
 * The greatest way that each staged channel moves a point of a skin by its targets, metres.
 *
 * A target that follows a value through a curve is not listed, because its rate
 * jumps at the corners of the curve. The longest step alone limits it.
 */
function channelReaches(
  { mesh: { targets = [] } }: AutoMovieGeometrySkinKeys.ISource,
  { coordinates }: IAutoMovieResolvedRig,
  drawn: AutoMovieGeometryRigPoseOperations.INumberedRig,
  stated: readonly IAutoMovieModelOutput[],
): ReadonlyMap<number, number> {
  const shares: readonly (readonly AutoMovieGeometrySkinKeys.IShare[])[] = AutoMovieGeometrySkinKeys.listShares(
    targets.map(({ name }): string => name),
    drawn,
    stated,
  );
  const reaches: Map<number, number> = new Map();
  for (const [i, { weight, positions }] of targets.entries()) {
    if (weight) continue;
    let most: number = 0;
    for (let at: number = 0; at < positions.length; at += 3)
      most =
        Math.max(most, Math.hypot(positions[at]!, positions[at + 1]!, positions[at + 2]!));
    for (const { channel, factor } of shares[i]!) {
      const { of } = drawn.coordinates[channel]!;
      const same: number = coordinates.findIndex((one): boolean => one.motion === "channel" && one.of === of);
      if (same >= 0) reaches.set(same, (reaches.get(same) ?? 0) + Math.abs(factor) * most);
    }
  }
  return reaches;
}
