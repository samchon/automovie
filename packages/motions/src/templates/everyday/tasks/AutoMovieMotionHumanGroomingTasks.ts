import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { faceShown } from "../../../internal/social-act/faceShown";
import { handGoal } from "../../../internal/social-act/handGoal";
import { contactPlay } from "../../../internal/play/contactPlay";
import { AutoMovieMotionHumanGrooming as Grooming } from "../../../primitives/human/authoring/grooming/AutoMovieMotionHumanGrooming";

type Operand = contactPlay.Operand;
type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const other = (side: AutoMovieHumanSide): AutoMovieHumanSide =>
  side === "left" ? "right" : "left";

/** Washing, shaving, hair and make-up at the basin, mirror and shower. */
export namespace AutoMovieMotionHumanGroomingTasks {
  export interface ITiming {
    /** Seconds to the first contact. */
    approach: number;
    /** Seconds from the last contact back to the entered posture. */
    withdraw: number;
  }

  /** Teeth stroke points about the mouth and the strokes of one quadrant. */
  export const BRUSHING = {
    quadrantSeconds: 2.5,
    strokes: 8,
    quadrants: {
      left: { from: { x: 0.03, y: 0.004, z: 0 }, to: { x: 0.018, y: -0.004, z: 0 } },
      front: { from: { x: 0.006, y: 0.004, z: 0 }, to: { x: -0.006, y: -0.004, z: 0 } },
      right: { from: { x: -0.018, y: 0.004, z: 0 }, to: { x: -0.03, y: -0.004, z: 0 } },
    },
  } as const;

  /** Brush the quadrants in order, optionally rinsing over the basin. */
  export function brushTeeth(props: ITiming & {
    toothbrush: string;
    /** The bristle site. */
    tip: string;
    hand: AutoMovieHumanSide;
    quadrants: readonly (keyof typeof BRUSHING.quadrants)[];
    strokesPerQuadrant: number;
    quadrantSeconds: number;
    /** Lean over the basin's `bowl` site and spit; no rinse when absent. */
    rinseAndSpit?: { washbasin: string; seconds: number; aboveMetres: number };
  }): IAutoMovieMotionHumanPlay {
    const { toothbrush, tip, hand, quadrants, rinseAndSpit } = props;
    const effector = { type: "held" as const, prop: toothbrush, site: tip };
    const mouth: IAutoMovieMotionFrameTarget = { type: "site", site: "mouth" };
    const phases: Phase[] = [
      { name: "approach", length: props.approach, fixed: true, event: false },
    ];
    const parts: Operand[] = [carried(toothbrush, [hand])];
    quadrants.forEach((quadrant, i) => {
      phases.push({ name: `quadrant${i}`, length: props.quadrantSeconds, fixed: true });
      const points = BRUSHING.quadrants[quadrant];
      parts.push({ type: "of", props: {
        stroke: {
          type: "between",
          from: { effector, target: mouth, offset: at(points.from) },
          to: { effector, target: mouth, offset: at(points.to) },
        },
        effector, count: props.strokesPerQuadrant,
        cycleSeconds: props.quadrantSeconds / props.strokesPerQuadrant,
        start: `quadrant${i}`, end: quadrants[i + 1] === undefined ? "brushed" : `quadrant${i + 1}`,
      } });
    });
    phases.push({ name: "brushed", length: props.withdraw, fixed: true });
    parts.push(
      { type: "reachArm", props: {
        side: hand, back: "end", stages: [{
          type: "goal", start: "quadrant0", end: "brushed",
          goal: { effector, target: mouth, align: "contact" },
        }],
      } },
      faceShown("brushingJaw", { jawOpen: 0.25 }, {
        onset: "start", hold: "quadrant0", offset: "brushed", end: "end",
      }),
    );
    if (rinseAndSpit !== undefined) {
      phases.push(
        { name: "rinse", length: rinseAndSpit.seconds, fixed: true },
        { name: "spat", length: rinseAndSpit.seconds, fixed: true },
      );
      parts.push({ type: "trunkHead", props: {
        goal: {
          effector: { type: "head", point: "mouth" },
          target: { type: "site", entity: rinseAndSpit.washbasin, site: "bowl" },
          align: "frame", offset: at({ x: 0, y: rinseAndSpit.aboveMetres, z: 0 }),
        },
        start: "rinse", time: "spat", holdEnd: "spat", end: "end", lean: true,
      } });
    }
    return contactPlay.sequence("brushTeeth", { phases }, parts, "quadrant0");
  }

