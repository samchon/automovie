import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanBalance } from "../../primitives/human/authoring/balance/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRepeat } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanRepeat";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";
import { HUMAN_TOUCH_EFFECTORS } from "./HUMAN_TOUCH_EFFECTORS";
import { HUMAN_TOUCH_INTERRUPTS } from "./HUMAN_TOUCH_INTERRUPTS";
import { HUMAN_TOUCH_REACH_SHARE } from "./HUMAN_TOUCH_REACH_SHARE";
import type { ITouchStroke } from "./ITouchStroke";
import { TOUCH_STROKES } from "./TOUCH_STROKES";
import { locateTouch } from "./locateTouch";
import { touchSpread } from "./touchSpread";
import { touchingHand } from "./touchingHand";

type Instant =
  | "approach"
  | "strokeStart"
  | "strokeEnd"
  | "relax"
  | "start"
  | "end";
type Arm = Omit<IAutoMovieMotionHumanReach.IArm<Instant>, "phases">;

/**
 * Bring one hand, or both, onto a region, repeat the kind's stroke on it, dwell
 * and go back.
 */
export function playTouch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  repetition?: number,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanTouch.IParams = context.params;
  const prop: string | undefined = p.prop;
  const kind: IAutoMovieMotionHumanTouchForm.Kind = p.kind ?? "pat";
  const form: ITouchStroke = TOUCH_STROKES[kind];
  const still: boolean = form.seconds === undefined && form.speed === undefined;
  const seconds: number | undefined = repetition ?? form.seconds;
  const count: number = p.count ?? form.count;
  const used: IAutoMovieMotionHumanTouchEffector.IEffector =
    HUMAN_TOUCH_EFFECTORS[p.effector ?? "palm"];
  const own: AutoMovieHumanoidRegion | undefined =
    p.target.kind === "self" ||
    (p.target.kind === "person" && p.target.subject === context.subject)
      ? p.target.region
      : undefined;
  const hand: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule = touchingHand(
    p,
    own,
  );
  const keep: IAutoMovieMotionHumanReach.IKeep | undefined =
    p.target.kind !== "person" || own !== undefined
      ? undefined
      : p.clear === undefined
        ? { subjects: [], onPartner: p.target }
        : { subjects: [{ type: "performer", subject: p.target.subject }] };

  /** One hand, or what it holds, on its region, or beside it for a staged miss. */
  function place(
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionFrameTarget,
    tool: string | undefined,
  ): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector:
        tool === undefined
          ? { type: "hand", side, surface: used.surface }
          : {
              type: "held",
              prop: tool,
              ...(p.point === undefined ? {} : { site: p.point }),
            },
      target:
        p.clear === undefined
          ? target
          : {
              type: "proportional",
              of: target,
              y: { shares: { hand: p.clear } },
            },
      align: "contact",
      margin: {
        type: "share",
        share: p.arms === "straight" ? 1 : HUMAN_TOUCH_REACH_SHARE,
      },
      ...(p.tracking === undefined ? {} : { track: "live" as const }),
    };
  }

  function lead(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorGoal {
    return place(side, locateTouch(p.target, p.site, side), prop);
  }

  /** The kind's stroke from a place on the region and back. */
  function stroke(
    from: IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieMotionHumanRepeat.IStroke {
    function amplitude(
      measure: "lift" | "travel",
    ): IAutoMovieMotionFrameTargetProportional.IDistance {
      return {
        shares: { hand: form[measure] ?? 0 },
        factor: touchSpread(kind, measure, 1),
      };
    }
    return {
      type: "between",
      from,
      to: {
        ...from,
        target: {
          type: "proportional",
          of: from.target,
          y: amplitude("lift"),
          ...(p.tangent === "across"
            ? { x: amplitude("travel") }
            : { z: amplitude("travel") }),
        },
      },
    };
  }

  function arm(goal: IAutoMovieMotionHumanEffectorGoal, side: AutoMovieHumanSide, leads: boolean): Arm {
    return {
      side,
      stages: [
        ...(still
          ? []
          : [
              {
                type: "stroke" as const,
                stroke: stroke(goal),
                effector: goal.effector,
                count,
                start: "strokeStart" as const,
                end: "strokeEnd" as const,
              },
            ]),
        { type: "goal", goal, start: "strokeEnd", end: "relax" },
      ],
      back: "end",
      upright: "end",
      elbow: { type: p.elbow === "level" ? "level" : "strain" },
      ...(own === undefined ? {} : { recourse: ["lean" as const] }),
      ...(leads && prop !== undefined ? {} : { shape: used.shape }),
      ...(keep === undefined ? {} : { keep }),
      ...(p.rests === undefined
        ? {}
        : {
            rests: p.rests
              .filter((rest) => (rest.hand === "first") === leads)
              .map(({ part, on }) => ({
                part,
                on: side === (leads ? "right" : "left") ? on : otherBone(on),
              })),
          }),
    };
  }

  /** What both arms do when one hand leads. */
  function reach(side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand<Instant> {
    const free: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const leading: Arm = arm(lead(side), side, true);
    const other: Arm | undefined =
      p.other !== undefined
        ? arm(place(free, locateTouch(p.other, undefined, free), undefined), free, false)
        : own !== undefined && /^(forearm|wrist|handBack)/.test(own)
          ? presentForearm(free)
          : undefined;
    if (other === undefined) return AutoMovieMotionHumanReach.arm(leading);
    return AutoMovieMotionHumanReach.both(
      side === "left"
        ? { left: leading, right: other }
        : { left: other, right: leading },
    );
  }

  function acting(
    act: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return typeof hand === "string" ? act(hand) : actBySide(hand, act);
  }

  function timed(
    length: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanPhases.Length,
  ): IAutoMovieMotionHumanPhases.Length {
    return typeof hand === "string"
      ? length(hand)
      : {
          type: "sided",
          by: hand,
          left: length("left"),
          right: length("right"),
        };
  }

  const travel: IAutoMovieMotionHumanPhases.Length = timed((side) => {
    const { target, effector }: IAutoMovieMotionHumanEffectorGoal = lead(side);
    return {
      type: "transport",
      reach: AutoMovieMotionHumanReach.travel({
        limb: `${side}Arm`,
        side,
        target,
        effector,
      }),
    };
  });

  /** The fingers close on a grip, or curl as far as the kind asks. */
  function fingers(): IAutoMovieMotionHumanOperand<Instant>[] {
    const { curl }: ITouchStroke = form;
    if (prop !== undefined) return [];
    const gripped: IAutoMovieMotionTarget = p.target;
    if (
      gripped.kind === "prop" &&
      (p.effector ?? "palm") === "palm" &&
      (kind === "hold" || kind === "squeeze")
    )
      return [
        acting((side) =>
          AutoMovieMotionHumanHand.close<Instant>({
            side,
            target: { type: "site", entity: gripped.subject, site: gripped.point },
            start: "strokeEnd",
            end: "relax",
          })),
      ];
    return curl === undefined
      ? []
      : [
          acting((side) =>
            AutoMovieMotionHumanHand.shape<Instant>({
              side,
              shape: used.shape,
              curl,
              start: "strokeStart",
              end: "relax",
            })),
        ];
  }

  return performLayered<Instant>(context, {
    family: "touch",
    overlay: true,
    decisive: "strokeStart",
    interrupts: HUMAN_TOUCH_INTERRUPTS,
    timing: {
      phases: [
        { name: "approach", length: travel, event: false },
        {
          name: "strokeStart",
          length: still
            ? 0
            : seconds !== undefined
              ? { type: "part", of: seconds, share: count }
              : timed((side) =>
                  AutoMovieMotionHumanRepeat.length(
                    AutoMovieMotionHumanRepeat.of({
                      stroke: stroke(lead(side)),
                      effector: lead(side).effector,
                      count,
                      start: "strokeStart",
                      end: "strokeEnd",
                      ...(form.speed === undefined ? {} : { speed: form.speed }),
                    }),
                  )),
          fixed: true,
        },
        {
          name: "strokeEnd",
          length: p.hold ?? {
            type: "range",
            range: touchSpread(kind, "hold", form.hold),
          },
          still: true,
        },
        { name: "relax", length: travel },
      ],
      names: { strokeStart: "ready" },
      ...(p.manner === undefined ? {} : { manner: p.manner }),
    },
    limbs: [acting(reach)],
    effects: [
      ...(prop === undefined
        ? []
        : [
            acting((side) =>
              AutoMovieMotionHumanCustody.prepareCarry({
                prop,
                sides: [side],
                start: "start",
                end: "end",
              })),
          ]),
      ...fingers(),
      ...(p.balance === undefined
        ? []
        : [
            AutoMovieMotionHumanBalance.keep<Instant>({
              ...(p.balance.by === undefined ? {} : { by: p.balance.by }),
              start: "start",
              end: "end",
            }),
          ]),
    ],
  });
}

/** Hold one's own forearm across the waist, palm down, for the other hand. */
function presentForearm(side: AutoMovieHumanSide): Arm {
  return {
    side,
    stages: [
      {
        type: "goal",
        goal: {
          effector: { type: "forearm", side },
          target: { type: "place", name: "presented", side },
        },
        start: "strokeStart",
        end: "relax",
      },
    ],
    back: "end",
    recourse: [],
  };
}

/** The other side's bone of a pair. */
function otherBone(bone: string): string {
  return bone.startsWith("left")
    ? `right${bone.slice(4)}`
    : bone.startsWith("right")
      ? `left${bone.slice(5)}`
      : bone;
}
