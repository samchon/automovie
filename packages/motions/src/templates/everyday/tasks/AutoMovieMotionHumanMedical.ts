import type {
  AutoMovieHumanSide,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { contactPlay } from "../../../internal/play/contactPlay";
import { strokeStages } from "../../../internal/play/strokeStages";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { visits } from "../../../internal/play/visits";
import { faceShown } from "../../../internal/social-act/faceShown";
import { handGoal } from "../../../internal/social-act/handGoal";
import { place } from "../../../internal/social-act/place";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanMechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import type { AutoMovieMotionHumanFloor } from "../../locomotion/floor/AutoMovieMotionHumanFloor";

type Operand = contactPlay.Operand;

const { other } = AutoMovieMotionHumanSide;

/** Examinations, care and collapse, each showing only what is stated. */
export namespace AutoMovieMotionHumanMedical {
  export interface ITiming {
    /** Seconds to the first contact. */
    approach: number;
    /** Seconds from the last contact back to the entered posture. */
    withdraw: number;
  }

  /** Where each check by hand touches and with which surface; `paired` places have a left and a right one. */
  export const VITAL_SITES = {
    radialPulse: { region: "wrist", paired: true, surface: "middlePad" },
    carotidPulse: { region: "neck", paired: true, surface: "middlePad" },
    foreheadHand: { region: "forehead", paired: false, surface: "handBack" },
  } as const satisfies Record<
    string, { region: string; paired: boolean; surface: IAutoMovieMotionHumanHand.Surface }
  >;

  /** What the check is made with. */
  export type VitalCheck =
    /** The bare hand, on the patient's own side `on` where the place has two; the left one when absent. */
    | { mode: keyof typeof VITAL_SITES; on?: AutoMovieHumanSide }
    /** A held thermometer, its sensing site laid on the patient's region. */
    | { mode: "thermometer"; thermometer: { prop: string; site: string }; region: string };

  /** Feel a pulse or a brow, or hold a thermometer to the skin. */
  export function checkVitals(props: ITiming & VitalCheck & {
    patient: string;
    hand: AutoMovieHumanSide;
    holdSeconds: number;
    /** Watch the other wrist while counting. */
    checkWatch: boolean;
  }): IAutoMovieMotionHumanPlay {
    const { patient, hand } = props;
    const window = { start: "contact", end: "relax" };
    const parts: Operand[] = [];
    let target: IAutoMovieMotionFrameTarget;
    if (props.mode === "thermometer") {
      const { prop, site } = props.thermometer;
      target = place(props.region, patient);
      parts.push(
        carried(prop, hand),
        arm(hand, [
          {
            type: "goal",
            ...window,
            goal: {
              effector: { type: "held", prop, site },
              target,
              align: "contact",
            },
          },
        ]),
      );
    } else {
      const { region, paired, surface } = VITAL_SITES[props.mode];
      target =
        place(paired ? sided(region, props.on ?? "left") : region, patient);
      parts.push(
        handGoal({
          side: hand,
          surface,
          align: "contact",
          touch: true,
          target,
          ...window,
        }),
      );
    }
    parts.push(
      AutoMovieMotionHumanLook.at({
        target: props.checkWatch ? place(sided("wrist", other(hand))) : target,
        recruit: "head",
        ...window,
      }),
    );
    return contactPlay(
      "checkVitals",
      {
        approach: props.approach,
        hold: props.holdSeconds,
        withdraw: props.withdraw,
      },
      parts,
      "contact",
      "relax",
    );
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
    sites: readonly [keyof typeof AUSCULTATION_SITES, ...(keyof typeof AUSCULTATION_SITES)[]];
    hand: AutoMovieHumanSide;
    dwellPerSiteSeconds: number;
    /** Seconds from one place to the next. */
    travelSeconds: number;
    /** Bring both hands to the ears before the first site and after the last; stays off them when absent. */
    donAndDoff?: { donSeconds: number; doffSeconds: number };
  }): IAutoMovieMotionHumanPlay {
    const { stethoscope, patient, hand, sites, donAndDoff } = props;
    const { phases, spans } = visits([
      ...(donAndDoff === undefined ? [] : [{ name: "donned", seconds: donAndDoff.donSeconds }]),
      ...sites.map((_, i) => ({ name: `site${i}`, seconds: props.dwellPerSiteSeconds })),
      ...(donAndDoff === undefined ? [] : [{ name: "doffing", seconds: donAndDoff.doffSeconds }]),
    ], props.travelSeconds, "relax");
    const ears = spans.filter(
      ({ start }) => start === "donned" || start === "doffing",
    );
    const heard = spans.filter((span) => !ears.includes(span));
    const [donned, ...doffing] = ears;
    function atEar(
      side: AutoMovieHumanSide,
      span: visits.ISpan,
    ): strokeStages.Stage {
      return {
        type: "goal",
        ...span,
        goal: {
          effector: { type: "hand", side, surface: "indexPad" },
          target: place(sided("ear", side)),
          align: "contact",
        },
      };
    }
    return contactPlay.sequence("auscultateStethoscope", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      ...phases,
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, [
      carried(stethoscope, hand),
      arm(hand, [
        ...(donned === undefined ? [] : [atEar(hand, donned)]),
        ...heard.map((span, i): strokeStages.Stage => ({ type: "goal", ...span, goal: {
          effector: { type: "held", prop: stethoscope, site: props.chestPiece },
          target: place(AUSCULTATION_SITES[sites[i]!], patient), align: "contact",
        } })),
        ...doffing.map((span) => atEar(hand, span)),
      ]),
      ...(donned === undefined ? [] : [
        arm(other(hand), ears.map((span) => atEar(other(hand), span))),
      ]),
    ], "site0");
  }

  /** The limb region of each injection. */
  export const INJECTION_REGIONS = {
    deltoidLeft: "upperArmLeft",
    deltoidRight: "upperArmRight",
    forearmLeft: "forearmLeft",
    forearmRight: "forearmRight",
  } as const;

  /**
   * Swab the site, bring the needle to it, push the plunger home and draw the needle off.
   *
   * @param props The syringe, the place, the push and the times.
   * @returns The play. The tip is on the skin from `inject` to `relax`, and does not go in.
   *
   * @todo Waits for a held tool that passes into a body behind its place of contact. Then the
   *   needle goes under the skin by its own length and out again.
   */
  export function administerInjection(props: ITiming & {
    syringe: string;
    /** The needle end's site. */
    tip: string;
    patient: string;
    region: keyof typeof INJECTION_REGIONS;
    hand: AutoMovieHumanSide;
    /** Seconds the needle stays, in which the plunger goes its whole way. */
    injectSeconds: number;
    /** What the thumb pushes; the plunger stays when absent. */
    plunger?: {
      /** Its joint, such as `plunger`. */
      articulation: string;
      /** The place of the thumb on it, such as `plungerPad`. */
      pad: string;
      /** Metres the joint travels, negative where the joint counts the plunger drawn out. */
      travel: number;
    };
    /** Wipe the site with the other hand first; no swab when absent. */
    swab?: {
      /** Wipes there and back, and the seconds all of them take. */
      strokes: number;
      seconds: number;
      /** Metres of each wipe across the limb. */
      strokeMetres: number;
      /** Seconds the swabbing hand takes to clear the site, as the needle comes. */
      clearSeconds: number;
    };
  }): IAutoMovieMotionHumanPlay {
    const { syringe, hand, swab, plunger } = props;
    const target = place(INJECTION_REGIONS[props.region], props.patient);
    const parts: Operand[] = [
      carried(syringe, hand),
      arm(
        hand,
        [
          {
            type: "goal",
            start: "inject",
            end: "relax",
            touch: true,
            goal: {
              effector: { type: "held", prop: syringe, site: props.tip },
              target,
              align: "contact",
            },
          },
        ],
        swab === undefined ? {} : { start: "swabbed" },
      ),
    ];
    if (plunger !== undefined) {
      const pad: IAutoMovieMotionFrameTarget = {
        type: "site",
        entity: syringe,
        site: plunger.pad,
      };
      parts.push(
        AutoMovieMotionHumanMechanism.drive<string>({
          prop: syringe,
          articulation: plunger.articulation,
          keys: [
            { time: "inject", travel: 0, stop: true },
            { time: "relax", travel: plunger.travel, stop: true },
          ],
        }),
        AutoMovieMotionHumanHand.sequence<string>({
          side: hand,
          prop: syringe,
          back: "end",
          keys: ["inject", "relax"].map((time) => ({
            time,
            digits: [
              {
                type: "contact" as const,
                digit: "thumbPad" as const,
                target: pad,
              },
            ],
            stop: true as const,
          })),
        }),
      );
    }
    if (swab !== undefined) {
      const from: IAutoMovieMotionHumanEffectorGoal = {
        effector: { type: "hand", side: other(hand), surface: "indexPad" },
        target,
        align: "contact",
      };
      parts.push(
        arm(
          other(hand),
          strokeStages({
            start: "swab",
            end: "swabbed",
            count: swab.strokes,
            touch: true,
            from,
            to: {
              ...from,
              offset: {
                position: { x: swab.strokeMetres, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          }),
          { back: "inject" },
        ),
      );
    }
    return contactPlay.sequence("administerInjection", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      ...(swab === undefined ? [] : [
        { name: "swab", length: swab.seconds, fixed: true },
        { name: "swabbed", length: swab.clearSeconds, fixed: true },
      ]),
      { name: "inject", length: props.injectSeconds, fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, parts, "inject");
  }

  /** Authored sway before a collapse, seconds. */
  export const PRE_SWAY_SECONDS = 0.5;

  /** The face of someone losing or gaining consciousness, and how the head hangs. */
  export interface ILook {
    face: IAutoMovieExpressionRecipe["channels"];
    /** Degrees the head drops to one side. */
    rollDegrees: number;
  }

  /** Authored looks of a collapse and of coming round. */
  export const LOOKS = {
    faint: {
      face: { eyeBlinkLeft: 1, eyeBlinkRight: 1, jawOpen: 0.15 },
      rollDegrees: 10,
    },
    slump: {
      face: { eyeBlinkLeft: 1, eyeBlinkRight: 1, jawOpen: 0.2 },
      rollDegrees: 8,
    },
    comingRound: {
      face: { eyeSquintLeft: 0.5, eyeSquintRight: 0.5, browInnerUp: 0.3 },
      rollDegrees: 0,
    },
  } as const satisfies Record<string, ILook>;

  /** How far a faint goes down. */
  export type Faint =
    /** To the seat and on to the back, and lie there. */
    | { kind: "faintDrop"; holdSeconds: number }
    /**
     * To the seat, as before a wall.
     *
     * @todo Waits for a contact that slides along its surface while it bears. Then the back
     *   rests on the wall from `drop` and slides down it.
     */
    | { kind: "wallSlump" };

  /** A faint: the head swims, then the body goes down. */
  export function faintAndCollapse(props: Faint & {
    preSwaySeconds: number;
    /** Seconds down to the seat. */
    dropSeconds: number;
    /** Seconds on the seat, or from it on to the back. */
    restSeconds: number;
    look: ILook;
    /** The surface the body comes to rest on; the floor when absent. */
    supportSurface?: IAutoMovieMotionFrameTarget;
  }): IAutoMovieMotionHumanPlay {
    const { look } = props;
    const lies = props.kind === "faintDrop";
    return supportedPlay({
      name: "faintAndCollapse",
      decisive: "seated",
      base: AutoMovieMotionHumanBase.lieDown<string>({
        start: "drop",
        route: [
          { posture: "sit", time: "seated", balance: "free" },
          ...(lies ? [{ posture: "supine" as const, time: "down" }] : []),
        ],
        ...(props.supportSurface === undefined ? {} : { on: props.supportSurface }),
      }),
      phases: [
        { name: "sway", length: props.preSwaySeconds, fixed: true },
        { name: "drop", length: props.dropSeconds, fixed: true },
        { name: "seated", length: props.restSeconds, fixed: true },
        ...(lies ? [{ name: "down", length: props.holdSeconds, fixed: true }] : []),
      ],
      work: [
        AutoMovieMotionHumanPose.add({
          angles: { head: [0, 0, look.rollDegrees] },
          start: "sway",
          end: "drop",
        }),
        faceShown("fainting", look.face, {
          onset: "sway",
          hold: "drop",
          offset: "end",
          end: "end",
        }),
      ],
    });
  }

  /** Slump in the chair as consciousness goes. */
  export function chairSlump(props: {
    preSwaySeconds: number;
    slumpSeconds: number;
    holdSeconds: number;
    /** Degrees the trunk and head fall forward. */
    slumpDegrees: number;
    headDegrees: number;
    look: ILook;
  }): IAutoMovieMotionHumanPlay {
    const { look } = props;
    return contactPlay.sequence(
      "chairSlump",
      {
        phases: [
          { name: "sway", length: props.preSwaySeconds, fixed: true },
          { name: "slump", length: props.slumpSeconds, fixed: true },
          { name: "out", length: props.holdSeconds, fixed: true },
        ],
      },
      [
        AutoMovieMotionHumanTrunk.lean({
          toward: { type: "heading", azimuth: 0 },
          angle: props.slumpDegrees,
          start: "slump",
          end: "end",
          rise: { start: "slump", end: "out" },
          fall: 0,
        }),
        AutoMovieMotionHumanPose.add({
          angles: { head: [props.headDegrees, 0, look.rollDegrees] },
          start: "slump",
          end: "end",
        }),
        faceShown("slumped", look.face, {
          onset: "sway",
          hold: "slump",
          offset: "end",
          end: "end",
        }),
      ],
      "out",
    );
  }

  /**
   * Come round and rise along the authored route from the floor.
   *
   * The rise sets out at `rise` and passes every posture but the last at the name of its
   * stage, so that no stage is named twice.
   */
  export function regainConsciousness(props: {
    /** Seconds lying with the eyes opening before the rise. */
    wakeSeconds: number;
    lead: AutoMovieHumanSide;
    /** The postures passed, each with the seconds to it, up to standing. */
    route: Parameters<typeof AutoMovieMotionHumanFloor.getUp>[0]["route"];
    /** The face while the eyes open. */
    face: ILook["face"];
  }): IAutoMovieMotionHumanPlay {
    const { wakeSeconds, lead, route } = props;
    return supportedPlay({
      name: "regainConsciousness",
      decisive: "rise",
      base: AutoMovieMotionHumanBase.getUp<string>({
        start: "rise",
        lead,
        route: route.map(({ stage, posture }) => ({
          stage,
          posture,
          time: stage === "stood" ? "end" : stage,
        })),
      }),
      phases: [
        { name: "wake", length: wakeSeconds, fixed: true },
        ...route.map(({ seconds }, i) => ({ name: i === 0 ? "rise" : route[i - 1]!.stage, length: seconds, fixed: true as const })),
      ],
      work: [
        faceShown("comingRound", props.face, {
          onset: "wake",
          hold: "rise",
          offset: "end",
          end: "end",
        }),
      ],
    });
  }

  function arm(
    side: AutoMovieHumanSide,
    stages: readonly strokeStages.Stage[],
    /** When the arm leaves and is back; the act's own ends when absent. */
    window: { start?: string; back?: string } = {},
  ): Operand {
    return AutoMovieMotionHumanReach.arm({
      side,
      back: "end",
      ...window,
      stages,
    });
  }

  function carried(prop: string, side: AutoMovieHumanSide): Operand {
    return AutoMovieMotionHumanCustody.prepareCarry({
      prop,
      sides: [side],
      start: "start",
      end: "end",
    });
  }
}
