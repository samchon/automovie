import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { faceShown } from "../../../internal/social-act/faceShown";
import { handGoal } from "../../../internal/social-act/handGoal";
import { contactPlay } from "../../../internal/play/contactPlay";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

type Operand = IAutoMovieMotionHumanOperand<string>;
type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;

/** Examinations, care and collapse, each showing only what is stated. */
export namespace AutoMovieMotionHumanMedical {
  export interface ITiming {
    /** Seconds to the first contact. */
    approach: number;
    /** Seconds from the last contact back to the entered posture. */
    withdraw: number;
  }

  /** Where each pulse or temperature check touches and with which surface. */
  export const VITAL_SITES = {
    radialPulse: { region: "wristLeft", surface: "middlePad" },
    carotidPulse: { region: "neckLeft", surface: "middlePad" },
    foreheadHand: { region: "forehead", surface: "handBack" },
    thermometer: { region: "forehead", surface: "indexPad" },
  } as const satisfies Record<
    string, { region: string; surface: IAutoMovieMotionHumanHand.Surface }
  >;

  /** Feel a pulse or a brow, or hold a thermometer to it. */
  export function checkVitals(props: ITiming & {
    mode: keyof typeof VITAL_SITES;
    patient: string;
    hand: AutoMovieHumanSide;
    holdSeconds: number;
    /** Watch the other wrist while counting. */
    checkWatch: boolean;
    /** The thermometer and its sensing site, for `thermometer`. */
    thermometer?: { prop: string; site: string };
  }): IAutoMovieMotionHumanPlay {
    const { mode, patient, hand, thermometer } = props;
    const site = VITAL_SITES[mode];
    const target: IAutoMovieMotionFrameTarget = {
      type: "site", entity: patient, site: site.region,
    };
    const parts: Operand[] = [];
    if (mode === "thermometer" && thermometer !== undefined)
      parts.push(
        { type: "custodyCarry", props: {
          prop: thermometer.prop, sides: [hand], start: "start", end: "end",
        } },
        { type: "reachArm", props: {
          side: hand, back: "end", stages: [{
            type: "goal", start: "contact", end: "relax",
            goal: {
              effector: { type: "held", prop: thermometer.prop, site: thermometer.site },
              target, align: "contact",
            },
          }],
        } },
      );
    else
      parts.push(handGoal({
        side: hand, surface: site.surface, align: "contact", touch: true, target,
        start: "contact", end: "relax",
      }));
    parts.push({ type: "lookAt", props: {
      target: props.checkWatch
        ? { type: "site", site: hand === "left" ? "wristRight" : "wristLeft" }
        : target,
      recruit: "head", start: "contact", end: "relax",
    } });
    return contactPlay("checkVitals", {
      approach: props.approach, hold: props.holdSeconds, withdraw: props.withdraw,
    }, parts, "contact", "relax");
  }

  /** The patient region under each listening position. */
  export const AUSCULTATION_SITES = {
    chestUpperLeft: "chestLeft",
    chestUpperRight: "chestRight",
    chestLowerLeft: "ribsLeft",
    backUpperLeft: "backLeft",
    backUpperRight: "backRight",
  } as const;

