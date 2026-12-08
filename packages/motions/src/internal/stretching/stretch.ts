import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanStretch,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_HEAD_NECK } from "../partner-contact/HUMAN_HEAD_NECK";

/** The stretch's instants. */
type StretchInstant = "start" | "enter" | "reachEnd" | "release" | "end";

/** The bones a standing side bend shares (`AutoMovieMotionHumanTrunk.lean`'s `spine`). */
const SPINE: readonly AutoMovieHumanoidBone[] = ["spine", "chest", "upperChest"];

/**
 * The turn from the `shoulder` place's frame (+X the body's left, +Y the
 * trunk's up, +Z its forward) to a palm's frame held there (`align: "frame"`,
 * +Y out of the palm, +Z along the fingers): fingers up, the right palm
 * facing the body's left (+Y to +X) and the left palm its right, so the two
 * face.
 */
const PALM_IN: Readonly<Record<AutoMovieHumanSide, IAutoMovieQuaternion>> = {
  right: { x: -0.5, y: -0.5, z: -0.5, w: 0.5 },
  left: { x: -0.5, y: 0.5, z: 0.5, w: 0.5 },
};

/**
 * A standing static stretch held and released (`IAutoMovieMotionHumanStretch`).
 *
 * The phrase enters over the defaults key `stretch.enter`, holds `hold`
 * seconds (the key `stretch.hold` when absent) and releases over the same
 * entry seconds; the manner scales the moving phases by its tempo and the hold
 * by its hold factor. The depth's share of the joint range is the key
 * `stretch.mild` or `stretch.moderate`. `side` names the stretched side, so a
 * side bend leans away from it.
 *
 * - `neckSide`: the head rolls toward the other shoulder by the share of the
 *   cervical chain's lateral range, the neck and head each within its own.
 * - `overheadSide`: both arms reach overhead from their shoulders, the elbows
 *   flexed by `stretch.overheadElbow`, palms facing; the spine bends toward
 *   the other side by the share of its joints' summed lateral range, the feet
 *   planted and the arms riding the chest.
 *
 * Parameter context: The standing entry and the stretch.
 * Returns: The prepared stretch, with `enter`, `reachEnd` and `release`.
 * Refuses `parameter` on `kind` for the poses waiting on their laws (#4892),
 * on `hold` when negative, and as the commands refuse.
 */
export function stretch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>,
): IAutoMovieMotionHumanPrepared {
  const { kind, manner } = context.params;
  if (kind !== "neckSide" && kind !== "overheadSide")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "kind",
      value: kind,
      reason: `the ${kind} stretch needs an own-body contact law no command holds yet (#4892)`,
      fix: "choose neckSide or overheadSide",
    });
  const side: AutoMovieHumanSide = context.params.side ?? "right";
  const toward: AutoMovieHumanSide = side === "right" ? "left" : "right";
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  function read(key: IAutoMovieMotionHumanDefault.Key): number {
    const numbered: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key });
    uses.push(numbered.use);
    return numbered.value;
  }
  const enter: number = read("stretch.enter");
  const hold: number = AutoMovieMotionHumanRefusal.Bound.least(
    "hold",
    context.params.hold ?? read("stretch.hold"),
    0,
    "s",
  );
  const share: number = read(
    context.params.depth === "mild" ? "stretch.mild" : "stretch.moderate",
  );
  const phases: IAutoMovieMotionHumanPhases<StretchInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "enter", length: enter },
        { name: "reachEnd", length: hold, still: true },
        { name: "release", length: enter },
      ],
    });
  const rise: number = phases.time("reachEnd") - phases.time("start");
  const fall: number = phases.end - phases.time("release");
  const limits: IAutoMovieMotionHumanLimits = AutoMovieMotionHumanLimits.of(context);
  // A side bend toward the right is a positive abduction of each cervical and
  // spinal joint (+Z, negative toward the left), so its room is the range's
  // maximum; toward the left, the negated minimum.
  function lateral(bone: AutoMovieHumanoidBone): number {
    const range: IAutoMovieMotionHumanLimits.IRange | undefined =
      limits.joints[bone]?.abduction;
    if (range === undefined) return Infinity;
    return Math.max(0, toward === "right" ? range.maximum : -range.minimum);
  }
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.stand(
    context,
    { phases },
  );
  const parts: IAutoMovieMotionHumanPreparedPart[] =
    kind === "neckSide"
      ? [
          AutoMovieMotionHumanLook.tilt(context, {
            phases,
            start: "start",
            end: "end",
            rise,
            fall,
            // The roll is shared by the neck and the head in fixed shares, so
            // the chain's room is the least the two joints' shares allow.
            roll:
              share *
              Math.min(
                lateral("neck") / HUMAN_HEAD_NECK,
                lateral("head") / (1 - HUMAN_HEAD_NECK),
              ),
            toward,
          }),
        ]
      : overhead();
  function overhead(): IAutoMovieMotionHumanPreparedPart[] {
    const lean: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanTrunk.lean(
      context,
      {
        phases,
        start: "start",
        end: "end",
        rise,
        fall,
        toward: { type: "heading", azimuth: toward === "left" ? 90 : -90 },
        angle:
          share *
          SPINE.map(lateral).reduce((sum: number, room: number) => sum + room, 0),
        share: "spine",
      },
    );
    // The arms reach from shoulders the lean carries, so their goals are read
    // on the posture the stand and the lean make.
    const over: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [base, lean]);
    const { upperArm, forearm, hand, shoulderHalfWidth, handBreadth } =
      context.body.measure;
    const elbow: number = read("stretch.overheadElbow");
    // The palm lies half a hand beyond the wrist along the forearm, at the
    // elbow's flexion from the straight arm (law of cosines).
    const outer: number = forearm + hand / 2;
    const reach: number = Math.sqrt(
      upperArm * upperArm +
        outer * outer +
        2 * upperArm * outer * Math.cos((elbow * Math.PI) / 180),
    );
    // The palms face a hand's breadth apart over the midline.
    const inward: number = Math.max(0, shoulderHalfWidth - handBreadth / 2);
    const height: number = Math.sqrt(
      Math.max(0, reach * reach - inward * inward),
    );
    function arm(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanReach.IArm<StretchInstant> {
      const goal: IAutoMovieMotionHumanEffectorGoal = {
        effector: { type: "hand", side, surface: "palm" },
        target: {
          type: "offset",
          of: { type: "place", name: "shoulder", side },
          transform: {
            position: { x: side === "right" ? inward : -inward, y: height, z: 0 },
            rotation: PALM_IN[side],
          },
        },
        align: "frame",
        margin: { type: "bend", least: elbow },
      };
      return {
        phases,
        side,
        stages: [{ type: "goal", goal, start: "reachEnd", end: "release" }],
        back: "end",
        shape: "flat",
        beneath: base,
      };
    }
    return [
      lean,
      AutoMovieMotionHumanReach.both(over, { left: arm("left"), right: arm("right") }),
    ];
  }
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "any", window: "anytime", blend: "smooth" }],
    }),
    phases,
    base,
    parts: parts.map(
      (part: IAutoMovieMotionHumanPreparedPart, index: number) =>
        index === 0 ? { ...part, defaults: [...part.defaults, ...uses] } : part,
    ),
  });
}
