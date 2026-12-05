import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineCompositionPose,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IHandshakeOfferSide } from "./IHandshakeOfferSide";
import type { IHandshakeReachAttempt } from "./IHandshakeReachAttempt";
import type { IHandshakeReachMiss } from "./IHandshakeReachMiss";
import { HANDSHAKE_OFFER_EXTENDED } from "./HANDSHAKE_OFFER_EXTENDED";
import { HANDSHAKE_OFFER_RESOLUTION } from "./HANDSHAKE_OFFER_RESOLUTION";
import { HANDSHAKE_OFFER_RETRACT } from "./HANDSHAKE_OFFER_RETRACT";
import { HANDSHAKE_OFFER_SHOULDER } from "./HANDSHAKE_OFFER_SHOULDER";
import { readHandshakeForearm } from "./readHandshakeForearm";
import { readHandshakeReach } from "./readHandshakeReach";

/**
 * The meeting, or the bound it missed: `point` without the refusal, which the
 * refusal reads again to find the band of gaps that would plan.
 * Parameter a: One partner's body.
 * Parameter b: The other's.
 * Parameter side: The shaking hand of both.
 * Parameter pump: How far the hands travel below the point after meeting, metres.
 * Returns: From the two acting shoulder joints in world metres, the meeting, or
 * the bound it missed with its measured value.
 */
