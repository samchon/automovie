import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPartAdd,
  IAutoMovieMotionHumanPartLookTilt,
  IAutoMovieMotionHumanPartTrunkLean,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import { AutoMovieMotionHumanLimits } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { HUMAN_HEAD_NECK } from "../partner-contact/HUMAN_HEAD_NECK";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { SPINE } from "./SPINE";
import { STRETCHES } from "./STRETCHES";
import type { StretchInstant } from "./StretchInstant";
import { stretchCalf } from "./stretchCalf";
import { stretchSelfContact } from "./stretchSelfContact";
import { stretchYoga } from "./stretchYoga";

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
 * - `overheadSide`: both arms rise overhead to the shoulder flexion
 *   `stretch.overheadShoulder` with the elbows at `stretch.overheadElbow`, the
 *   palms facing in as they hang; the spine bends toward the other side by the
 *   share of its joints' summed lateral range, the feet planted and the arms
 *   riding the chest, since their angles are the shoulders' own.
 * - `calf`: the `side` foot steps back into a split stance and the straight
 *   rear leg leans forward by the share of that ankle's dorsiflexion range
 *   over a bending front knee, the heel down (`stretchCalf`).
 * - `warriorOne`, `warriorTwo` and `triangle`: the other foot steps back into
 *   a split stance in front of the `side` leg and lands turned out, and the
 *   body takes the yoga pose as deep as the share of each joint's range
 *   allows (`stretchYoga`), reading the overhead arms of `warriorOne` from
 *   `stretch.overheadShoulder` and `stretch.overheadElbow`.
 *
 * Parameter context: The standing entry and the stretch.
 * Returns: The prepared stretch, with `enter`, `reachEnd` and `release`.
 * Refuses `parameter` on a negative `hold`, and as the commands refuse.
 */
export function stretch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>,
): ReturnType<typeof stretchSelfContact> {
  const { kind, manner }: typeof context.params = context.params;
  const side: AutoMovieHumanSide = context.params.side ?? "right";
  const toward: AutoMovieHumanSide = side === "right" ? "left" : "right";
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  function read(
    key: IAutoMovieMotionHumanDefault.INumericValue["key"],
  ): number {
    const numbered: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key });
    uses.push(numbered.use);
    return numbered.value;
  }
  const enter: number = read("stretch.enter");
  const held: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "hold",
    context.params.hold ?? read("stretch.hold"),
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
    },
  );
  if (!held.success) return held;
  const hold: number = held.value;
  const share: number = read(
    context.params.depth === "mild" ? "stretch.mild" : "stretch.moderate",
  );
  if (kind === "crossBody" || kind === "quadriceps" || kind === "tree")
    return stretchSelfContact(context, { kind, side, enter, hold, share, uses });
  if (kind === "calf")
    return stretchCalf(context, { enter, hold, share, uses });
  if (kind === "warriorOne" || kind === "warriorTwo" || kind === "triangle")
    return stretchYoga(context, { kind, enter, hold, share, read, uses });
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<StretchInstant>> =
    AutoMovieMotionHumanPhases.sequenceResult<StretchInstant>(context, {
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "enter", length: enter },
        { name: "reachEnd", length: hold, still: true },
        { name: "release", length: enter },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<StretchInstant> = clock.value;
  const rise: number = phases.time("reachEnd") - phases.time("start");
  const fall: number = phases.end - phases.time("release");
  const limits: IAutoMovieMotionHumanLimits = AutoMovieMotionHumanLimits.of(
    context,
  );
  // A side bend toward the right is a positive abduction of each cervical and
  // spinal joint (+Z, negative toward the left), so its room is the range's
  // maximum; toward the left, the negated minimum.
  function lateral(bone: AutoMovieHumanoidBone): number | undefined {
    const range: IAutoMovieMotionHumanLimits.IRange | undefined =
      limits.joints[bone]?.abduction;
    // A joint the body leaves free has no measured range: it neither bounds a
    // shared roll nor adds a share of its own.
    if (range === undefined) return undefined;
    const room: number = toward === "right" ? range.maximum : -range.minimum;
    return Number.isFinite(room) ? Math.max(0, room) : undefined;
  }
  // Each stretching operand reads the limits and defaults only when its part
  // runs: after the stance, and the arms only after the lean is admitted.
  const operands: IAutoMovieMotionHumanBinding<StretchInstant>["operands"] =
    kind === "neckSide"
      ? [
          { type: "stand", props: {} },
          {
            type: "lookTilt",
            get props(): IAutoMovieMotionHumanPartLookTilt<StretchInstant | "start" | "end">["props"] {
              return {
                start: "start",
                end: "end",
                rise,
                fall,
                // The roll is shared by the neck and the head in fixed shares,
                // so the chain's room is the least the two joints' shares allow.
                roll:
                  share *
                  Math.min(
                    (lateral("neck") ?? Infinity) / HUMAN_HEAD_NECK,
                    (lateral("head") ?? Infinity) / (1 - HUMAN_HEAD_NECK),
                  ),
                toward,
              };
            },
          },
        ]
      : [
          { type: "stand", props: {} },
          {
            type: "trunkLean",
            get props(): IAutoMovieMotionHumanPartTrunkLean<StretchInstant | "start" | "end">["props"] {
              return {
                start: "start",
                end: "end",
                rise,
                fall,
                toward: { type: "heading", azimuth: toward === "left" ? 90 : -90 },
                angle:
                  share *
                  SPINE.reduce(
                    (sum: number, bone: AutoMovieHumanoidBone): number =>
                      sum + (lateral(bone) ?? 0),
                    0,
                  ),
                share: "spine",
              };
            },
          },
          {
            type: "add",
            get props(): IAutoMovieMotionHumanPartAdd<StretchInstant | "start" | "end">["props"] {
              return (arms ??= raise());
            },
          },
        ];
  // The arms rise by their own clinical angles, so they ride the chest the
  // lean bends: each joint adds what the entry posture leaves to its target.
  // Their defaults are read, and published, once.
  let arms: IAutoMovieMotionHumanPartAdd<StretchInstant | "start" | "end">["props"] | undefined;
  function raise(): IAutoMovieMotionHumanPartAdd<StretchInstant | "start" | "end">["props"] {
    const shoulder: number = read("stretch.overheadShoulder");
    const elbow: number = read("stretch.overheadElbow");
    const entry: IAutoMovieMotionHumanPosture["joints"] =
      context.entry.posture.joints;
    function from(bone: AutoMovieHumanoidBone, target: number): number {
      return target - (entry[bone]?.[0] ?? 0);
    }
    return {
      start: "start",
      end: "end",
      rise,
      fall,
      angles: {
        leftUpperArm: [from("leftUpperArm", shoulder), 0, 0],
        rightUpperArm: [from("rightUpperArm", shoulder), 0, 0],
        leftLowerArm: [from("leftLowerArm", elbow), 0, 0],
        rightLowerArm: [from("rightLowerArm", elbow), 0, 0],
      },
    };
  }
  return withContactWarnings(
    STRETCHES[kind === "neckSide" ? 0 : 1]!(context, {
      clocks: [phases],
      operands,
      // The plan reads the defaults at assembly, after every stretching part.
      baseDefaults: uses,
    }),
    clock,
  );
}
