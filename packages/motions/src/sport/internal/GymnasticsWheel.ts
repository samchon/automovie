import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanGymnasticsWheel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPlacedWrist } from "../../compose/internal/prepareHumanPlacedWrist";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/*
 * The supported phase of a gymnastic turn: the body, a shape that changes with
 * the angle of its turn, rolls over its spokes (a foot, both feet, a hand, both
 * hands) as a wheel rolls without slipping, the lowest spoke bearing at every
 * angle.
 *
 * The table is built once per plan, a row every few degrees: the shape at that
 * angle is posed at the origin, the spoke whose joints reach lowest above their
 * bearing height bears, the root's height sets that spoke at its height and the
 * root's place keeps it where it came down. When the bearing spoke changes,
 * both are down, and the new one takes its place from where the old one holds
 * the root, so the root is continuous. A spoke of two joints (both feet, both
 * hands) bears at their middle.
 *
 * This is the cartwheel's rolling rule for any shape, axis and set of spokes,
 * and the cartwheel, the round-off and the handspring all roll on it. Nothing
 * is integrated: how fast the angle grows is the law's.
 */
export namespace GymnasticsWheel {
  /*
   * Roll a body's shape over its spokes.
   * Parameter props: The body, the shape at an angle (its root at the origin), the
   * spokes in order of preference, the root's floor place at angle 0, the
   * last angle and the angle between rows.
   * Returns: The table.
   */
  export function roll(
    props: IAutoMovieMotionHumanGymnasticsWheel.IRollProps,
  ): IAutoMovieMotionHumanGymnasticsWheel.IWheel {
    const count: number = Math.max(1, Math.ceil(props.until / props.step));
    const rows: IAutoMovieMotionHumanGymnasticsWheel.IRow[] = [];
    const requested: AutoMovieHumanoidBone[] = [];
    for (const spoke of props.spokes)
      for (const bone of spoke.bones)
        if (!requested.includes(bone)) requested.push(bone);
    const readBones: IHumanPoseBones = preparePoseBones(props.body, requested);
    const resolve = prepareResolveHumanPosture(props.body);
    const spokes = props.spokes.map((spoke) => ({
      indices: spoke.bones.map((bone) => AutoMovieEngineBoneIndex[bone]),
      height: spoke.height,
    }));
    let place: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (let i: number = 0; i <= count; i++) {
      const angle: number = (props.until * i) / count;
      const shaped: IAutoMovieMotionHumanPosture = props.shaped(angle);
      const bones: IAutoMovieResolvedBones = readBones(
        resolve({ ...shaped, limbs: {} }).pose,
      );
      const middles: IAutoMovieVector3[] = spokes.map(
        (spoke): IAutoMovieVector3 => {
          let x: number = 0;
          let y: number = 0;
          let z: number = 0;
          for (const index of spoke.indices) {
            const p: IAutoMovieVector3 = bones[index]!.worldPosition;
            x += p.x;
            y += p.y;
            z += p.z;
          }
          const n: number = spoke.indices.length;
          return { x: x / n, y: y / n, z: z / n };
        },
      );
      function reach(index: number): number {
        return middles[index]!.y - spokes[index]!.height;
      }
      let bears: number = 0;
      for (let s: number = 1; s < spokes.length; s++)
        if (reach(s) < reach(bears) - LEVEL) bears = s;
      const at: IAutoMovieVector3 = middles[bears]!;
      const before: IAutoMovieMotionHumanGymnasticsWheel.IRow | undefined =
        rows.at(-1);
      if (before === undefined)
        place = { x: props.start.x + at.x, y: 0, z: props.start.z + at.z };
      else if (before.bears !== bears) {
        // Both spokes are down: the new one takes its place from where the
        // old one holds the root.
        const old: IAutoMovieVector3 = middles[before.bears]!;
        place = {
          x: place.x - old.x + at.x,
          y: 0,
          z: place.z - old.z + at.z,
        };
      }
      rows.push({
        angle,
        root: {
          x: place.x - at.x,
          y: spokes[bears]!.height - at.y,
          z: place.z - at.z,
        },
        bears,
      });
    }
    const roots = rows
      .slice(0, -1)
      .map((row, index) =>
        AutoMovieEngineVector3.prepareLerp(row.root, rows[index + 1]!.root),
      );
    return {
      rows,
      root: (angle: number): IAutoMovieVector3 => {
        const u: number =
          (Math.min(props.until, Math.max(0, angle)) / props.until) * count;
        const index: number = Math.min(count - 1, Math.floor(u));
        return roots[index]!(u - index);
      },
    };
  }