  /** Lather the hands or the face under a tap. */
  export function washFaceAndHands(props: ITiming & {
    mode: "hands" | "face";
    washbasin: string;
    tap: string;
    /** The tap's lever and spout sites. */
    lever: string;
    spout: string;
    cycles: number;
    cycleSeconds: number;
    /** Turn the tap on and off with the right hand. */
    operateTap: boolean;
    /** Metres of each lathering stroke. */
    strokeMetres: number;
  }): IAutoMovieMotionHumanPlay {
    const { mode, cycles, cycleSeconds, operateTap } = props;
    const spout: IAutoMovieMotionFrameTarget = {
      type: "site", entity: props.tap, site: props.spout,
    };
    const lever: IAutoMovieMotionFrameTarget = {
      type: "site", entity: props.tap, site: props.lever,
    };
    const phases: Phase[] = [
      { name: "approach", length: props.approach, fixed: true, event: false },
      ...(operateTap ? [{ name: "opened", length: props.approach, fixed: true }] : []),
      { name: "wet", length: props.approach, fixed: true },
      { name: "lather", length: cycles * cycleSeconds, fixed: true },
      { name: "rinsed", length: props.approach, fixed: true },
      ...(operateTap ? [{ name: "closed", length: props.approach, fixed: true }] : []),
      { name: "relax", length: props.withdraw, fixed: true },
    ];
    const parts: Operand[] = [{ type: "trunkLean", props: {
      toward: { type: "target", target: { type: "site", entity: props.washbasin, site: "bowl" } },
      angle: mode === "face" ? 35 : 15, start: "start", end: "end",
    } }];
    const scrub = (side: AutoMovieHumanSide, target: IAutoMovieMotionFrameTarget): Operand => {
      const effector = { type: "hand" as const, side, surface: "palm" as const };
      return { type: "of", props: {
        stroke: {
          type: "between",
          from: { effector, target },
          to: { effector, target, offset: at({ x: 0, y: props.strokeMetres, z: 0 }) },
        },
        effector, count: cycles, cycleSeconds, start: "lather", end: "rinsed",
      } };
    };
    for (const side of SIDES) {
      const face: IAutoMovieMotionFrameTarget = {
        type: "site", site: side === "left" ? "cheekLeft" : "cheekRight",
      };
      parts.push(handGoal({
        side, surface: "palm", align: "frame", target: spout, start: "wet", end: "lather",
      }));
      parts.push(mode === "hands"
        ? handGoal({
            side, surface: "palm", align: "frame", target: spout, start: "lather", end: "rinsed",
          })
        : handGoal({
            side, surface: "palm", align: "contact", touch: true, target: face,
            start: "lather", end: "rinsed",
          }));
      if (mode === "face") parts.push(scrub(side, face));
    }
    if (mode === "hands") parts.push(scrub("right", spout));
    if (operateTap)
      parts.push(
        handGoal({
          side: "right", surface: "palm", align: "contact", touch: true, target: lever,
          start: "opened", end: "wet",
        }),
        handGoal({
          side: "right", surface: "palm", align: "contact", touch: true, target: lever,
          start: "closed", end: "relax",
        }),
      );
    return contactPlay.sequence("washFaceAndHands", { phases }, parts, "lather");
  }

  /** Where the towel wipes on each drying. */
  export const TOWEL_REGIONS = {
    hands: "palmLeft",
    face: "face",
    hair: "crown",
  } as const satisfies Record<string, AutoMovieHumanoidRegion>;