export function prepareHandshakeOfferAttempt(
  a: IAutoMovieMotionHumanBody,
  b: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  pump: number,
): (
  first: IHandshakeOfferSide,
  second: IHandshakeOfferSide,
) => IHandshakeReachAttempt {
  // The chests touch when the acting shoulders, each half its chest's
  // depth behind it, stand the two half depths apart.
  const chests: number = (a.measure.chestDepth + b.measure.chestDepth) / 2;
  const upper: [number, number] = [a.measure.upperArm, b.measure.upperArm];
  const lower: [number, number] = [
    readHandshakeForearm(a, side),
    readHandshakeForearm(b, side),
  ];
  const forearms: number = lower[0] + lower[1];
  // How far each arm reaches with its elbow flexed EXTENDED.
  const reaches: [number, number] = [
    readHandshakeReach(upper[0], lower[0]),
    readHandshakeReach(upper[1], lower[1]),
  ];
  // The forearms are the two reaches of every meeting of the elbows.
  const mutual: ReturnType<
    typeof AutoMovieEngineCompositionPose.prepareMutualGoal
  > = AutoMovieEngineCompositionPose.prepareMutualGoal({
    a: { reach: lower[0], limit: lower[0] * (1 + 1e-9) },
    b: { reach: lower[1], limit: lower[1] * (1 + 1e-9) },
  });
  return (
    first: IHandshakeOfferSide,
    second: IHandshakeOfferSide,
  ): IHandshakeReachAttempt => {
    const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      second.shoulder,
      first.shoulder,
    );
    const gap: number = Math.hypot(span.x, span.z);
    function missed(miss: IHandshakeReachMiss): IHandshakeReachAttempt {
      return {
        success: false,
        miss,
      };
    }
    if (gap <= 1e-9) return missed({ bound: "apart", gap });
    if (gap < chests) return missed({ bound: "chests", gap, chests });
    function elbow(
      i: AttemptBottomI,
      ahead: number,
      degrees: number,
    ): IAutoMovieVector3 {
      const one: IAutoMovieVector3 = (i === 0 ? first : second).shoulder;
      const flexion: number = (degrees * Math.PI) / 180;
      const forward: number = (ahead * upper[i] * Math.sin(flexion)) / gap;
      return {
        x: one.x + forward * span.x,
        y: one.y - upper[i] * Math.cos(flexion),
        z: one.z + forward * span.z,
      };
    }
    function apart(elbows: [IAutoMovieVector3, IAutoMovieVector3]): number {
      return AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(elbows[1], elbows[0]),
      );
    }
    function far(
      elbows: [IAutoMovieVector3, IAutoMovieVector3],
    ): IHandshakeReachMiss {
      return {
        bound: "far",
        gap,
        elbows: apart(elbows),
        forearms,
      };
    }
    function meet(
      elbows: [IAutoMovieVector3, IAutoMovieVector3],
    ): IAutoMovieVector3 {
      return mutual(elbows[0], elbows[1]).point;
    }
    // How far the pump's lowest point lies from one partner's shoulder, and
    // how far that arm reaches with its elbow flexed EXTENDED.
    function bottom(
      met: IAutoMovieVector3,
      i: AttemptBottomI,
    ): IAttemptDeepReads2 {
      return {
        distance: AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            { ...met, y: met.y - pump },
            i === 0 ? first.shoulder : second.shoulder,
          ),
        ),
        reach: reaches[i],
      };
    }
    function within(met: IAutoMovieVector3, i: AttemptWithinI): boolean {
      const read: IAttemptDeepReads2 = bottom(met, i);
      return read.distance <= read.reach;
    }
    // The pump's miss of the partner who overreaches it most.
    function deep(
      elbows: [IAutoMovieVector3, IAutoMovieVector3],
    ): IHandshakeReachMiss {
      const met: IAutoMovieVector3 = meet(elbows);
      const reads: [IAttemptDeepReads2, IAttemptDeepReads2] = [
        bottom(met, 0),
        bottom(met, 1),
      ];
      const i: AttemptDeepI =
        reads[0].distance - reads[0].reach >= reads[1].distance - reads[1].reach
          ? 0
          : 1;
      return {
        bound: "pump",
        gap,
        partner: i,
        flexed: HANDSHAKE_OFFER_EXTENDED,
        ...reads[i],
      };
    }

    const offered: [IAutoMovieVector3, IAutoMovieVector3] = [
      elbow(0, 1, HANDSHAKE_OFFER_SHOULDER),
      elbow(1, -1, HANDSHAKE_OFFER_SHOULDER),
    ];
    let elbows: [IAutoMovieVector3, IAutoMovieVector3] = offered;
    // Each upper arm's flexion from hanging, degrees, as the rules below set it.
    let angles: [number, number] = [
      HANDSHAKE_OFFER_SHOULDER,
      HANDSHAKE_OFFER_SHOULDER,
    ];
    if (apart(offered) > forearms) {
      // Too far for the offering arms: both upper arms come forward.
      function raised(degrees: number): [IAutoMovieVector3, IAutoMovieVector3] {
        return [elbow(0, 1, degrees), elbow(1, -1, degrees)];
      }
      if (apart(raised(90)) > forearms) return missed(far(raised(90)));
      const high: number = AutoMovieEngineMath.bracketedBisection(
        (degrees: number): boolean => apart(raised(degrees)) > forearms,
        HANDSHAKE_OFFER_SHOULDER,
        90,
        HANDSHAKE_OFFER_RESOLUTION,
      );
      elbows = raised(high);
      angles = [high, high];
    } else {
      // The higher elbow's upper arm lowers while its palm would overreach.
      const top: AttemptTop = offered[0].y >= offered[1].y ? 0 : 1;
      function lowered(
        degrees: number,
      ): [IAutoMovieVector3, IAutoMovieVector3] {
        return top === 0
          ? [elbow(0, 1, HANDSHAKE_OFFER_SHOULDER - degrees), offered[1]]
          : [offered[0], elbow(1, -1, HANDSHAKE_OFFER_SHOULDER - degrees)];
      }
      function short(degrees: number): boolean {
        const tried: [IAutoMovieVector3, IAutoMovieVector3] = lowered(degrees);
        return apart(tried) <= forearms && !within(meet(tried), top);
      }
      // A height difference is the higher arm's to take. Elbows at one height
      // have no higher arm: when both pump bottoms overreach there, the
      // partners stand near and the near rule below brings both arms back
      // together, so the meeting is the same for either order.
      const other: AttemptOther = top === 0 ? 1 : 0;
      if (
        short(0) &&
        (offered[0].y !== offered[1].y || within(meet(offered), other))
      ) {
        // Lowered to hanging and still overreaching, the arm is left hanging
        // and the near rule below brings both arms back together.
        const high: number = short(HANDSHAKE_OFFER_SHOULDER)
          ? HANDSHAKE_OFFER_SHOULDER
          : AutoMovieEngineMath.bracketedBisection(
              short,
              0,
              HANDSHAKE_OFFER_SHOULDER,
              HANDSHAKE_OFFER_RESOLUTION,
            );
        elbows = lowered(high);
        angles =
          top === 0
            ? [HANDSHAKE_OFFER_SHOULDER - high, HANDSHAKE_OFFER_SHOULDER]
            : [HANDSHAKE_OFFER_SHOULDER, HANDSHAKE_OFFER_SHOULDER - high];
        if (apart(elbows) > forearms) return missed(far(elbows));
      }
    }
    let met: IAutoMovieVector3 = meet(elbows);
    if (!within(met, 0) || !within(met, 1)) {
      // The elbows stand so near that the forearms meet steeper than the
      // offering slope and straighten an arm past EXTENDED at the bottom of
      // the pump: both upper arms come back together, by the least common
      // angle at which both pump bottoms lie within reach.
      function back(degrees: number): [IAutoMovieVector3, IAutoMovieVector3] {
        return [
          elbow(0, 1, Math.max(0, angles[0] - degrees)),
          elbow(1, -1, Math.max(0, angles[1] - degrees)),
        ];
      }
      function holds(degrees: number): boolean {
        const tried: [IAutoMovieVector3, IAutoMovieVector3] = back(degrees);
        if (apart(tried) > forearms) return true;
        const at: IAutoMovieVector3 = meet(tried);
        return within(at, 0) && within(at, 1);
      }
      if (!holds(HANDSHAKE_OFFER_RETRACT))
        return missed(deep(back(HANDSHAKE_OFFER_RETRACT)));
      const step: number = HANDSHAKE_OFFER_RESOLUTION;
      const high: number = AutoMovieEngineMath.bracketedBisection(
        (degrees: number): boolean => !holds(degrees),
        0,
        HANDSHAKE_OFFER_RETRACT,
        step,
      );
      elbows = back(high);
      // Brought back until they part beyond the forearms before both pump
      // bottoms reach: the pump is missed where the elbows still met, one
      // bisection step short of the bound.
      if (apart(elbows) > forearms)
        return missed(deep(back(Math.max(0, high - step))));
      met = meet(elbows);
      if (!within(met, 0) || !within(met, 1)) return missed(deep(elbows));
    }

    // Partners so near that the arms pass each other have no meeting: each
    // elbow stays on its own partner's side, and the hands meet between the
    // two shoulders.
    function ahead(p: IAutoMovieVector3): number {
      return (
        ((p.x - first.shoulder.x) * span.x +
          (p.z - first.shoulder.z) * span.z) /
        gap
      );
    }
    if (
      ahead(elbows[1]) <= ahead(elbows[0]) ||
      ahead(met) <= 0 ||
      ahead(met) >= gap
    )
      return missed({ bound: "cross", gap });
    // The hands lie along the bisector of the two forearms: level between
    // equal partners, tilted down from the higher elbow's side otherwise.
    const slopes: [number, number] = [
      Math.asin(Math.max(-1, Math.min(1, (elbows[0].y - met.y) / lower[0]))),
      Math.asin(Math.max(-1, Math.min(1, (elbows[1].y - met.y) / lower[1]))),
    ];
    const tilt: number = (slopes[0] - slopes[1]) / 2;
    return {
      success: true,
      meeting: {
        point: met,
        fingers: {
          x: (Math.cos(tilt) * span.x) / gap,
          y: -Math.sin(tilt),
          z: (Math.cos(tilt) * span.z) / gap,
        },
      },
    };
  };
}

/**
 * The alternatives of `AttemptOther`'s site.
 */
type AttemptOther = 0 | 1;

/**
 * The alternatives of `AttemptTop`'s site.
 */
type AttemptTop = 0 | 1;

/**
 * The alternatives of `AttemptDeepI`'s site.
 */
type AttemptDeepI = 0 | 1;

/**
 * The record of `IAttemptDeepReads2`'s site.
 */
type IAttemptDeepReads2 = { distance: number; reach: number };

/**
 * The alternatives of `AttemptWithinI`'s site.
 */
type AttemptWithinI = 0 | 1;

/**
 * The alternatives of `AttemptBottomI`'s site.
 */
type AttemptBottomI = 0 | 1;
