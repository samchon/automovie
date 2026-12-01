import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanJacobian, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanFitPairsCapsule } from "./IHumanFitPairsCapsule";
import type { IHumanFitPairsPair } from "./IHumanFitPairsPair";
import type { IHumanFitPairsGap } from "./IHumanFitPairsGap";
import { humanFitPairGap } from "./humanFitPairGap";
import { humanJacobianVelocity } from "./HumanJacobian";
import type { IHumanBodyFitRowsRead } from "./IHumanBodyFitRowsRead";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import type { IHumanBodyFitRowsReading } from "./HumanBodyFitRows";

/*
 * The pairs a body's deep fold brings together.
 * Parameter body: The body.
 * Returns: The pairs.
 */
export function HumanFitPairs(
  body: IAutoMovieMotionHumanBody,
): IHumanFitPairsPair[] {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const sides: readonly ["left", "right"] = ["left", "right"];
  function capsule(
    bone: AutoMovieHumanoidBone,
    end: AutoMovieHumanoidBone,
    radius: number,
  ): IHumanFitPairsCapsule {
    return { bone, end, radius };
  }
  const out: IHumanFitPairsPair[] = [];
  for (const s of sides)
    for (const o of sides) {
      const thigh: IHumanFitPairsCapsule = capsule(
        `${o}UpperLeg`,
        `${o}LowerLeg`,
        m.thighRadius,
      );
      const forearm: IHumanFitPairsCapsule = capsule(
        `${s}LowerArm`,
        `${s}Hand`,
        m.forearmRadius,
      );
      out.push(
        {
          a: capsule(`${s}UpperArm`, `${s}LowerArm`, m.upperArmRadius),
          b: thigh,
        },
        { a: forearm, b: thigh },
        { a: forearm, b: capsule(`${o}LowerLeg`, `${o}Foot`, m.shankRadius) },
      );
    }

  // The chest is read as a capsule from its joint to the neck's, as deep as
  // half the chest's depth, against each thigh.
  for (const o of sides)
    out.push({
      a: capsule("chest", "neck", m.chestDepth / 2),
      b: capsule(`${o}UpperLeg`, `${o}LowerLeg`, m.thighRadius),
    });
  return out;
}

/*
 * A pair's row of one step: its gap kept at or above minus `band`, in
 * millimetres per solved unit, linearised by the closest points' velocities
 * along the line from the second to the first.
 * Parameter step: The step's motions and units, and the reading it starts from.
 * Parameter pair: The pair.
 * Parameter band: How far the gap may fall below nought unpriced, metres.
 * Parameter mm: Millimetres in a metre, the rows' unit.
 * Parameter prepared: Optional completed gap for this exact pair and step.at's
 * unchanged bones; freshly measured when absent.
 * Returns: The row and the reading it linearises.
 */
export function humanFitPairRow(
  step: Pick<IHumanBodyFitRowsStep, RowStep>,
  pair: IHumanFitPairsPair,
  band: number,
  mm: number,
  prepared?: IHumanFitPairsGap,
): IHumanBodyFitRowsRead {
  const current: IHumanBodyFitRowsReading = step.at;
  const g: IHumanFitPairsGap = prepared ?? humanFitPairGap(current.bones, pair);
  const distance: number = g.distance;
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(g.a, g.b),
  );
  return {
    row: {
      key: `pair:${pair.a.bone}:${pair.b.bone}`,
      index: step.index,
      coef: step.motions.map(
        (motion: IAutoMovieMotionHumanJacobian.IMotion, i: number): number =>
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(
              humanJacobianVelocity(motion, pair.a.bone, g.a),
              humanJacobianVelocity(motion, pair.b.bone, g.b),
            ),
            normal,
          ) *
          step.units[i]! *
          mm,
      ),
      l: (-distance - band) * mm,
      u: Infinity,
      weight: step.price,
    },
    f: (r: IHumanBodyFitRowsReading): number =>
      r === current ? distance : humanFitPairGap(r.bones, pair).distance,
  };
}

/*
 * The alternatives of `RowStep`'s site.
 */
type RowStep = "at" | "motions" | "units" | "index" | "price";