  /** Dry the hands, face or hair with a towel held in both hands. */
  export function towelDry(props: ITiming & {
    mode: keyof typeof TOWEL_REGIONS;
    towel: string;
    /** The towel's grip sites. */
    sites: Record<AutoMovieHumanSide, string>;
    cycles: number;
    cycleSeconds: number;
    strokeMetres: number;
  }): IAutoMovieMotionHumanPlay {
    const { mode, towel, cycles, cycleSeconds } = props;
    const region: IAutoMovieMotionFrameTarget = { type: "site", site: TOWEL_REGIONS[mode] };
    const effector = { type: "held" as const, prop: towel, site: props.sites.right };
    return contactPlay.sequence("towelDry", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "drying", length: cycles * cycleSeconds, fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, [
      carried(towel, SIDES),
      { type: "reachArm", props: {
        side: "right", back: "end", stages: [{
          type: "goal", start: "drying", end: "relax",
          goal: { effector, target: region, align: "contact" },
        }],
      } },
      { type: "of", props: {
        stroke: {
          type: "between",
          from: { effector, target: region },
          to: { effector, target: region, offset: at({ x: props.strokeMetres, y: 0, z: 0 }) },
        },
        effector, count: cycles, cycleSeconds, start: "drying", end: "relax",
      } },
    ], "drying");
  }

  /** The head regions each combing stroke runs between. */
  export const COMB_PATHS = {
    topBack: { from: "forehead", to: "headBack" },
    sideLeft: { from: "templeLeft", to: "earLeft" },
    sideRight: { from: "templeRight", to: "earRight" },
    longSweep: { from: "crown", to: "nape" },
  } as const satisfies Record<
    string, { from: AutoMovieHumanoidRegion; to: AutoMovieHumanoidRegion }
  >;

  /** Draw a comb or brush along the head, optionally steadying with the other hand. */
  export function combOrBrushHair(props: ITiming & {
    prop: string;
    /** The teeth or bristle site. */
    site: string;
    hand: AutoMovieHumanSide;
    path: keyof typeof COMB_PATHS;
    strokes: number;
    strokeSeconds: number;
    steadyWithOtherHand: boolean;
    /** The mirror's glass frame watched; none when absent. */
    mirror?: IAutoMovieMotionFrameTarget;
  }): IAutoMovieMotionHumanPlay {
    const { prop, hand, path, strokes, strokeSeconds } = props;
    const effector = { type: "held" as const, prop, site: props.site };
    const points = COMB_PATHS[path];
    const from: IAutoMovieMotionFrameTarget = { type: "site", site: points.from };
    const to: IAutoMovieMotionFrameTarget = { type: "site", site: points.to };
    const parts: Operand[] = [
      carried(prop, [hand]),
      { type: "reachArm", props: {
        side: hand, back: "end", stages: [{
          type: "goal", start: "combing", end: "relax",
          goal: { effector, target: from, align: "contact" },
        }],
      } },
      { type: "of", props: {
        stroke: {
          type: "between", from: { effector, target: from }, to: { effector, target: to },
        },
        effector, count: strokes, cycleSeconds: strokeSeconds, start: "combing", end: "relax",
      } },
    ];
    if (props.steadyWithOtherHand)
      parts.push(handGoal({
        side: other(hand), surface: "palm", align: "contact", touch: true,
        target: { type: "site", site: other(hand) === "left" ? "templeLeft" : "templeRight" },
        start: "combing", end: "relax",
      }));
    if (props.mirror !== undefined)
      parts.push({ type: "lookAt", props: {
        target: props.mirror, recruit: "head", start: "start", end: "end",
      } });
    return contactPlay.sequence("combOrBrushHair", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "combing", length: strokes * strokeSeconds, fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, parts, "combing");
  }

  /** The face region of each shaving zone. */
  export const SHAVE_ZONES = {
    cheekLeft: "cheekLeft",
    cheekRight: "cheekRight",
    chin: "chin",
    upperLip: "mouth",
  } as const satisfies Record<string, AutoMovieHumanoidRegion>;