  /** Listen at each site in turn with the chest piece of a stethoscope. */
  export function auscultateStethoscope(props: ITiming & {
    stethoscope: string;
    /** The chest piece's face site. */
    chestPiece: string;
    patient: string;
    sites: readonly (keyof typeof AUSCULTATION_SITES)[];
    hand: AutoMovieHumanSide;
    dwellPerSiteSeconds: number;
    /** Lift the earpieces to the ears before and lower them after. */
    donAndDoff?: { left: string; right: string; seconds: number };
  }): IAutoMovieMotionHumanPlay {
    const { stethoscope, patient, hand, sites, donAndDoff } = props;
    const effector = { type: "held" as const, prop: stethoscope, site: props.chestPiece };
    const phases: Phase[] = [
      { name: "approach", length: props.approach, fixed: true, event: false },
    ];
    const parts: Operand[] = [{ type: "custodyCarry", props: {
      prop: stethoscope, sides: [hand], start: "start", end: "end",
    } }];
    if (donAndDoff !== undefined)
      phases.push({ name: "donned", length: donAndDoff.seconds, fixed: true });
    sites.forEach((_, i) => {
      phases.push({ name: `site${i}`, length: props.dwellPerSiteSeconds, fixed: true });
    });
    if (donAndDoff !== undefined)
      phases.push({ name: "doffing", length: donAndDoff.seconds, fixed: true });
    phases.push({ name: "relax", length: props.withdraw, fixed: true });
    const after = donAndDoff === undefined ? "relax" : "doffing";
    parts.push({ type: "reachArm", props: {
      side: hand, back: "end", stages: sites.map((site, i) => ({
        type: "goal" as const, start: `site${i}`,
        end: sites[i + 1] === undefined ? after : `site${i + 1}`,
        goal: {
          effector,
          target: { type: "site" as const, entity: patient, site: AUSCULTATION_SITES[site] },
          align: "contact" as const,
        },
      })),
    } });
    if (donAndDoff !== undefined) {
      const ear = (start: string, end: string): Operand[] => [
        handGoal({
          side: "left", surface: "indexPad", align: "contact", start, end,
          target: { type: "site", site: "earLeft" },
        }),
        handGoal({
          side: "right", surface: "indexPad", align: "contact", start, end,
          target: { type: "site", site: "earRight" },
        }),
      ];
      parts.push(...ear("donned", "site0"), ...ear("doffing", "relax"));
    }
    return contactPlay.sequence("auscultateStethoscope", { phases }, parts, "site0");
  }

  /** The limb region of each injection. */
  export const INJECTION_REGIONS = {
    deltoidLeft: "upperArmLeft",
    deltoidRight: "upperArmRight",
    forearmLeft: "forearmLeft",
    forearmRight: "forearmRight",
  } as const;

