import { AutoMovieCoreRandom } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanCue,
  IAutoMovieRandom,
  IAutoMovieResult,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { AutoMovieMotionHumanCue } from "../../primitives/human/perform/AutoMovieMotionHumanCue";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Prepare a synchronized infantry line-volley cue package:
 * - `drum`: beat/downbeat cadence track from `AutoMovieMotionHumanCue.beats`
 *   (default 120 BPM quick time, US Army TC 3-21.5);
 * - `commands`: preparatory caution + execution word track from
 *   `AutoMovieMotionHumanCue.orders` (consumed by each soldier via
 *   `sync: { of, event, latency: "reaction" }`);
 * - `misfires`: deterministic seeded subset of `misfireCount` unique soldier
 *   subjects drawn without replacement via partial Fisher-Yates shuffle.
 */
export function prepareHumanRifleVolleyTrack(props: {
  bpm?: number;
  beats: number;
  drumStart?: number;
  meter?: number;
  orders: readonly IAutoMovieMotionHumanCue.IOrder[];
  soldiers?: readonly string[];
  misfireCount?: number;
  seed?: string;
}): IAutoMovieResult<
  {
    drum: readonly IAutoMovieScheduleCue[];
    commands: readonly IAutoMovieScheduleCue[];
    misfires: ReadonlySet<string>;
  },
  IAutoMovieMotionError,
  null
> {
  const bpm: number = props.bpm ?? QUICK_TIME_BPM;
  const drum: ReturnType<typeof AutoMovieMotionHumanCue.beats> =
    AutoMovieMotionHumanCue.beats({
      bpm,
      count: props.beats,
      ...(props.drumStart === undefined ? {} : { start: props.drumStart }),
      ...(props.meter === undefined ? {} : { meter: props.meter }),
    });
  if (!drum.success) return drum;

  const commands: ReturnType<typeof AutoMovieMotionHumanCue.orders> =
    AutoMovieMotionHumanCue.orders(props.orders);
  if (!commands.success)
    return {
      success: false,
      value: null,
      errors: commands.errors,
      ...(commands.warnings === undefined
        ? {}
        : { warnings: commands.warnings }),
    };

  const soldiers: readonly string[] = props.soldiers ?? [];
  const misfireCount: number = props.misfireCount ?? 0;
  if (
    !Number.isInteger(misfireCount) ||
    misfireCount < 0 ||
    misfireCount > soldiers.length
  ) {
    return refuseHumanMotion({
      kind: "parameter",
      axis: "misfireCount",
      value: misfireCount,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: soldiers.length,
        unit: "soldiers",
      },
      reason: `misfireCount (${misfireCount}) must be an integer between 0 and the soldier count (${soldiers.length})`,
      fix: "choose a whole number of misfires within the roster size",
    });
  }

  const misfires: Set<string> = new Set();
  if (misfireCount > 0) {
    const pool: string[] = [...soldiers];
    const random: IAutoMovieRandom = AutoMovieCoreRandom.createRandom(
      AutoMovieCoreRandom.deriveSeed(
        props.seed ?? "line-volley",
        "rifle",
        "volley",
        "misfires",
      ),
    );
    for (let i: number = 0; i < misfireCount; ++i) {
      const remaining: number = pool.length - i;
      const pick: number = i + Math.floor(random.float(0) * remaining);
      const chosen: string = pool[pick]!;
      pool[pick] = pool[i]!;
      pool[i] = chosen;
      misfires.add(chosen);
    }
  }

  const warnings: IAutoMovieMotionError[] = [
    ...(drum.warnings ?? []),
    ...(commands.warnings ?? []),
  ];
  return {
    success: true,
    value: {
      drum: drum.value,
      commands: commands.value,
      misfires,
    },
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}

/** Quick-time infantry march cadence in beats per minute (US Army TC 3-21.5). */
const QUICK_TIME_BPM: number = 120;