  /*
   * The contact windows of a rolled table: one per joint of each run of a
   * bearing spoke, a joint's windows joined when it bears on through a change
   * of spoke (a foot bearing alone, then with the other).
   * Parameter wheel: The table.
   * Parameter spokes: Its spokes.
   * Parameter ratioOf: Pure, total angle-to-time conversion for this fixed turn,
   * returning its action ratio; the law's analytic or inverse minimum-jerk
   * clock.
   * Returns: The windows, in order of their start.
   */
  export function contacts(
    wheel: IAutoMovieMotionHumanGymnasticsWheel.IWheel,
    spokes: readonly IAutoMovieMotionHumanGymnasticsWheel.ISpoke[],
    ratioOf: (angle: number) => number,
  ): IAutoMovieMotionHumanContactWindow[] {
    const runs: IContactRun[] = [];
    // A joint's running window is its last run, and the last row it bore at,
    // by the joint's bone index.
    const latest: (IContactRun | undefined)[] = [];
    wheel.rows.forEach(
      (row: IAutoMovieMotionHumanGymnasticsWheel.IRow, index: number): void => {
        const spoke: IAutoMovieMotionHumanGymnasticsWheel.ISpoke =
          spokes[row.bears]!;
        for (const bone of spoke.bones) {
          const running: IContactRun | undefined =
            latest[AutoMovieEngineBoneIndex[bone]];
          if (running !== undefined && running.row === index - 1) {
            running.end = row.angle;
            running.row = index;
          } else {
            const run: IContactRun = {
              part: bone,
              start: row.angle,
              end: row.angle,
              row: index,
              support: spoke.support,
            };
            runs.push(run);
            latest[AutoMovieEngineBoneIndex[bone]] = run;
          }
        }
      },
    );
    const endpointAngles = new Set<number>();
    for (const run of runs) {
      endpointAngles.add(run.start);
      endpointAngles.add(run.end);
    }
    const ratios = new Map<number, number>();
    for (const angle of endpointAngles) ratios.set(angle, ratioOf(angle));
    return runs.map(
      (run: IContactRun): IAutoMovieMotionHumanContactWindow => ({
        part: run.part,
        kind: "plant",
        start: ratios.get(run.start)!,
        end: ratios.get(run.end)!,
        support: run.support,
      }),
    );
  }

  /*
   * The seconds at which a wheel turned through `until` degrees on one
   * minimum-jerk progress over `duration` reaches an angle: the inverse of the
   * progress, by bisection.
   * Parameter angle: The angle, degrees.
   * Parameter until: The whole turn, degrees.
   * Parameter duration: The turn's seconds.
   * Returns: Seconds since the turn's start.
   */
  export function prepareWhen(
    until: number,
    duration: number,
  ): (angle: number) => number {
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (angle: number): number => {
      // The ends are exact: minimum-jerk progress is flat at both, so a
      // bisection lands short of them, and a window that ends with the roll
      // must end at the action's own last instant for what follows to read it.
      if (angle <= 0) return 0;
      if (angle >= until) return duration;
      let low: number = 0;
      let high: number = 1;
      for (let i: number = 0; i < 30; i++) {
        const middle: number = (low + high) / 2;
        if (until * share(middle) < angle) low = middle;
        else high = middle;
      }
      return ((low + high) / 2) * duration;
    };
  }

  /*
   * The height of a wrist over a palm laid flat on the floor, the height a
   * hand's spoke bears at above its surface.
   * Parameter body: The body.
   * Returns: Metres.
   */
  export function laid(body: IAutoMovieMotionHumanBody): number {
    return prepareHumanPlacedWrist(
      body,
      "left",
    )({
      point: { x: 0, y: 0, z: 0 },
      facing: { x: 0, y: -1, z: 0 },
      forward: { x: 0, y: 0, z: 1 },
    }).y;
  }

  /*
   * How much lower a later spoke must reach to take the weight from an earlier
   * one, metres: two spokes level within it keep the earlier.
   */
  const LEVEL: number = 1e-3;
}

/*
 * One ordered contact run before its fixed geometric endpoint angles become
 * times.
 */
interface IContactRun {
  /*
   * The bone that bears throughout this contiguous run.
   */
  part: IAutoMovieMotionHumanContactWindow["part"];

  /*
   * The first bearing row's angle, degrees.
   */
  start: number;

  /*
   * The last bearing row's angle, degrees.
   */
  end: number;

  /*
   * The last bearing row's index, used only to join contiguous rows.
   */
  row: number;

  /*
   * The support retained from the run's first row, as in the original contact
   * rule.
   */
  support: IAutoMovieMotionHumanContactWindow.ISupport;
}
