import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGymnastics,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** Gymnastics skills borne on the hands on the floor, over a vault and on a bar. */
export namespace AutoMovieMotionHumanGymnastics {
  export interface IHandstand extends IAutoMovieMotionHumanGymnastics.IParams {
    /** Time to bring both palms to the floor, seconds. */
    foldSeconds: number;
    /** Time to raise the legs over the planted hands, seconds. */
    invertSeconds: number;
    /** Posture shared by the two changes of support. */
    folded: IAutoMovieMotionHumanExerciseKey.IKey;
    /** Posture held over the planted hands. */
    inverted: IAutoMovieMotionHumanExerciseKey.IKey;
  }

  /** Transfer weight onto both palms, hold inverted and reverse the entry. */
  export function handstand(props: IHandstand): IAutoMovieMotionHumanPlay {
    const { hold, manner, foldSeconds, invertSeconds, folded, inverted } = props;
    return {
      name: "handstand",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "balance", operation: "support" },
        parts: [],
        policy: { decisive: "inverted" },
      },
      binding: {
        family: "gymnastics",
        yields: ["head"],
        timing: {
          ...(manner === undefined ? {} : { manner }),
          phases: [
            { name: "fold", length: foldSeconds, event: false },
            { name: "handsDown", length: invertSeconds },
            { name: "inverted", length: hold, still: true },
            { name: "relax", length: invertSeconds },
            { name: "release", length: foldSeconds },
          ],
          names: { inverted: "ready", end: "standing" },
        },
        operands: {
          balance: AutoMovieMotionHumanBase.support<string>({
            contacts: (["left", "right"] as const).flatMap(
              (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
                {
                  ...AutoMovieMotionHumanFoot.entryContact(side),
                  end: "handsDown",
                },
                {
                  effector: { type: "hand", side, surface: "palm" },
                  start: "handsDown",
                  end: "release",
                },
                {
                  ...AutoMovieMotionHumanFoot.entryContact(side),
                  start: "release",
                },
              ],
            ),
            keys: [
              { time: "handsDown", posture: folded },
              { time: "inverted", posture: inverted },
              { time: "relax", posture: inverted },
              { time: "release", posture: folded },
              { time: "end", posture: "entered" },
            ],
            ends: "standing",
          }),
        },
      },
    };
  }

  /** Travel through the palms with the skill's own order of hand and foot contacts. */
  export function tumble(
    p: IAutoMovieMotionHumanGymnastics.Tumble & { blend: number },
  ): IAutoMovieMotionHumanPlay {
    const vault: boolean = p.kind === "handspringVault";
    const wheel: boolean = p.kind === "cartwheel";
    const sideways: boolean = wheel || p.kind === "roundOff";
    const lead: AutoMovieHumanSide = p.kind === "handspringVault"
      ? "left"
      : p.lead;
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
    const course = AutoMovieMotionHumanBase.support<string>({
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
    });
    const cut = fromRelax(p.blend);
    return {
      name: p.kind,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "course", operation: "support" },
        parts: [],
        policy: { decisive: wheel ? "inverted" : "feetDown" },
      },
      binding: {
        family: p.kind,
        timing: {
          phases: beats.map(([, { seconds }], index) => ({
            name: beats[index - 1]?.[0] ?? "approach",
            length: seconds,
            fixed: true,
            event: index !== 0,
          })),
          names: { end: "relax" },
        },
        operands: { course },
        interrupts: { stand: [cut], walk: [cut] },
      },
    };
  }

  /** Draw to the first turning point, then let the bar and gravity time each half period. */
  export function barSwing(
    props: IAutoMovieMotionHumanGymnastics.IBarSwing & { blend: number },
  ): IAutoMovieMotionHumanPlay {
    const { holds, amplitude, count, draw, toward, blend } = props;
    const swing = AutoMovieMotionHumanBase.swing<string>({
      holds,
      amplitude,
      draw: toward,
      start: "swing1",
      end: "end",
    });
    const half = AutoMovieMotionHumanBase.measureSwing(swing);
    return {
      name: "barSwing",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "swing", operation: "swing" }, parts: [],
        policy: { decisive: "bottom1" },
      },
      binding: {
        family: "barSwing",
        timing: {
          phases: [
            { name: "draw", length: draw, fixed: true, event: false },
            ...Array.from({ length: 2 * count }, (
              _,
              index,
            ): IAutoMovieMotionHumanPhases.IPhase => ({
              name: `swing${index + 1}`, length: half, fixed: true, event: false,
            })),
          ],
          names: { end: "relax" },
        },
        operands: { swing },
        interrupts: { barSwing: [fromRelax(blend)] },
      },
    };
  }

  function fromRelax(blend: number): IAutoMovieMotionHumanInterruptRow {
    return {
      window: { start: "relax", end: 1 },
      entry: 0,
      kind: "inertialize",
      blend,
    };
  }
}