  /** Shave the zones one after another, rinsing the razor in the bowl between them. */
  export function shaveFace(props: ITiming & {
    razor: string;
    /** The blade site. */
    blade: string;
    hand: AutoMovieHumanSide;
    zones: readonly (keyof typeof SHAVE_ZONES)[];
    mirror: IAutoMovieMotionFrameTarget;
    washbasin: string;
    rinseBetweenZones: boolean;
    strokes: number;
    strokeSeconds: number;
    /** Metres each stroke draws down. */
    strokeMetres: number;
    rinseSeconds: number;
  }): IAutoMovieMotionHumanPlay {
    const { razor, hand, zones, strokes, strokeSeconds } = props;
    const effector = { type: "held" as const, prop: razor, site: props.blade };
    const bowl: IAutoMovieMotionFrameTarget = {
      type: "site", entity: props.washbasin, site: "bowl",
    };
    const phases: Phase[] = [
      { name: "approach", length: props.approach, fixed: true, event: false },
    ];
    const stages: { start: string; end: string; target: IAutoMovieMotionFrameTarget }[] = [];
    const parts: Operand[] = [carried(razor, [hand]), { type: "lookAt", props: {
      target: props.mirror, recruit: "head", start: "start", end: "end",
    } }];
    zones.forEach((zone, i) => {
      const skin: IAutoMovieMotionFrameTarget = { type: "site", site: SHAVE_ZONES[zone] };
      const rinses = props.rinseBetweenZones && zones[i + 1] !== undefined;
      const end = rinses ? `rinse${i}` : zones[i + 1] === undefined ? "relax" : `zone${i + 1}`;
      phases.push({ name: `zone${i}`, length: strokes * strokeSeconds, fixed: true });
      stages.push({ start: `zone${i}`, end, target: skin });
      parts.push({ type: "of", props: {
        stroke: {
          type: "between",
          from: { effector, target: skin },
          to: { effector, target: skin, offset: at({ x: 0, y: -props.strokeMetres, z: 0 }) },
        },
        effector, count: strokes, cycleSeconds: strokeSeconds, start: `zone${i}`, end,
      } });
      if (rinses) {
        phases.push({ name: `rinse${i}`, length: props.rinseSeconds, fixed: true });
        stages.push({ start: `rinse${i}`, end: `zone${i + 1}`, target: bowl });
      }
    });
    phases.push({ name: "relax", length: props.withdraw, fixed: true });
    parts.push({ type: "reachArm", props: {
      side: hand, back: "end", stages: stages.map((stage) => ({
        type: "goal" as const, start: stage.start, end: stage.end,
        goal: { effector, target: stage.target, align: "contact" as const },
      })),
    } });
    return contactPlay.sequence("shaveFace", { phases }, parts, "zone0");
  }

  /** Bring a powder brush or mascara wand to one side of the face before a compact. */
  export function applyMakeup(props: ITiming & {
    kind: "brushPowder" | "mascara";
    applicator: string;
    /** The applicator's tip site. */
    tip: string;
    hand: AutoMovieHumanSide;
    compact: string;
    /** The mirror site of the open compact. */
    mirror: string;
    /** Where the other hand holds the compact up. */
    view: IAutoMovieMotionFrameTarget;
    targetSide: AutoMovieHumanSide;
    strokes: number;
    strokeSeconds: number;
    strokeMetres: number;
  }): IAutoMovieMotionHumanPlay {
    const { applicator, hand, compact, strokes, strokeSeconds } = props;
    const effector = { type: "held" as const, prop: applicator, site: props.tip };
    const region: AutoMovieHumanoidRegion = props.kind === "mascara"
      ? (props.targetSide === "left" ? "templeLeft" : "templeRight")
      : (props.targetSide === "left" ? "cheekLeft" : "cheekRight");
    const skin: IAutoMovieMotionFrameTarget = { type: "site", site: region };
    return contactPlay.sequence("applyMakeup", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "applying", length: strokes * strokeSeconds, fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, [
      carried(applicator, [hand]),
      ...showingCompact(compact, props.mirror, other(hand), props.view),
      { type: "reachArm", props: {
        side: hand, back: "end", stages: [{
          type: "goal", start: "applying", end: "relax",
          goal: { effector, target: skin, align: "contact" },
        }],
      } },
      { type: "of", props: {
        stroke: {
          type: "between",
          from: { effector, target: skin },
          to: { effector, target: skin, offset: at({ x: 0, y: props.strokeMetres, z: 0 }) },
        },
        effector, count: strokes, cycleSeconds: strokeSeconds, start: "applying", end: "relax",
      } },
    ], "applying");
  }

