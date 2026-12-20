import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanSelfAction,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Self-directed gestures and vocal expressions over the entered support. */
export namespace AutoMovieMotionHumanExpression {
  export type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;
  type Angles = IAutoMovieMotionHumanPose.Angles;
  type Operation = IAutoMovieMotionHumanOperand;
  type Timing = IAutoMovieMotionHumanPhases.ISequence<string, string>;
  type Phrase = { approach: number; recover: number };

  function play(
    name: string, timing: Timing, decisive: string, cut: string,
    work: readonly Operation[], free: readonly AutoMovieHumanSide[],
  ): IPlay {
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "entered", props: { require: { free } } },
        parts: [{ type: "inputs", name: "expression", over: ["base"] }],
        policy: {
          decisive,
          interrupts: { any: [{ window: { start: cut, end: 1 }, kind: "inertialize", entry: 0, blend: 0.15 }] },
        },
      },
      binding: { timing, groups: { expression: work } },
    };
  }

  function pose(angles: Angles, start: string, peak: string, leave: string, end: string): Operation {
    return AutoMovieMotionHumanPose.add<string>({
      angles, start, end, rise: { start, end: peak }, fall: { start: leave, end },
    });
  }

  /** A whole beat in seconds and the time to its maximum within that beat. */
  export interface IPulse<A extends Angles = Angles> {
    duration: number;
    /** A ranged length can vary the peak without shifting the next beat. */
    peak: IAutoMovieMotionHumanPhases.Length;
    angles: A;
  }

  export interface IPhrase<A extends Angles> extends Phrase {
    pulses: readonly [IPulse<A>, ...IPulse<A>[]];
  }

  type Heave = Required<Pick<Angles, "chest" | "leftShoulder" | "rightShoulder">>;

  function pulses(
    p: IPhrase<Angles>, first: string, stem: string, last: string,
  ): { phases: IAutoMovieMotionHumanPhases.IPhase[]; work: Operation[] } {
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "approach", length: p.approach, event: false },
    ];
    const work: Operation[] = [];
    let start = first;
    for (const [index, pulse] of p.pulses.entries()) {
      const peak = stem + (index + 1);
      const end = index + 1 === p.pulses.length ? last : "beatStart" + (index + 2);
      const beat = { type: "split", of: pulse.duration, lead: pulse.peak, exact: true } as const;
      phases.push(
        { name: start, length: { ...beat, take: "lead" }, event: start === first },
        { name: peak, length: { ...beat, take: "rest" } },
      );
      work.push(pose(pulse.angles, start, peak, peak, end));
      start = end;
    }
    phases.push({ name: last, length: p.recover });
    return { phases, work };
  }

  /** Pulse the jaw, shoulders and chest on each voiced note. */
  export function laugh(p: IPhrase<Heave & Required<Pick<Angles, "jaw">>>): IPlay {
    const { phases, work } = pulses(p, "voice", "note", "recover");
    return play("laugh", { phases }, "voice", "recover", work, []);
  }

  /** Cover the cheek throughout the authored sequence of sobs. */
  export function cry(p: IPhrase<Heave>): IPlay {
    const { phases, work } = pulses(p, "cover", "sob", "release");
    return play("cry", { phases }, "cover", "release", [
      ...work,
      AutoMovieMotionHumanReach.face<string>({
        side: "right", region: "cheekRight", contact: "cover", start: "cover", end: "release",
      }),
    ], ["right"]);
  }

  export type VocalKind = "scream" | "shout";

  /** The authored jaw and head pose, including any upper-body recruitment. */
  export interface IVocalize extends Phrase {
    kind: VocalKind;
    hold: number;
    angles: Angles & Required<Pick<Angles, "jaw" | "head">>;
  }

  function visit(p: Phrase & { hold: number }, first: string, last: string): Timing {
    return { phases: [
      { name: "approach", length: p.approach, event: false },
      { name: first, length: p.hold, still: true },
      { name: last, length: p.recover },
    ] };
  }

  /** Reach the voiced posture at the sound cue and release it at recovery. */
  export function vocalize(p: IVocalize): IPlay {
    return play(p.kind, visit(p, "voice", "recover"), "voice", "recover", [
      pose(p.angles, "start", "voice", "recover", "end"),
    ], []);
  }

  export type PainSite = "head" | "chest" | "back" | "neck";

  /** The guarding posture and the hand's orientation on the lower back. */
  export type IPainClutch = Phrase & {
    hand: AutoMovieHumanSide;
    hold: number;
    guard: Angles;
  } & ({ site: "back"; turn: number } | { site: Exclude<PainSite, "back"> });

  /** Hold the sore region with the palm, or the hand's back at the lumbar site. */
  export function painClutch(p: IPainClutch): IPlay {
    const side = p.hand;
    const left = side === "left";
    const contact = p.site === "back"
      ? AutoMovieMotionHumanGrip.handBack<string>({
          side, site: "lowerBack", turn: p.turn, contact: "grip", release: "release", back: "end",
        })
      : AutoMovieMotionHumanGrip.on<string>({
          side, time: "grip", release: "release", back: "end",
          target: {
            type: "site",
            site: p.site === "chest" ? "sternum" : p.site === "head"
              ? left ? "templeLeft" : "templeRight"
              : left ? "neckLeft" : "neckRight",
          },
        });
    return play("painClutch", visit(p, "grip", "release"), "grip", "release", [
      pose(p.guard, "start", "grip", "release", "end"), contact,
    ], [side]);
  }

  /** Each roll passes through successive authored directions around its peak. */
  export interface IRoll extends Phrase, Pick<IAutoMovieMotionHumanSelfAction.IParams, "manner"> {
    kind: "neckRoll" | "shoulderRoll";
    orbits: readonly [IOrbit, ...IOrbit[]];
    settle: number;
  }

  export interface IOrbit {
    enter: Omit<IPulse, "peak">;
    peak: Omit<IPulse, "peak">;
    leave: IPulse;
  }

  /** A roll, a repeated fist pump, or an overhead posture held at the stroke. */
  export type ISelfAction = IRoll
    | (IPhrase<Angles> & { kind: "fistPump"; hand: AutoMovieHumanSide; settle: number })
    | (Phrase & { kind: "stretch" | "victory"; hold: number; angles: Angles });

  /** Keep each orbit or pump on the authored clock, then recover to entry. */
  export function selfAction(p: ISelfAction): IPlay {
    if ("orbits" in p) {
      const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
        { name: "approach", length: p.approach, event: false },
      ];
      const work: Operation[] = [];
      let start = "strokeStart";
      for (const [i, orbit] of p.orbits.entries()) {
        const lead = "rollIn" + (i + 1);
        const peak = "rollPeak" + (i + 1);
        const trail = "rollOut" + (i + 1);
        const end = i + 1 === p.orbits.length ? "strokeEnd" : "orbit" + (i + 2);
        const finish = { type: "split", of: orbit.leave.duration, lead: orbit.leave.peak, exact: true } as const;
        phases.push(
          { name: start, length: orbit.enter.duration },
          { name: lead, length: orbit.peak.duration },
          { name: peak, length: { ...finish, take: "lead" } },
          { name: trail, length: { ...finish, take: "rest" } },
        );
        work.push(
          pose(orbit.enter.angles, start, lead, lead, peak),
          pose(orbit.peak.angles, lead, peak, peak, trail),
          pose(orbit.leave.angles, peak, trail, trail, end),
        );
        start = end;
      }
      phases.push({ name: "strokeEnd", length: p.settle }, { name: "recover", length: p.recover });
      return play(p.kind, { phases, ...(p.manner === undefined ? {} : { manner: p.manner }) },
        "strokeStart", "recover", work, []);
    }
    if (p.kind === "fistPump") {
      const { phases, work } = pulses({ ...p, recover: p.settle }, "strokeStart", "pump", "strokeEnd");
      phases.push({ name: "recover", length: p.recover });
      work.push(AutoMovieMotionHumanHand.shape<string>({
        side: p.hand, shape: "fist", start: "start", end: "end",
      }));
      return play(p.kind, { phases }, "strokeStart", "recover", work, [p.hand]);
    }
    const hands: AutoMovieHumanSide[] = ["left", "right"];
    return play(p.kind, { ...visit(p, "strokeStart", "strokeEnd"), names: { strokeEnd: "recover" } },
      "strokeStart", "recover", [
        pose(p.angles, "start", "strokeStart", "strokeEnd", "end"),
        ...hands.map((side) => AutoMovieMotionHumanHand.shape<string>({
          side, shape: p.kind === "victory" ? "fist" : "flat", start: "start", end: "end",
        })),
      ], hands);
  }
}
