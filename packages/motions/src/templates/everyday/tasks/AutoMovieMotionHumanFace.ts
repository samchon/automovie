import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/** Hand-to-face movements, grooming and held displays. */
export namespace AutoMovieMotionHumanFace {
  type Operation = IAutoMovieMotionHumanOperand;
  type Target = IAutoMovieMotionFrameTarget;

  /** Seconds to arrive, dwell after the task and return to entry. */
  export interface IVisit {
    approach: number;
    hold: IAutoMovieMotionHumanPhases.Length;
    recover: number;
  }

  /** A held working site replaces the mimed hand surface. */
  export type ITool = { prop: string; point: string } | { prop?: never; point?: never };
  type Hand = IVisit & { hand: AutoMovieHumanSide };
  type Tool = Hand & ITool;

  /** Round trips across the working place and the seconds they take together. */
  export interface IStrokes {
    /**
     * Number of round trips.
     *
     * @minimum 1
     * @multipleOf 1
     */
    strokes: number;

    /**
     * Seconds of all the round trips together.
     *
     * @exclusiveMinimum 0
     */
    strokeSeconds: number;
  }
  type Sweep = IStrokes & { to: Target };

  function play(
    name: string, p: IVisit, arrival: string, stroke: number,
    require: IAutoMovieMotionHumanBase.IEntryRequirement, work: readonly Operation[],
  ): IAutoMovieMotionHumanPlay {
    const cut = [{ window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 }] as const;
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "entered", props: { require } },
        parts: [{ type: "inputs", name: "task", over: ["base"] }],
        policy: {
          family: "handToFace", overlay: true, decisive: arrival,
          interrupts: { stand: cut, walk: cut, gesture: cut, putDown: cut },
        },
      },
      binding: {
        timing: {
          phases: [
            { name: "approach", length: p.approach, fixed: true, event: false },
            { name: "ready", length: stroke, fixed: true },
            { name: "strokeEnd", length: p.hold, still: true, fixed: true },
            { name: "relax", length: p.recover, fixed: true },
          ],
          names: {
            ready: arrival === "contact" ? ["contact", "strokeStart"] : [arrival, "contact", "strokeStart"],
            strokeEnd: "taskEnd", relax: "release",
          },
        },
        groups: { task: work },
      },
    };
  }

  function entry(hand: AutoMovieHumanSide, prop?: string): IAutoMovieMotionHumanBase.IEntryRequirement {
    return prop === undefined ? { free: [hand] } : { held: [{ side: hand, prop }] };
  }

  function bow(degrees: number): Operation {
    return AutoMovieMotionHumanPose.add<string>({
      angles: { head: [degrees, 0, 0] }, start: "start", end: "end",
      rise: { start: "start", end: "ready" }, fall: { start: "relax", end: "end" },
    });
  }

  function reach(
    side: AutoMovieHumanSide, effector: IAutoMovieMotionHumanEffector,
    target: Target, align: "frame" | "contact", sweep?: { to: Target; count: number },
  ): Operation {
    const goal = { effector, target, align };
    const stages: IAutoMovieMotionHumanReach.IStage<string>[] = [];
    if (sweep !== undefined) {
      stages.push(
        { type: "goal", start: "ready", goal },
        {
          type: "stroke", start: "strokeStart", end: "strokeEnd", count: sweep.count,
          stroke: { type: "between", from: goal, to: { ...goal, target: sweep.to } },
        },
      );
    }
    stages.push({ type: "goal", start: sweep === undefined ? "ready" : "strokeEnd", end: "relax", goal });
    return AutoMovieMotionHumanReach.arm<string>({ side, back: "end", stages });
  }

  function tool(p: Tool, surface: IAutoMovieMotionHumanHand.Surface): IAutoMovieMotionHumanEffector {
    return p.prop === undefined
      ? { type: "hand", side: p.hand, surface }
      : { type: "held", prop: p.prop, site: p.point };
  }

  function contact(subject: string, side: AutoMovieHumanSide, region: AutoMovieHumanoidRegion): Operation {
    return {
      type: "contact", props: {
        part: side === "left" ? "leftHand" : "rightHand", kind: "grip",
        support: { kind: "person", subject, type: "region", region }, start: "ready", end: "relax",
      },
    };
  }

  /** Bring a hand or held prop to a live region using the named face operation. */
  export type IHandToFace = Hand & {
    region: AutoMovieHumanoidRegion;
    contact: IAutoMovieMotionHumanReach.IFace<string>["contact"];
    arrival: string;
    strokeSeconds: number;
  } & ({ prop: string; site: string } | { prop?: never; site?: never });

  /** Bring a hand or held prop to a live region using the named face operation. */
  export function handToFace(p: IHandToFace): IAutoMovieMotionHumanPlay {
    return play("handToFace", p, p.arrival, p.strokeSeconds, entry(p.hand, p.prop), [
      AutoMovieMotionHumanReach.face<string>({
        side: p.hand, region: p.region, contact: p.contact, start: "ready", end: "relax",
        ...(p.prop === undefined ? {} : { prop: p.prop, site: p.site }),
      }),
    ]);
  }

  /** Raise the left wrist to the watch-reading frame. */
  export function checkWatch(p: IVisit & { target: Target }): IAutoMovieMotionHumanPlay {
    return play("checkWatch", p, "atWatch", 0, entry("left"), [
      reach("left", { type: "hand", side: "left", surface: "wrist" }, p.target, "frame"),
    ]);
  }

  /** Rub from the bridge of the nose with the index tip. */
  export function rubEyes(p: Hand & Sweep & { subject: string }): IAutoMovieMotionHumanPlay {
    return play("rubEyes", p, "atEyes", p.strokeSeconds, entry(p.hand), [
      reach(p.hand, { type: "hand", side: p.hand, surface: "indexTip" },
        { type: "site", site: "noseBridge" }, "contact", { to: p.to, count: p.strokes }),
      contact(p.subject, p.hand, "noseBridge"),
    ]);
  }

  /** A held screen or the hand frame for a mimed display. */
  export type IDisplay = Hand & { prop?: string; target: Target };

  function display(p: IDisplay): Operation {
    return reach(p.hand, p.prop === undefined
      ? { type: "hand", side: p.hand, surface: "grip" }
      : { type: "held", prop: p.prop, site: "screen" }, p.target, "frame");
  }

  /** Read the screen at the authored head flexion and viewing frame. */
  export function checkPhone(p: IDisplay & { head: number }): IAutoMovieMotionHumanPlay {
    return play("checkPhone", p, "atSheet", 0, entry(p.hand, p.prop), [bow(p.head), display(p)]);
  }

  /** Present the screen at the extended selfie frame. */
  export function selfie(p: IDisplay): IAutoMovieMotionHumanPlay {
    return play("selfie", p, "atCamera", 0, entry(p.hand, p.prop), [display(p)]);
  }

  /** The author may leave the operating side to the actual camera grip. */
  export interface IPhotograph extends IVisit {
    prop: string;
    hand?: AutoMovieHumanSide;
    target: Target;
  }

  /** Hold the screen at the nose bridge and aim the lens while supporting the camera. */
  export function photograph(p: IPhotograph): IAutoMovieMotionHumanPlay {
    const { hand, prop, target } = p;
    const by = { type: "holder", prop } as const;
    function camera(side: AutoMovieHumanSide): readonly [Operation, Operation, Operation] {
      const other = side === "left" ? "right" : "left";
      return [
        reach(side, { type: "held", prop, site: "screen" }, { type: "site", site: "noseBridge" }, "contact"),
        AutoMovieMotionHumanLook.aim<string>({
          effector: { type: "held", prop, site: "lens" }, target,
          axis: { x: 0, y: 1, z: 0 }, root: side === "left" ? "leftHand" : "rightHand",
          start: "start", end: "end",
          rise: { start: "start", end: "ready" }, fall: { start: "relax", end: "end" },
        }),
        AutoMovieMotionHumanGrip.on<string>({
          side: other, target: { type: "site", entity: prop, site: "support" },
          time: "ready", release: "relax", back: "end",
        }),
      ];
    }
    if (hand !== undefined)
      return play("photograph", p, "atCamera", 0, {
        held: [{ prop, side: hand }], free: [hand === "left" ? "right" : "left"],
      }, camera(hand));
    const left = camera("left");
    const right = camera("right");
    return play("photograph", p, "atCamera", 0, { held: [{ prop }] },
      left.map((part, index) => ({ type: "sided", by, left: part, right: right[index]! })));
  }

  /** Keep the lens target and the supporting handle available to the preceding pickup. */
  export function photographPlaying(p: IPhotograph) {
    return {
      ...photograph(p),
      presentation: {
        prop: p.prop, ...(p.hand === undefined ? {} : { side: p.hand }), handle: "grip", point: "screen",
        aim: { site: "lens", target: p.target }, other: "support",
      },
    };
  }

  /**
   * Hold the mouthpiece at the lips over the published puff interval, or an explicit hold in seconds.
   * A mime supplies its grip frame because there is no measured mouthpiece.
   *
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC6348467/
   * @see https://clinicaltrials.gov/study/NCT04844762?tab=results
   */
  export function smoke(p: Omit<Hand, "hold"> & {
    /**
     * Explicit puff hold in seconds. Omit for the cited 1.6 to 2.1 s puff interval.
     *
     * @minimum 0
     */
    hold?: number;
  } & (
    | { prop: string; point: string }
    | { prop?: never; target: Target }
  )): IAutoMovieMotionHumanPlay {
    const visit: Hand = {
      ...p,
      hold: p.hold ?? {
        type: "between", key: "smoke.puff", minimum: 1.6, maximum: 2.1,
        source: { type: "cited", citation: "Pennsylvania Adult Smoking Study, PMC6348467, mean puff duration and NCT04844762 results, roll-your-own arm, rounded mean puff duration." },
      },
    };
    return play("smoke", visit, "atMouth", 0, entry(p.hand, p.prop), [
      p.prop === undefined
        ? reach(p.hand, { type: "hand", side: p.hand, surface: "grip" }, p.target, "frame")
        : reach(p.hand, { type: "held", prop: p.prop, site: p.point }, { type: "site", site: "mouth" }, "contact"),
    ]);
  }

  /** Stop the lighter ahead of the lips without declaring contact. */
  export function lightCigarette(p: Tool & { target: Target }): IAutoMovieMotionHumanPlay {
    return play("lightCigarette", p, "atFlame", 0, entry(p.hand, p.prop), [
      reach(p.hand, tool(p, "palm"), p.target, "frame"),
    ]);
  }

  /** Sweep the working tip across the lips and back. */
  export function applyLipstick(p: Tool & Sweep & { subject: string }): IAutoMovieMotionHumanPlay {
    return play("applyLipstick", p, "atMouth", p.strokeSeconds, entry(p.hand, p.prop), [
      reach(p.hand, tool(p, "indexTip"), { type: "site", site: "mouth" }, "contact", { to: p.to, count: p.strokes }),
      ...(p.prop === undefined ? [contact(p.subject, p.hand, "mouth")] : []),
    ]);
  }

  /** Stroke both cheeks with flat palms. */
  export function applyCream(p: IVisit & IStrokes & {
    subject: string; left: Target; right: Target;
  }): IAutoMovieMotionHumanPlay {
    const hands = ["left", "right"] as const;
    return play("applyCream", p, "atFace", p.strokeSeconds, { free: hands }, hands.flatMap((side) => {
      const site = side === "left" ? "cheekLeft" : "cheekRight";
      return [
        AutoMovieMotionHumanHand.shape<string>({ side, shape: "flat", start: "start", end: "end" }),
        reach(side, { type: "hand", side, surface: "palm" }, { type: "site", site }, "contact",
          { to: p[side], count: p.strokes }),
        contact(p.subject, side, site),
      ];
    }));
  }

  /** Bow to the tissue or miming palm and recover after release. */
  export function blowNose(p: Tool & { subject: string; head: number }): IAutoMovieMotionHumanPlay {
    return play("blowNose", p, "atNose", 0, entry(p.hand, p.prop), [
      bow(p.head),
      reach(p.hand, tool(p, "palm"), { type: "site", site: "nose" }, "contact"),
      ...(p.prop === undefined ? [contact(p.subject, p.hand, "nose")] : []),
    ]);
  }

  /** Fan beside the face with a free palm or a held fan. */
  export function fanSelf(p: Tool & Sweep & { target: Target }): IAutoMovieMotionHumanPlay {
    return play("fanSelf", p, "atFace", p.strokeSeconds, entry(p.hand, p.prop), [
      reach(p.hand, tool(p, "palm"), p.target, "frame", { to: p.to, count: p.strokes }),
    ]);
  }
}