  /** Hold an open compact up and look into it. */
  export function checkCompactMirror(props: ITiming & {
    compact: string;
    mirror: string;
    hand: AutoMovieHumanSide;
    view: IAutoMovieMotionFrameTarget;
    holdSeconds: number;
  }): IAutoMovieMotionHumanPlay {
    return contactPlay.sequence("checkCompactMirror", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "applying", length: props.holdSeconds, fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, showingCompact(props.compact, props.mirror, props.hand, props.view), "applying");
  }

  /** Where each body wash pass touches. */
  export const WASH_REGIONS = ["shoulderLeft", "upperArmLeft", "sternum", "abdomen"] as const;

  /** One stage of a wash under the shower. */
  export function showerWash(props: ITiming & {
    shower: string;
    /** The shower's control site. */
    control: string;
    stage: "operateControl" | "shampooHair" | "washBody" | "rinseFace";
    /** The held sponge and its working site, for `washBody`. */
    sponge?: { prop: string; site: string };
    duration: number;
    cycles: number;
  }): IAutoMovieMotionHumanPlay {
    const { stage, duration, cycles, sponge } = props;
    const parts: Operand[] = [];
    if (stage === "operateControl")
      parts.push(handGoal({
        side: "right", surface: "grip", align: "contact", touch: true,
        target: { type: "site", entity: props.shower, site: props.control },
        start: "working", end: "relax",
      }));
    if (stage === "shampooHair")
      for (const side of SIDES) {
        const effector = { type: "hand" as const, side, surface: "palm" as const };
        const crown: IAutoMovieMotionFrameTarget = { type: "site", site: "crown" };
        const temple: IAutoMovieMotionFrameTarget = {
          type: "site", site: side === "left" ? "templeLeft" : "templeRight",
        };
        parts.push(
          handGoal({
            side, surface: "palm", align: "contact", touch: true, target: crown,
            start: "working", end: "relax",
          }),
          { type: "of", props: {
            stroke: {
              type: "between",
              from: { effector, target: crown }, to: { effector, target: temple },
            },
            effector, count: cycles, cycleSeconds: duration / cycles,
            start: "working", end: "relax",
          } },
        );
      }
    if (stage === "washBody" && sponge !== undefined) {
      const effector = { type: "held" as const, prop: sponge.prop, site: sponge.site };
      parts.push(carried(sponge.prop, ["right"]), { type: "reachArm", props: {
        side: "right", back: "end", stages: WASH_REGIONS.map((site, i) => ({
          type: "goal" as const, start: `wash${i}`,
          end: i === WASH_REGIONS.length - 1 ? "relax" : `wash${i + 1}`,
          goal: {
            effector, target: { type: "site" as const, site }, align: "contact" as const,
          },
        })),
      } });
    }
    if (stage === "rinseFace") {
      for (const side of SIDES)
        parts.push(Grooming.head<string>({
          side, region: "face", contact: "wipe", start: "working", end: "relax",
        }));
      parts.push({ type: "add", props: {
        angles: { head: [-15, 0, 0] }, start: "working", end: "relax",
      } });
    }
    const washing = stage === "washBody";
    return contactPlay.sequence("showerWash", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      ...(washing
        ? WASH_REGIONS.map((_, i): Phase => ({
            name: `wash${i}`, length: duration / WASH_REGIONS.length, fixed: true,
          }))
        : [{ name: "working", length: duration, fixed: true }]),
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, parts, washing ? "wash0" : "working");
  }

  function showingCompact(
    compact: string, mirror: string, side: AutoMovieHumanSide,
    view: IAutoMovieMotionFrameTarget,
  ): Operand[] {
    return [
      carried(compact, [side]),
      { type: "reachArm", props: {
        side, back: "end", stages: [{
          type: "goal", start: "applying", end: "relax",
          goal: {
            effector: { type: "held", prop: compact, site: mirror },
            target: view, align: "frame",
          },
        }],
      } },
      { type: "lookAt", props: {
        target: { type: "site", entity: compact, site: mirror },
        recruit: "head", start: "start", end: "end",
      } },
    ];
  }

  function carried(prop: string, sides: readonly AutoMovieHumanSide[]): Operand {
    return { type: "custodyCarry", props: { prop, sides, start: "start", end: "end" } };
  }

  function at(position: IAutoMovieVector3): IAutoMovieRigidTransform {
    return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  }
}
