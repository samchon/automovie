import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanFlinch,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A flinch: the protective startle away from a sudden threat or a blow, the
 * head and trunk pulled away from it, the neck ducked, the hands closed and
 * brought up before the face, then a return to what the body held.
 *
 * The startle pattern (Landis and Hunt 1939, The Startle Pattern; Brown et al.
 * 1991, Brain 114:1891) starts with the eye blink at 30 to 50 ms, the head at
 * about 60 ms and the arms near 100 ms and peaks within about 0.2 s, so the
 * flinch reaches its `stroke` at `RISE`, a reflex the manner never stretches,
 * and returns over `RETURN`, which the manner's pace stretches; both, and
 * every size below, are read at the
 * performer's skill with their style and this flinch's scatter
 * (`AutoMovieMotionHumanVariation`). The body
 * above the hips tilts rigidly away from the threat about the hip joints
 * (`AutoMovieMotionHumanTrunk.lean`, share `hips`) by `LEAN` and the hips
 * travel away by `SHIFT` of the stature, the neck flexes by `DUCK` of its
 * range (`AutoMovieMotionHumanPose.add`), each times the intensity; the hands
 * close into fists (`AutoMovieMotionHumanHand.shape`) and the palms come up
 * before the face, a forearm's radius and half a hand off it
 * (`AutoMovieMotionHumanReach.arm`), and every part is back on the entry by
 * the end. The feet keep the plants the entry left (`Base.entered`). The
 * threat is a frame target read at the start (`AutoMovieMotionHumanFrame.of`);
 * without one the body flinches back from a threat ahead.
 *
 * Events: `strokeStart` at the start, `stroke` at the peak, `relax` as the
 * return opens. A guard or a defence may cancel it from the peak on, a
 * stagger or a knockdown at any time.
 */
export const flinch: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanFlinch.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "flinch",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "guard", window: "fromStroke", blend: "smooth" },
        { target: "defend", window: "fromStroke", blend: "quick" },
        { target: "stagger", window: "anytime", blend: "reflex" },
        { target: "knockdown", window: "anytime", blend: "reflex" },
      ],
    }),
    // A reaction interrupts whatever the body was doing, at any instant.
    accepts: {
      any: [
        AutoMovieMotionHumanCut.row({
          target: "any",
          window: "anytime",
          blend: "reflex",
        }),
      ],
    },
    plan: act,
  });

/*
 * Seconds from the stimulus to the startle's peak, a reflex skill does not
 * change (Brown et al. 1991, Brain 114:1891), with a trial-to-trial scatter
 * (provisional; missing: the startle peak's coefficient of variation).
 */
const RISE: IAutoMovieMotionHumanVariation.IRange = {
  key: "flinch.rise",
  novice: 0.2,
  elite: 0.2,
  unit: "s",
  axis: "timing",
  scatter: [0.1, 0.1],
  source: {
    type: "cited",
    citation:
      "Brown et al. 1991, Brain 114:1891: the startle's head and arm components peak within about 0.2 s",
  },
};

/*
 * Seconds of the return from the peak.
 */
const RETURN: IAutoMovieMotionHumanVariation.IRange = {
  key: "flinch.return",
  novice: 0.4,
  elite: 0.4,
  unit: "s",
  axis: "timing",
  scatter: [0.15, 0.1],
  source: {
    type: "provisional",
    missing: "a measured recovery time of the startle's posture",
  },
};

/*
 * The trunk's tilt away from the threat at full intensity, degrees: a quarter
 * of the 45 degree forward pitch at which a reacher steps instead.
 */
const LEAN: IAutoMovieMotionHumanVariation.IRange = {
  key: "flinch.lean",
  novice: 11.25,
  elite: 11.25,
  unit: "degrees",
  scatter: [0.2, 0.12],
  source: {
    type: "provisional",
    missing: "a measured startle trunk excursion",
  },
};

/*
 * The hips' travel away from the threat at full intensity, a share of the
 * stature.
 */
