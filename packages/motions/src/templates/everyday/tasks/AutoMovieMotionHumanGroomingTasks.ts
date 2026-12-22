import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPlay,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { faceShown } from "../../../internal/social-act/faceShown";
import { handGoal } from "../../../internal/social-act/handGoal";
import { place } from "../../../internal/social-act/place";
import { sided } from "../../../internal/social-act/sided";
import { contactPlay } from "../../../internal/play/contactPlay";
import { materialGrip } from "../../../internal/play/materialGrip";
import { strokeStages } from "../../../internal/play/strokeStages";
import { visits } from "../../../internal/play/visits";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanGrooming as Grooming } from "../../../primitives/human/authoring/grooming/AutoMovieMotionHumanGrooming";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import type { AutoMovieMotionHumanTextile as Textile } from "./AutoMovieMotionHumanTextile";

type Operand = contactPlay.Operand;

const { other } = AutoMovieMotionHumanSide;
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Washing, shaving, hair and make-up at the basin, mirror and shower.
 *
 * Strokes over the skin are stated in the region's own frame: `+Y` out of the
 * skin, and on the head `+Z` up it, so `+X` at the front of the face points to
 * the performer's right.
 */
export namespace AutoMovieMotionHumanGroomingTasks {
  export interface ITiming {
    /** Seconds to the first contact. */
    approach: number;
    /** Seconds from the last contact back to the entered posture. */
    withdraw: number;
  }

  /** Repeated strokes, there and back. */
  export interface IStrokes {
    count: number;
    /** Seconds all of them take together. */
    seconds: number;
  }

  /** The ends of a tooth stroke in the mouth's frame, metres. */
  export interface IQuadrant {
    from: IAutoMovieVector3;
    to: IAutoMovieVector3;
  }

  /** Teeth stroke ends, and the strokes and the open jaw that go with them. */
  export const BRUSHING = {
    strokes: { count: 8, seconds: 2.5 },
    jawOpen: 0.25,
    quadrants: {
      left: { from: { x: -0.03, y: 0, z: 0.004 }, to: { x: -0.018, y: 0, z: -0.004 } },
      front: { from: { x: -0.006, y: 0, z: 0.004 }, to: { x: 0.006, y: 0, z: -0.004 } },
      right: { from: { x: 0.018, y: 0, z: 0.004 }, to: { x: 0.03, y: 0, z: -0.004 } },
    },
  } as const satisfies {
    strokes: IStrokes; jawOpen: number; quadrants: Record<string, IQuadrant>;
  };

