import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanGymnastics,
  IAutoMovieMotionHumanPartSwing,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesDefault,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { defineHumanCuts } from "../../../internal/action-cuts/defineHumanCuts";
import { STOOD_POSTURE } from "../../../internal/base/STOOD_POSTURE";
import { performLayered } from "../../../internal/layered-action/performLayered";
import { AutoMovieMotionHumanFoot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";

/**
 * Gymnastics skills borne on the hands: on the floor, over a vault and on a bar.
 */
export namespace AutoMovieMotionHumanGymnastics {
  /**
   * Kick up from standing into a handstand, hold it and step down.
   *
   * Over the first half of the entry (`handstand.entry`, 1.5 s, provisional) the
   * body folds onto both hands, the trunk pitched `handstand.fold` (120 degrees,
   * provisional) over them with the legs straight under the hips and the arms
   * straight under the shoulders. Over the second half the feet leave the floor
   * and the body turns over the hands until it stands inverted on them alone, the
   * arms in line with the trunk and the centre of mass over the palms. The exit
   * reverses the entry. The manner times the entry and the exit, and the head is
   * left to overlays.
   *
   * Events: `handsDown` at the entry's middle, `inverted` (`ready`) when the body
   * stands on its hands, `relax` as the hold ends, `release` at the exit's middle,
   * when the feet bear again and the hands are about to leave the floor, and
   * `standing` as the body stands.
   *
   * @param context The performer, the seconds held inverted and the manner.
   * @returns The handstand, decisive at `inverted`.
   * @mechanics delegated
   */
  export function handstand(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymnastics.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { hold, manner }: IAutoMovieMotionHumanGymnastics.IParams = context.params;
    return performLayered<string>(context, {
      timing: {
        manner,
        phases: [
          { name: "fold", length: HALF_ENTRY, event: false },
          { name: "handsDown", length: HALF_ENTRY },
          { name: "inverted", length: hold, still: true },
          { name: "relax", length: HALF_ENTRY },
          { name: "release", length: HALF_ENTRY },
        ],
        names: { inverted: "ready", end: "standing" },
      },
      body: [
        AutoMovieMotionHumanBase.support<string>({
          contacts: (["left", "right"] as const).flatMap(
            (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
              { ...AutoMovieMotionHumanFoot.entryContact(side), end: "handsDown" },
              {
                effector: { type: "hand", side, surface: "palm" },
                start: "handsDown",
                end: "release",
              },
              { ...AutoMovieMotionHumanFoot.entryContact(side), start: "release" },
            ],
          ),
          keys: [
            { time: "handsDown", posture: FOLDED },
            { time: "inverted", posture: INVERTED },
            { time: "relax", posture: INVERTED },
            { time: "release", posture: FOLDED },
            { time: "end", posture: STOOD_POSTURE },
          ],
          ends: "standing",
        }),
      ],
      family: "gymnastics",
      yields: ["head"],
      decisive: "inverted",
    });
  }

  /**
   * Travel through the palms and land a cartwheel, round-off or handspring.
   *
   * Cartwheels release the first palm and land one foot at a time. Round-offs
   * take the palms in sequence and release them together into a two-foot
   * landing. Front handsprings take both palms at once and spring to both feet.
   * The vault adds flight from the feet to the paired contacts on the top.
   * The actor's timed posture keys give the shape of each part of the skill.
   *
   * @param context The athlete, the named skill, its contact frames and its
   *   posture keys.
   * @returns The skill, which can be cut into standing or walking from `relax`.
   * @mechanics delegated
   */
  export function tumble(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymnastics.Tumble>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IAutoMovieMotionHumanGymnastics.Tumble = context.params;
    const vault: boolean = p.kind === "handspringVault";
    const wheel: boolean = p.kind === "cartwheel";
    const sideways: boolean = wheel || p.kind === "roundOff";
    const lead: AutoMovieHumanSide = p.kind === "handspringVault" ? "left" : p.lead;
    const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
    const beats: readonly (readonly [string, IAutoMovieMotionHumanGymnastics.IBeat])[] = [
      ["kick", p.kick],
      ["handsDown", p.handsDown],
      ["inverted", p.inverted],
      ...(p.kind === "cartwheel"
        ? ([
            ["firstHandUp", p.firstHandUp],
            ["firstFootDown", p.firstFootDown],
          ] as const)
        : ([["release", p.release]] as const)),
      ["feetDown", p.feetDown],
      ["relax", p.relax],
    ];
    return performLayered<string>(context, {
      timing: {
        phases: beats.map(
          ([, { seconds }], index): IAutoMovieMotionHumanPhases.IPhase<string> => ({
            name: beats[index - 1]?.[0] ?? "approach",
            length: seconds,
            fixed: true,
            event: false,
          }),
        ),
        names: { end: "relax" },
      },
      body: [
        AutoMovieMotionHumanBase.support<string>({
          contacts: [
            {
              ...AutoMovieMotionHumanFoot.entryContact(lead),
              end: vault ? "kick" : "handsDown",
            },
            { ...AutoMovieMotionHumanFoot.entryContact(trail), end: "kick" },
            {
              effector: { type: "hand", side: lead, surface: "palm" },
              target: p.hands[lead],
              start: "handsDown",
              end: wheel ? "firstHandUp" : "release",
            },
            {
              effector: { type: "hand", side: trail, surface: "palm" },
              target: p.hands[trail],
              start: sideways ? "inverted" : "handsDown",
              end: wheel ? "firstFootDown" : "release",
            },
            {
              effector: { type: "foot", side: trail, point: "sole" },
              target: p.feet[trail],
              start: wheel ? "firstFootDown" : "feetDown",
            },
            {
              effector: { type: "foot", side: lead, point: "sole" },
              target: p.feet[lead],
              start: "feetDown",
            },
          ],
          flights: [
            ...(vault ? [{ start: "kick", end: "handsDown" }] : []),
            ...(wheel ? [] : [{ start: "release", end: "feetDown" }]),
          ],
          keys: beats.map(([time, { posture }]) => ({ time, posture })),
          balance: "free",
          ends: "standing",
        }),
      ],
      family: p.kind,
      decisive: wheel ? "inverted" : "feetDown",
      interrupts: defineHumanCuts({
        rows: [
          { target: "stand", window: "fromRelax", blend: "smooth" },
          { target: "walk", window: "fromRelax", blend: "smooth" },
        ],
      }),
    });
  }

  /**
   * Draw a gymnast to the first turning point and swing on the entered bar.
   *
   * The grips stay on the stationary bar through the draw and the swings. The
   * author gives the draw's seconds and angle, and gravity times the swings.
   * `bottom1` marks the decisive passage under the bar and `relax` the last turn.
   *
   * @param context The hanging athlete, the holds, the draw and the number of
   *   swings.
   * @returns The swing up to its last turning point.
   * @mechanics delegated
   */
  export function barSwing(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymnastics.IBarSwing>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { holds, amplitude, count, draw, toward }: IAutoMovieMotionHumanGymnastics.IBarSwing =
      context.params;
    const swing: IAutoMovieMotionHumanPartSwing<string> = AutoMovieMotionHumanBase.swing<string>({
      holds,
      amplitude,
      draw: toward,
      start: "swing1",
      end: "end",
    });
    return performLayered<string>(context, {
      timing: {
        phases: [
          { name: "draw", length: draw, fixed: true, event: false },
          ...Array.from(
            { length: AutoMovieMotionCompiler.measure({ kind: "halfCycles", cycles: count }) },
            (_, index): IAutoMovieMotionHumanPhases.IPhase<string> => ({
              name: `swing${index + 1}`,
              length: AutoMovieMotionHumanBase.measureSwing(swing),
              fixed: true,
              event: false,
            }),
          ),
        ],
        names: { end: "relax" },
      },
      body: [swing],
      family: "barSwing",
      decisive: "bottom1",
      interrupts: defineHumanCuts({
        rows: [{ target: "barSwing", window: "fromRelax", blend: "smooth" }],
      }),
    });
  }
}

/** Half of a handstand's entry or exit. */
const HALF_ENTRY: IAutoMovieMotionHumanPhasesDefault = {
  type: "default",
  key: "handstand.entry",
  share: 0.5,
};

/** The trunk's pitch over the hands as they reach the floor. */
const FOLD: IAutoMovieMotionHumanPhasesDefault = {
  type: "default",
  key: "handstand.fold",
};

/** Folded over the hands, the legs and the arms straight down to the floor. */
const FOLDED: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: FOLD,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperLeg: [FOLD, 0, 0],
    rightUpperLeg: [FOLD, 0, 0],
    leftUpperArm: [FOLD, 0, 0],
    rightUpperArm: [FOLD, 0, 0],
  },
};

/** A half turn over, the arms in line with the trunk overhead. */
const INVERTED: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 180,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [180, 0, 0],
    rightUpperArm: [180, 0, 0],
  },
};
