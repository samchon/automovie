import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFloorStretch,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStretch,
  IAutoMovieResult,
} from "@automovie/interface";

import { contractRelax } from "../../../internal/stretching/contractRelax";
import { floorFold } from "../../../internal/stretching/floorFold";
import { standingStretch } from "../../../internal/stretching/standingStretch";

/** Supported standing and floor stretches held and released. */
export namespace AutoMovieMotionHumanStretching {
  /**
   * Fold forward from the long sit with both heels kept on the floor.
   *
   * @param context The seated entry, authored bend and seconds.
   * @returns The fold, held at `reached`.
   */
  export function seatedFold(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFloorStretch.IFold>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorFold(context);
  }

  /**
   * Fold toward one extended leg while the opposite sole meets its inner thigh.
   *
   * @param context The seated entry, extended side and authored leg angles.
   * @returns The fold, held at `reached`.
   */
  export function hurdlerStretch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFloorStretch.IHurdler>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorFold(context);
  }

  /**
   * Raise and hold the straight leg for a partner-assisted contract-relax stretch.
   *
   * The partner acquires the calf at `reachEnd1` with a live touch hold.
   * The stretched limb keeps its angle through `contract`, advances from
   * `relax`, and holds at `reachEnd2` before release. The back stays on the
   * support. Feland and Marin (2004) used an isometric contraction followed
   * by a relaxed hamstring stretch.
   *
   * @param context The supine entry and authored leg angles and phase seconds.
   * @returns The stretched performer's movement and the partner's timing cues.
   * @see https://doi.org/10.1136/bjsm.2003.010967
   */
  export function pnfHamstring(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFloorStretch.IPnf>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return contractRelax(context);
  }

  /**
   * Enter a standing static stretch, hold it at the depth's share of the joint
   * range and release it.
   *
   * The phrase enters over 1.5 s (the defaults key `stretch.enter`), holds
   * `hold` seconds (`stretch.hold`, 30 s, Bandy, Irion and Briggler 1997) and
   * releases over 1.5 s; the manner scales the moving phases by its tempo and
   * the hold by its hold factor. `mild` uses half of each joint's range and
   * `moderate` 0.9 of it (`stretch.mild`, `stretch.moderate`), on the
   * performer's own ranges. `side` names the stretched side, so a side bend
   * leans away from it, and the front leg of a yoga pose.
   *
   * - `neckSide`: the neck and the head bend toward the other shoulder.
   * - `crossBody`: the stretched arm crosses in front of the chest until its
   *   wrist passes the other shoulder, and the opposite palm meets its elbow.
   * - `overheadSide`: both arms rise overhead (`stretch.overheadShoulder`,
   *   `stretch.overheadElbow`), the palms facing in, while the spine bends
   *   toward the other side over planted feet.
   * - `calf`: the weight shifts over the other foot, and the `side` foot steps
   *   straight back from `lift` to `landed` (Jian et al. 1993). The hips travel
   *   forward over the bending front knee, its shank upright, until the
   *   straight rear leg leans by the depth's share of that ankle's dorsiflexion
   *   range with the heel down. The foot steps forward from `gathered` and
   *   lands beside the other at `returned`.
   * - `quadriceps`: the weight shifts over the opposite foot before the named
   *   one lifts. The raised knee bends at least 130 degrees and its same-side
   *   hand closes around the ankle.
   * - `tree`: the weight shifts the same way, and the lifted sole presses into
   *   the middle of the standing calf. The raised knee opens outward and the
   *   palms meet in front of the sternum.
   * - `warriorOne`, `warriorTwo`, `triangle` (B. K. S. Iyengar, Light on
   *   Yoga, 1966): the foot behind the `side` leg steps straight back and lands
   *   turned out. Warrior I sinks over the upright front shank until that thigh
   *   is level or a range ends, the pelvis square, the chest upright and the
   *   arms overhead. Warrior II sinks the same way with the pelvis and the chest
   *   opened toward the rear leg, the arms level along the stance and the head
   *   turned toward the front hand. Triangle keeps both legs straight, opens the
   *   pelvis, tilts it and the spine over the front leg and turns the head up,
   *   the arms in one line across the chest. The phrase is the calf stretch's.
   *
   * Every pose reports `enter`, `reachEnd` and `release`. The single-leg
   * poses add `lift`, `returned` and `settled`; the split-stance poses also
   * add `landed` and `gathered`. Cuts blend smoothly from `settled` for a
   * single-leg or split stance, and at any second for the other poses.
   * A same-body contact moves with the bone it touches and bears no external
   * weight.
   *
   * @param context The standing entry and the stretch.
   * @returns The stretch.
   */
  export function stretch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return standingStretch(context);
  }
}