  /** Brush the quadrants in order, optionally rinsing over the basin. */
  export function brushTeeth(props: ITiming & {
    toothbrush: string;
    /** The bristle site. */
    tip: string;
    hand: AutoMovieHumanSide;
    quadrants: readonly [IQuadrant, ...IQuadrant[]];
    /** The strokes on each quadrant. */
    strokes: IStrokes;
    /** Seconds from one quadrant to the next. */
    travelSeconds: number;
    /** How far the jaw opens, as a face weight. */
    jawOpen: number;
    /** Lean over the basin's `bowl` site and spit; no rinse when absent. */
    rinseAndSpit?: {
      washbasin: string;
      /** Seconds down over the bowl and up again. */
      leanSeconds: number;
      riseSeconds: number;
      /** How far the mouth stays above the bowl. */
      aboveMetres: number;
    };
  }): IAutoMovieMotionHumanPlay {
    const { toothbrush, tip, hand, quadrants, strokes, rinseAndSpit } = props;
    const effector = { type: "held" as const, prop: toothbrush, site: tip };
    const { phases, spans } = visits(
      quadrants.map((_, i) => ({ name: `quadrant${i}`, seconds: strokes.seconds })),
      props.travelSeconds, "brushed",
    );
    const parts: Operand[] = [
      carried(toothbrush, hand),
      arm(hand, spans.flatMap((span, i) => strokeStages({
        ...span, count: strokes.count,
        from: on(effector, place("mouth"), quadrants[i]!.from),
        to: on(effector, place("mouth"), quadrants[i]!.to),
      }))),
      faceShown("brushingJaw", { jawOpen: props.jawOpen }, {
        onset: "start", hold: "quadrant0", offset: "brushed", end: "end",
      }),
    ];
    if (rinseAndSpit !== undefined)
      parts.push(AutoMovieMotionHumanTrunk.head({
        goal: {
          effector: { type: "head", point: "mouth" },
          target: place("bowl", rinseAndSpit.washbasin),
          align: "frame", offset: at({ x: 0, y: rinseAndSpit.aboveMetres, z: 0 }),
        },
        start: "rinse", time: "spat", holdEnd: "spat", end: "end", lean: true,
      }));
    return contactPlay.sequence("brushTeeth", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      ...phases,
      { name: "brushed", length: props.withdraw, fixed: true },
      ...(rinseAndSpit === undefined ? [] : [
        { name: "rinse", length: rinseAndSpit.leanSeconds, fixed: true },
        { name: "spat", length: rinseAndSpit.riseSeconds, fixed: true },
      ]),
    ] }, parts, "quadrant0");
  }

  /** Degrees the trunk leans over the bowl. */
  export const WASH_LEANS = { hands: 15, face: 35 } as const;

  /** What the wet hands rub. */
  export type Washing =
    /** One palm rubs along the other under the tap. */
    | { mode: "hands" }
    /** Both palms rub the cheeks, and bring water back to them after the rinse. */
    | { mode: "face"; splashSeconds: number };

  /** Wet the hands, lather the hands or the face, and rinse. */
  export function washFaceAndHands(props: ITiming & Washing & {
    washbasin: string;
    /** Where each palm is held in the water; `+Y` out of the palm, `+Z` along the fingers. */
    palms: Textile.Hands<IAutoMovieMotionFrameTarget>;
    /** The hand that rubs the other one and works the tap. */
    hand: AutoMovieHumanSide;
    /** Degrees the trunk leans over the bowl. */
    leanDegrees: number;
    strokes: IStrokes;
    /** Metres of each lathering stroke. */
    strokeMetres: number;
    /** Seconds in the water before the lather and after it. */
    wetSeconds: number;
    rinseSeconds: number;
    /** Seconds from one place to the next. */
    travelSeconds: number;
    /** The tap worked before and after; the water runs already when absent. */
    lever?: { at: IAutoMovieMotionFrameTarget; openSeconds: number; closeSeconds: number };
  }): IAutoMovieMotionHumanPlay {
    const { hand, lever, palms, strokes } = props;
    const along: IAutoMovieVector3 = { x: 0, y: 0, z: props.strokeMetres };
    const { phases, spans } = visits([
      ...(lever === undefined ? [] : [{ name: "opened", seconds: lever.openSeconds }]),
      { name: "wet", seconds: props.wetSeconds },
      { name: "lather", seconds: strokes.seconds },
      { name: "rinsed", seconds: props.rinseSeconds },
      ...(props.mode === "hands" ? [] : [{ name: "splashed", seconds: props.splashSeconds }]),
      ...(lever === undefined ? [] : [{ name: "closed", seconds: lever.closeSeconds }]),
    ], props.travelSeconds, "relax");
    function washing(side: AutoMovieHumanSide): Operand {
      const effector = { type: "hand" as const, side, surface: "palm" as const };
      const water: IAutoMovieMotionHumanEffectorGoal = { effector, target: palms[side], align: "frame" };
      const cheek = place(sided("cheek", side));
      return arm(side, spans.flatMap((span): readonly strokeStages.Stage[] => {
        const { count } = strokes;
        switch (span.start) {
          case "opened":
          case "closed":
            return lever === undefined || side !== hand ? [] : [
              { type: "goal", ...span, touch: true, goal: { effector, target: lever.at, align: "contact" } },
            ];
          case "lather":
            if (props.mode === "face")
              return strokeStages({
                ...span, count, touch: true, from: on(effector, cheek), to: on(effector, cheek, along),
              });
            return side === hand
              ? strokeStages({ ...span, count, from: water, to: { ...water, offset: at(along) } })
              : [{ type: "goal", ...span, goal: water }];
          case "splashed":
            return [{ type: "goal", ...span, touch: true, goal: on(effector, cheek) }];
          default:
            return [{ type: "goal", ...span, goal: water }];
        }
      }));
    }
    return contactPlay.sequence("washFaceAndHands", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      ...phases,
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, [
      AutoMovieMotionHumanTrunk.lean({
        toward: { type: "target", target: place("bowl", props.washbasin) },
        angle: props.leanDegrees, start: "start", end: "end",
      }),
      ...SIDES.map(washing),
    ], "lather");
  }

  /** Take a towel by two particles, draw it to and fro over the skin and lay it back. */
  export function towelDry(props: ITiming & {
    /** The soft textile. */
    towel: string;
    grasp: Textile.Hands<Textile.IPinch>;
    /** Where the hands are at either end of a stroke, one end after the other. */
    ends: readonly [
      Textile.Hands<IAutoMovieMotionFrameTarget>, Textile.Hands<IAutoMovieMotionFrameTarget>,
    ];
    /** How many times the towel is drawn from one end to the other. */
    draws: number;
    /** Seconds of one draw. */
    drawSeconds: number;
    /** Seconds from where the towel lies to the first end, and back from the last. */
    raiseSeconds: number;
    lowerSeconds: number;
  }): IAutoMovieMotionHumanPlay {
    const { towel, grasp, ends, draws, drawSeconds } = props;
    const turns: readonly string[] = [
      "drying", ...Array.from({ length: draws - 1 }, (_, i) => `draw${i + 1}`), "dried",
    ];
    return contactPlay.sequence("towelDry", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "gripped", length: props.raiseSeconds, fixed: true },
      ...turns.map((name) => ({
        name, length: name === "dried" ? props.lowerSeconds : drawSeconds, fixed: true,
      })),
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, SIDES.map((side) => materialGrip({
      side, prop: towel, particle: grasp[side].particle, release: "relax", back: "end",
      stages: [
        { time: "gripped", to: grasp[side].at },
        ...turns.map((time, i) => ({ time, to: ends[i % 2 === 0 ? 0 : 1][side] })),
        { time: "relax", to: grasp[side].at },
      ],
    })), "drying");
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
    strokes: IStrokes;
    steadyWithOtherHand: boolean;
    /** The mirror's glass frame watched; none when absent. */
    mirror?: IAutoMovieMotionFrameTarget;
  }): IAutoMovieMotionHumanPlay {
    const { prop, hand, strokes } = props;
    const effector = { type: "held" as const, prop, site: props.site };
    const { from, to } = COMB_PATHS[props.path];
    const parts: Operand[] = [
      carried(prop, hand),
      arm(hand, strokeStages({
        start: "combing", end: "relax", count: strokes.count,
        from: on(effector, place(from)), to: on(effector, place(to)),
      })),
    ];
    if (props.steadyWithOtherHand)
      parts.push(handGoal({
        side: other(hand), surface: "palm", align: "contact", touch: true,
        target: place(sided("temple", other(hand))), start: "combing", end: "relax",
      }));
    if (props.mirror !== undefined) parts.push(watching(props.mirror));
    return contactPlay("combOrBrushHair", {
      approach: props.approach, hold: strokes.seconds, withdraw: props.withdraw,
    }, parts, "combing", "relax");
  }

  /** The face region of each shaving zone. */
  export const SHAVE_ZONES = {
    cheekLeft: "cheekLeft",
    cheekRight: "cheekRight",
    chin: "chin",
    upperLip: "mouth",
  } as const satisfies Record<string, AutoMovieHumanoidRegion>;

  /** Shave the zones one after another, optionally rinsing the razor between them. */
  export function shaveFace(props: ITiming & {
    razor: string;
    /** The blade site. */
    blade: string;
    hand: AutoMovieHumanSide;
    zones: readonly [keyof typeof SHAVE_ZONES, ...(keyof typeof SHAVE_ZONES)[]];
    mirror: IAutoMovieMotionFrameTarget;
    /** The strokes on each zone. */
    strokes: IStrokes;
    /** Metres each stroke draws down the face. */
    strokeMetres: number;
    /** Seconds from one place to the next. */
    travelSeconds: number;
    /** Dip the blade in the basin's `bowl` after every zone but the last; none when absent. */
    rinse?: { washbasin: string; seconds: number };
  }): IAutoMovieMotionHumanPlay {
    const { razor, hand, zones, strokes, rinse } = props;
    const effector = { type: "held" as const, prop: razor, site: props.blade };
    const down: IAutoMovieVector3 = { x: 0, y: 0, z: -props.strokeMetres };
    const places = zones.flatMap((zone, i): readonly (visits.IVisit & {
      stages(span: visits.ISpan): readonly strokeStages.Stage[];
    })[] => {
      const skin = place(SHAVE_ZONES[zone]);
      const shaved = {
        name: `zone${i}`, seconds: strokes.seconds,
        stages: (span: visits.ISpan) => strokeStages({
          ...span, count: strokes.count, from: on(effector, skin), to: on(effector, skin, down),
        }),
      };
      return rinse === undefined || i === zones.length - 1 ? [shaved] : [shaved, {
        name: `rinse${i}`, seconds: rinse.seconds,
        stages: (span) => [{ type: "goal", ...span, goal: on(effector, place("bowl", rinse.washbasin)) }],
      }];
    });
    const { phases, spans } = visits(places, props.travelSeconds, "relax");
    return contactPlay.sequence("shaveFace", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      ...phases,
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, [
      carried(razor, hand),
      watching(props.mirror),
      arm(hand, places.flatMap(({ stages }, i) => stages(spans[i]!))),
    ], "zone0");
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
    strokes: IStrokes;
    /** Metres each stroke draws up the face. */
    strokeMetres: number;
  }): IAutoMovieMotionHumanPlay {
    const { applicator, hand, compact, strokes } = props;
    const effector = { type: "held" as const, prop: applicator, site: props.tip };
    const skin = place(sided(props.kind === "mascara" ? "temple" : "cheek", props.targetSide));
    return contactPlay("applyMakeup", {
      approach: props.approach, hold: strokes.seconds, withdraw: props.withdraw,
    }, [
      carried(applicator, hand),
      ...showingCompact(compact, props.mirror, other(hand), props.view),
      arm(hand, strokeStages({
        start: "applying", end: "relax", count: strokes.count,
        from: on(effector, skin),
        to: on(effector, skin, { x: 0, y: 0, z: props.strokeMetres }),
      })),
    ], "applying", "relax");
  }

  /** Hold an open compact up and look into it. */
  export function checkCompactMirror(props: ITiming & {
    compact: string;
    mirror: string;
    hand: AutoMovieHumanSide;
    view: IAutoMovieMotionFrameTarget;
    holdSeconds: number;
  }): IAutoMovieMotionHumanPlay {
    return contactPlay("checkCompactMirror", {
      approach: props.approach, hold: props.holdSeconds, withdraw: props.withdraw,
    }, showingCompact(props.compact, props.mirror, props.hand, props.view), "applying", "relax");
  }

  /** Where the sponge touches in turn on a body wash with the right hand. */
  export const WASH_REGIONS = [
    "shoulderLeft", "upperArmLeft", "sternum", "abdomen",
  ] as const satisfies readonly AutoMovieHumanoidRegion[];

  /** One stage of a wash under the shower. */
  export type ShowerStage =
    /** Work the shower's control. */
    | {
        stage: "operateControl"; shower: string;
        /** The control's site. */
        control: string; hand: AutoMovieHumanSide; seconds: number;
      }
    /** Rub the shampoo in, each hand from its temple back to its ear. */
    | { stage: "shampooHair"; strokes: IStrokes }
    /** Press a held sponge to each region in turn. */
    | {
        stage: "washBody";
        sponge: {
          prop: string;
          /** The sponge's working site. */
          site: string;
        };
        hand: AutoMovieHumanSide;
        regions: readonly [AutoMovieHumanoidRegion, ...AutoMovieHumanoidRegion[]];
        secondsPerRegion: number;
        /** Seconds from one region to the next. */
        travelSeconds: number;
      }
    /** Wipe both cheeks with the head turned up into the water. */
    | {
        stage: "rinseFace"; seconds: number;
        /** Degrees the head tips back. */
        tipDegrees: number;
      };

  /** One stage of a wash under the shower. */
  export function showerWash(props: ITiming & ShowerStage): IAutoMovieMotionHumanPlay {
    const { approach, withdraw } = props;
    function working(seconds: number, parts: readonly Operand[]): IAutoMovieMotionHumanPlay {
      return contactPlay("showerWash", { approach, hold: seconds, withdraw }, parts, "working", "relax");
    }
    if (props.stage === "operateControl")
      return working(props.seconds, [handGoal({
        side: props.hand, surface: "grip", align: "contact", touch: true,
        target: place(props.control, props.shower), start: "working", end: "relax",
      })]);
    if (props.stage === "shampooHair") {
      const { count, seconds } = props.strokes;
      return working(seconds, SIDES.map((side) => {
        const effector = { type: "hand" as const, side, surface: "palm" as const };
        return arm(side, strokeStages({
          start: "working", end: "relax", count, touch: true,
          from: on(effector, place(sided("temple", side))),
          to: on(effector, place(sided("ear", side))),
        }));
      }));
    }
    if (props.stage === "rinseFace")
      return working(props.seconds, [
        ...SIDES.map((side) => Grooming.head<string>({
          side, region: sided("cheek", side), contact: "wipe", start: "working", end: "relax",
        })),
        AutoMovieMotionHumanPose.add({
          angles: { head: [-props.tipDegrees, 0, 0] }, start: "working", end: "relax",
        }),
      ]);
    const { sponge, hand, regions } = props;
    const effector = { type: "held" as const, prop: sponge.prop, site: sponge.site };
    const { phases, spans } = visits(
      regions.map((_, i) => ({ name: `wash${i}`, seconds: props.secondsPerRegion })),
      props.travelSeconds, "relax",
    );
    return contactPlay.sequence("showerWash", { phases: [
      { name: "approach", length: approach, fixed: true, event: false },
      ...phases,
      { name: "relax", length: withdraw, fixed: true },
    ] }, [
      carried(sponge.prop, hand),
      arm(hand, spans.map((span, i) => ({
        type: "goal", ...span, goal: on(effector, place(regions[i]!)),
      }))),
    ], "wash0");
  }

  function showingCompact(
    compact: string, mirror: string, side: AutoMovieHumanSide,
    view: IAutoMovieMotionFrameTarget,
  ): Operand[] {
    return [
      carried(compact, side),
      arm(side, [{ type: "goal", start: "applying", end: "relax", goal: {
        effector: { type: "held", prop: compact, site: mirror }, target: view, align: "frame",
      } }]),
      watching(place(mirror, compact)),
    ];
  }

  function watching(target: IAutoMovieMotionFrameTarget): Operand {
    return AutoMovieMotionHumanLook.at({ target, recruit: "head", start: "start", end: "end" });
  }

  function arm(side: AutoMovieHumanSide, stages: readonly strokeStages.Stage[]): Operand {
    return AutoMovieMotionHumanReach.arm({ side, back: "end", stages });
  }

  function carried(prop: string, side: AutoMovieHumanSide): Operand {
    return AutoMovieMotionHumanCustody.prepareCarry({ prop, sides: [side], start: "start", end: "end" });
  }

  /** Lay a working surface on a place, moved by an offset in the place's own frame. */
  function on(
    effector: IAutoMovieMotionHumanEffector,
    target: IAutoMovieMotionFrameTarget,
    offset?: IAutoMovieVector3,
  ): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector, target, align: "contact", ...(offset === undefined ? {} : { offset: at(offset) }),
    };
  }

  function at(position: IAutoMovieVector3): IAutoMovieRigidTransform {
    return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  }
}
