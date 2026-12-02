import {
  AutoMovieEngineMotionHydrodynamics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSwimImmersed,
  IAutoMovieMotionHumanWater,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanWater } from "../../perform/AutoMovieMotionHumanWater";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { SwimStroke } from "./SwimStroke";
import { swimImmersedCoast } from "./swimImmersedCoast";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";

/*
 * Register this immersed action with `AutoMovieMotionHumanChain.extend` and
 * `AutoMovieMotionHumanPerformance`'s `laws`. The passive case holds the existing supine key.
 * The opt-in breaststroke uses the existing prone keys and starts at rest. Both
 * start in the water at their first shape's buoyant trim.
 *
 * Nakashima, Satou and Miura (2007), section 2, uses posed segments for
 * buoyancy and drag. Here the shape is held and the water is still, so the
 * engine's quasi-steady segment model reduces to a constant quadratic drag
 * coefficient over the span. Integrating `dv/dt = -k v²` gives `distance =
 * log(1 + k v0 t) / k`. The breaststroke instead integrates the heading
 * component of drag at every moving segment. Its trim and heading are
 * prescribed. The sphere approximation gives quasi-steady isotropic drag and
 * omits added mass, free heave, rotation and water entry.
 * ://doi.org/10.1299/jfst.2.56
 * @see https://doi.org/10.1299/jfst.2.56
 */
export const swimImmersed: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSwimImmersed> =
  {
    name: "swimImmersed",
    interrupts: {},
    plan: planSwimImmersed,
  };

/*
 * Register this immersed action with `AutoMovieMotionHumanChain.extend` and
 * `AutoMovieMotionHumanPerformance`'s `laws`. The passive case holds the existing supine key.
 * The opt-in breaststroke uses the existing prone keys and starts at rest. Both
 * start in the water at their first shape's buoyant trim.
 *
 * Nakashima, Satou and Miura (2007), section 2, uses posed segments for
 * buoyancy and drag. Here the shape is held and the water is still, so the
 * engine's quasi-steady segment model reduces to a constant quadratic drag
 * coefficient over the span. Integrating `dv/dt = -k v²` gives `distance =
 * log(1 + k v0 t) / k`. The breaststroke instead integrates the heading
 * component of drag at every moving segment. Its trim and heading are
 * prescribed. The sphere approximation gives quasi-steady isotropic drag and
 * omits added mass, free heave, rotation and water entry.
 * ://doi.org/10.1299/jfst.2.56
 * @see https://doi.org/10.1299/jfst.2.56
 */
function planSwimImmersed(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwimImmersed>,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const params: IAutoMovieMotionHumanSwimImmersed = context.params;
  const duration: number = AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    params.duration,
    0,
    "s",
  );
  const speed: number = AutoMovieMotionHumanRefusal.Bound.least(
    "speed",
    params.speed ?? 0,
    0,
    "m/s",
  );
  const water: IAutoMovieMotionHumanWater = params.water;
  const density: number = AutoMovieMotionHumanRefusal.Bound.above(
    "water.density",
    water.density ?? AutoMovieEngineMotionHydrodynamics.WATER,
    0,
    "kg/m³",
  );

  const stroke: "breaststroke" | undefined = params.stroke;
  if (stroke !== undefined && speed !== 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "speed",
      value: speed,
      reason: "the immersed stroke starts from rest",
      fix: "omit speed or set it to zero",
    });

  const keys: IAutoMovieMotionHumanActionPlan = SwimStroke.plan({
    body,
    entry: context.entry.posture,
    stroke: stroke ?? "float",
    water: water.surface,
    cycles: 1,
    stationary: true,
    tempo: 1,
  });
  const shape: IAutoMovieMotionHumanPosture = keys.posture(0);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const bones: IAutoMovieResolvedBones = bonesOf(resolve(shape).pose);
  const lift: number | null = AutoMovieMotionHumanWater.prepareFloat(
    body,
    water,
  )(bones);
  if (lift === null)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "water.density",
      value: density,
      reason: `the fully submerged profile cannot displace its ${body.profile.mass} kg at this density`,
      fix: "use a buoyant profile or a medium that can support it",
    });

  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    humanFrameForward(shape.yaw),
    stroke === undefined ? -1 : 1,
  );
  // The same relative depths can be evaluated on the original bones by
  // shifting the plane down instead of moving every bone up.
  const waterAtShape: IAutoMovieMotionHumanWater = {
    surface: water.surface - lift,
    density,
  };
  if (stroke !== undefined) {
    const progress: (t: number) => number =
      AutoMovieMotionHumanPhases.prepareProgress({
        from: 0,
        to: duration,
        shape: "linear",
      });
    const keyEnd: number = keys.end;
    const keyAt = (t: number): IAutoMovieMotionHumanPosture =>
      keys.posture(progress(t) * keyEnd);
    const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
      AutoMovieMotionHumanWater.prepareStroke(
        body,
        waterAtShape,
      )({
        duration,
        direction,
        bonesAt: (t: number): IAutoMovieResolvedBones =>
          t === 0 ? bones : bonesOf(resolve(keyAt(t)).pose),
      });
    return {
      end: duration,
      events: keys.events,
      contacts: keys.contacts,
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const key: IAutoMovieMotionHumanPosture = keyAt(t);
        return {
          ...key,
          root: AutoMovieEngineVector3.add(
            { ...key.root, y: key.root.y + lift },
            AutoMovieEngineVector3.scale(direction, trajectory.at(t).x[0]!),
          ),
        };
      },
    };
  }
  const k: number =
    speed === 0
      ? 0
      : -AutoMovieEngineVector3.dot(
          AutoMovieMotionHumanWater.prepareForces(
            body,
            waterAtShape,
          )(bones, direction).drag,
          direction,
        ) / body.profile.mass;
  const afloat: IAutoMovieVector3 = {
    ...shape.root,
    y: shape.root.y + lift,
  };
  // Integrate the scalar coast from its prescribed initial speed.
  const distanceAt: (t: number) => number = swimImmersedCoast(
    k,
    speed,
    duration,
  );
  return {
    end: duration,
    events: [{ name: "afloat", ratio: 0 }],
    contacts: [],
    posture: (t: number): IAutoMovieMotionHumanPosture => ({
      ...shape,
      root: AutoMovieEngineVector3.add(
        afloat,
        AutoMovieEngineVector3.scale(direction, distanceAt(t)),
      ),
    }),
  };
}