const SHIFT: IAutoMovieMotionHumanVariation.IRange = {
  key: "flinch.shift",
  novice: 0.018,
  elite: 0.018,
  unit: "",
  scatter: [0.2, 0.12],
  source: {
    type: "provisional",
    missing: "a measured startle pelvis displacement",
  },
};

/*
 * The neck's added flexion at full intensity, a share of its flexion range.
 */
const DUCK: IAutoMovieMotionHumanVariation.IRange = {
  key: "flinch.duck",
  novice: 0.25,
  elite: 0.25,
  unit: "",
  scatter: [0.2, 0.12],
  source: {
    type: "provisional",
    missing: "a measured startle neck flexion",
  },
};

/*
 * A flinch's act: the reflex rise to the stroke and the return, the trunk
 * tilted and the hips carried away from the threat, the neck ducked, the
 * fists closed and both palms before the face, every part back by the end.
 * Parameter context: The authored threat, intensity and manner.
 * Returns: The act.
 * When the intensity lies outside (0, 1].
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFlinch.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanFlinch.IParams = context.params;
  const intensity: number = AutoMovieMotionHumanRefusal.Bound.within(
    "intensity",
    p.intensity ?? p.manner?.intensity ?? 1,
    0,
    1,
    "",
    "minimum",
  );
  const phases: IAutoMovieMotionHumanPhases<FlinchInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        {
          name: "strokeStart",
          length: { type: "range", range: RISE },
          fixed: true,
        },
        { name: "stroke", length: 0 },
        { name: "relax", length: { type: "range", range: RETURN } },
      ],
    });
  // The sizes, each read at the performer's skill with their style and this
  // flinch's scatter.
  const lean: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: LEAN });
  const shift: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: SHIFT });
  const duck: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: DUCK });
  const window = {
    from: "start",
    to: "end",
    rise: phases.time("stroke"),
    fall: phases.time("end") - phases.time("relax"),
  } as const;
  const toward: IAutoMovieMotionHumanTrunk.IToward =
    p.target === undefined
      ? { type: "heading", azimuth: 180 }
      : {
          type: "target",
          target: AutoMovieMotionHumanFrame.of(context, { target: p.target }),
          away: true,
        };
  const neck: number =
    AutoMovieMotionHumanLimits.of(context).joints.neck?.flexion.maximum ?? 0;
  // A palm before the face, a forearm's radius and half a hand off its skin,
  // on the arm's own side of it.
  const off: number = context.body.measure.hand * 0.5;
  function cover(side: AutoMovieHumanSide): IAutoMovieMotionHumanAuthoring.IPart {
    return AutoMovieMotionHumanReach.arm(context, {
      phases,
      side,
      start: "start",
      back: "end",
      stages: [
        {
          type: "goal",
          start: "stroke",
          end: "relax",
          goal: {
            effector: { type: "hand", side, surface: "palm" },
            target: {
              type: "offset",
              of: { type: "site", site: "face" },
              transform: {
                position: {
                  x: side === "left" ? off : -off,
                  y: context.body.measure.forearmRadius + off,
                  z: 0,
                },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            align: "contact",
            track: "live",
          },
        },
      ],
    });
  }
  function closed(side: AutoMovieHumanSide): IAutoMovieMotionHumanAuthoring.IPart {
    return AutoMovieMotionHumanHand.shape(context, {
      phases,
      side,
      shape: "fist",
      start: "start",
      end: "end",
    });
  }
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "stroke",
    parts: [
      AutoMovieMotionHumanTrunk.lean(context, {
        phases,
        ...window,
        toward,
        angle: lean.value * intensity,
        share: "hips",
        shift: shift.value * context.body.measure.stature * intensity,
      }),
      AutoMovieMotionHumanPose.add(context, {
        phases,
        ...window,
        angles: { neck: [duck.value * neck * intensity, 0, 0] },
      }),
      AutoMovieMotionHumanAuthoring.part({
        variations: [lean.use, shift.use, duck.use],
      }),
      cover("left"),
      cover("right"),
      closed("left"),
      closed("right"),
    ],
  };
}

/*
 * The flinch's instants.
 */
type FlinchInstant = "start" | "strokeStart" | "stroke" | "relax" | "end";