  /** Swab the site, bring the syringe to it and hold through the injection. */
  export function administerInjection(props: ITiming & {
    syringe: string;
    /** The needle end's site. */
    tip: string;
    patient: string;
    region: keyof typeof INJECTION_REGIONS;
    hand: AutoMovieHumanSide;
    injectSeconds: number;
    /** Wipe the site with the other hand first; no swab when absent. */
    swab?: { seconds: number; strokes: number; strokeMetres: number };
  }): IAutoMovieMotionHumanPlay {
    const { syringe, patient, hand, swab } = props;
    const target: IAutoMovieMotionFrameTarget = {
      type: "site", entity: patient, site: INJECTION_REGIONS[props.region],
    };
    const free: AutoMovieHumanSide = hand === "left" ? "right" : "left";
    const parts: Operand[] = [{ type: "custodyCarry", props: {
      prop: syringe, sides: [hand], start: "start", end: "end",
    } }];
    if (swab !== undefined) {
      const effector = { type: "hand" as const, side: free, surface: "indexPad" as const };
      const wipe: IAutoMovieRigidTransform = {
        position: { x: swab.strokeMetres, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
      parts.push(
        handGoal({
          side: free, surface: "indexPad", align: "contact", touch: true, target,
          start: "swab", end: "swabbed",
        }),
        { type: "of", props: {
          stroke: {
            type: "between", from: { effector, target }, to: { effector, target, offset: wipe },
          },
          effector, count: swab.strokes, cycleSeconds: swab.seconds / swab.strokes,
          start: "swab", end: "swabbed",
        } },
      );
    }
    parts.push({ type: "reachArm", props: {
      side: hand, back: "end", stages: [{
        type: "goal", start: "inject", end: "relax", touch: true,
        goal: {
          effector: { type: "held", prop: syringe, site: props.tip }, target, align: "contact",
        },
      }],
    } });
    return contactPlay.sequence("administerInjection", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      ...(swab === undefined ? [] : [
        { name: "swab", length: swab.seconds, fixed: true },
        { name: "swabbed", length: props.approach, fixed: true },
      ]),
      { name: "inject", length: props.injectSeconds, fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, parts, "inject");
  }

  /** Authored sway before a collapse, seconds. */
  export const PRE_SWAY_SECONDS = 0.5;

  /** A faint: the head swims, then the body goes down. */
  export function faintAndCollapse(props: {
    kind: "faintDrop" | "wallSlump";
    preSwaySeconds: number;
    /** Seconds to reach the seat and then to come to rest. */
    dropSeconds: number;
    restSeconds: number;
    holdSeconds: number;
    /** The surface the body comes to rest on; the floor when absent. */
    supportSurface?: IAutoMovieMotionFrameTarget;
  }): IAutoMovieMotionHumanPlay {
    const wall = props.kind === "wallSlump";
    const fall = AutoMovieMotionHumanBase.lieDown<string>({
      start: "drop",
      route: wall
        ? [{ posture: "sit", time: "seated", balance: "free" }]
        : [
            { posture: "sit", time: "seated", balance: "free" },
            { posture: "supine", time: "down" },
          ],
      ...(props.supportSurface === undefined ? {} : { on: props.supportSurface }),
    });
    return supported("faintAndCollapse", fall, [
      { name: "sway", length: props.preSwaySeconds, fixed: true },
      { name: "drop", length: props.dropSeconds, fixed: true },
      { name: "seated", length: props.restSeconds, fixed: true },
      ...(wall ? [] : [{ name: "down", length: props.holdSeconds, fixed: true }]),
    ], [
      { type: "add", props: {
        angles: { head: [0, 0, 10] }, start: "sway", end: "drop",
      } },
      faceShown("fainting", { eyeBlinkLeft: 1, eyeBlinkRight: 1, jawOpen: 0.15 }, {
        onset: "sway", hold: "drop", offset: "end", end: "end",
      }),
    ], "seated");
  }

  /** Slump in the chair as consciousness goes. */
  export function chairSlump(props: {
    preSwaySeconds: number;
    slumpSeconds: number;
    holdSeconds: number;
    /** Degrees the trunk and head fall forward. */
    slumpDegrees: number;
    headDegrees: number;
  }): IAutoMovieMotionHumanPlay {
    return contactPlay.sequence("chairSlump", { phases: [
      { name: "sway", length: props.preSwaySeconds, fixed: true },
      { name: "slump", length: props.slumpSeconds, fixed: true },
      { name: "out", length: props.holdSeconds, fixed: true },
    ] }, [
      { type: "trunkLean", props: {
        toward: { type: "heading", azimuth: 0 }, angle: props.slumpDegrees,
        start: "slump", end: "end", rise: { start: "slump", end: "out" }, fall: 0,
      } },
      { type: "add", props: {
        angles: { head: [props.headDegrees, 0, 8] }, start: "slump", end: "end",
      } },
      faceShown("slumped", { eyeBlinkLeft: 1, eyeBlinkRight: 1, jawOpen: 0.2 }, {
        onset: "sway", hold: "slump", offset: "end", end: "end",
      }),
    ], "out");
  }

  /** Come round and rise along the authored route from the floor. */
  export function regainConsciousness(props: {
    /** Seconds lying with the eyes opening before the rise. */
    wakeSeconds: number;
    riseSeconds: number;
    lead: AutoMovieHumanSide;
    route: Parameters<typeof AutoMovieMotionHumanBase.getUp<string>>[0]["route"];
  }): IAutoMovieMotionHumanPlay {
    return supported("regainConsciousness",
      AutoMovieMotionHumanBase.getUp<string>({
        start: "rise", lead: props.lead, route: props.route,
      }), [
        { name: "wake", length: props.wakeSeconds, fixed: true },
        { name: "rise", length: props.riseSeconds, fixed: true },
      ], [
        faceShown("comingRound", { eyeSquintLeft: 0.5, eyeSquintRight: 0.5, browInnerUp: 0.3 }, {
          onset: "wake", hold: "rise", offset: "end", end: "end",
        }),
      ], "rise");
  }

  function supported(
    name: string,
    base: Operand,
    phases: Phase[],
    parts: Operand[],
    decisive: string,
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: base.type, name: "support" },
        parts: [{ type: "inputs", name: "work", over: ["base"] }],
        policy: { decisive },
      },
      binding: { timing: { phases }, operands: { support: base }, groups: { work: parts } },
    };
  }
}
