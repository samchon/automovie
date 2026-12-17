import {
  AutoMovieCoreEntity,
  AutoMovieCoreGravity,
  AutoMovieCoreMotionBallistic,
  AutoMovieCoreMotionProfile,
  AutoMovieCorePhysicalProjectile,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionProfilePendulum,
  IAutoMovieMotionProp,
  IAutoMovieProjectileFirstContact,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionProp } from "../../primitives/entity/prop/AutoMovieMotionProp";
import type { AutoMovieMotionSiege } from "../../templates/siege/AutoMovieMotionSiege";
import { describePropMotionFinding } from "../entity-interaction/prop-motion/describePropMotionFinding";
import { refusePropMotion } from "../entity-interaction/prop-motion/refusePropMotion";
import { prepareBallisticElevation } from "../prop-flight/prepareBallisticElevation";
import { pendulumTrebuchetBody } from "./pendulumTrebuchetBody";

const DEGREE: number = Math.PI / 180;

/**
 * Prepare a closed-form trebuchet cock-release-swing plan coupled with its
 * ballistic stone flight and optional analytical wall/floor impact.
 *
 * All articulation tracks, pendulum release timing, pouch launch frame,
 * ballistic flight leg and plane contacts are prepared once up front; both
 * returned entity plans evaluate in O(1) at any film second.
 */
export function prepareTrebuchetLaunch<
  TrebuchetLink extends string,
  StoneLink extends string,
>(
  props: AutoMovieMotionSiege.ITrebuchetProps<TrebuchetLink, StoneLink>,
): IAutoMovieResult<
  AutoMovieMotionSiege.ITrebuchetPlan<TrebuchetLink, StoneLink>,
  IAutoMovieMotionProp.IError<AutoMovieMotionSiege.TrebuchetCause>,
  null
> {
  const {
    trebuchet,
    placement,
    stone,
    mechanics,
    releaseTime,
    end,
    cock,
    pin,
    aim,
    impactPlane,
  }: AutoMovieMotionSiege.ITrebuchetProps<TrebuchetLink, StoneLink> = props;
  const armLink: TrebuchetLink = props.armLink ?? ("arm" as TrebuchetLink);
  const pouchSite: string = props.pouchSite ?? "pouch";
  const floor: number = props.floor ?? 0;
  const stoneRadius: number = props.stoneRadius ?? 0;

  if (end <= releaseTime) {
    return refusePropMotion(
      trebuchet.id,
      "trebuchet",
      null,
      "span",
      {
        axis: "end",
        value: end,
        feasible: {
          kind: "range",
          minimum: releaseTime,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: "the shot must end after the release pin frees the arm",
        fix: "set end strictly greater than releaseTime",
      },
      { filmTime: releaseTime, point: placement.position },
    );
  }
  if (
    mechanics.armLength <= 0 ||
    mechanics.shortArm <= 0 ||
    mechanics.armMass <= 0 ||
    mechanics.counterweight <= 0 ||
    mechanics.projectile <= 0
  ) {
    return refusePropMotion(trebuchet.id, "trebuchet", null, "mechanics", {
      axis: "mechanics",
      value: mechanics,
      feasible: null,
      reason: "trebuchet arm lengths and masses must be positive",
      fix: "supply positive armLength, shortArm, armMass, counterweight and projectile figures",
    }, { filmTime: releaseTime, point: placement.position });
  }
  if (stoneRadius < 0) {
    return refusePropMotion(
      stone.id,
      "trebuchet",
      null,
      "mechanics",
      {
        axis: "stoneRadius",
        value: stoneRadius,
        feasible: { kind: "range", minimum: 0, maximum: null, unit: "m" },
        reason: "stoneRadius cannot be negative",
        fix: "use a nonnegative collision radius in metres",
      },
      { filmTime: releaseTime, point: placement.position },
    );
  }
  if (cock !== undefined && (cock.end <= cock.start ||
    cock.end > releaseTime)) {
    return refusePropMotion(
      trebuchet.id,
      "trebuchet",
      null,
      "span",
      {
        axis: "cock",
        value: cock,
        feasible: {
          kind: "range",
          minimum: cock.start,
          maximum: releaseTime,
          unit: "s",
        },
        reason: "cocking must run forward and finish on or before releaseTime",
        fix: "set cock.start < cock.end <= releaseTime",
      },
      { filmTime: cock.start, point: placement.position },
    );
  }
  if (
    pin !== undefined &&
    (pin.end <= pin.start ||
    pin.end > releaseTime ||
    pin.travel <= 0)
  ) {
    return refusePropMotion(trebuchet.id, "trebuchet", null, "span", {
      axis: "pin",
      value: pin,
      feasible: null,
      reason: "release pin pull must have positive travel and finish by releaseTime",
      fix: "set pin.start < pin.end <= releaseTime and pin.travel > 0",
    }, { filmTime: pin.start, point: placement.position });
  }

  const pendulumProfile: IAutoMovieMotionProfilePendulum = {
    type: "pendulum",
    release: -mechanics.cocked,
    start: releaseTime,
    pendulum: pendulumTrebuchetBody(mechanics),
  };
  const tracks: IAutoMovieMotionProp.ITrack<TrebuchetLink>[] = [];
  if (cock !== undefined) {
    tracks.push({
      link: armLink,
      profile: {
        type: "minimum-jerk",
        from: 0,
        to: -mechanics.cocked,
        start: cock.start,
        end: cock.end,
      },
    });
  }
  tracks.push({
    link: armLink,
    profile: pendulumProfile,
    launch: mechanics.release,
  });
  if (pin !== undefined) {
    tracks.push({
      link: pin.link,
      profile: {
        type: "minimum-jerk",
        from: 0,
        to: pin.travel,
        start: pin.start,
        end: pin.end,
      },
    });
  }

  const articulated: IAutoMovieMotionProp.IArticulateResult<TrebuchetLink> =
    AutoMovieMotionProp.articulate({
      entity: trebuchet,
      placement,
      tracks,
    });
  if (!articulated.success) {
    return {
      success: false,
      value: null,
      errors: articulated.errors.map((error) =>
        describePropMotionFinding(
          trebuchet.id,
          "trebuchet",
          error.cause,
          error,
          {
            filmTime: releaseTime,
            point: placement.position,
          },
        ),
      ),
    };
  }
  const trebuchetPlan: IAutoMovieMotionEntityPlan<TrebuchetLink> = articulated.value;
  const launchInstant: IAutoMovieMotionEntityPlan.IInstant | undefined =
    trebuchetPlan.instants.find(
      (instant: IAutoMovieMotionEntityPlan.IInstant): boolean =>
        instant.name === `launch:${armLink}`,
    );
  if (launchInstant === undefined || launchInstant.time >= end) {
    return refusePropMotion(trebuchet.id, "trebuchet", null, "launch", {
      axis: "end",
      value: end,
      feasible: launchInstant === undefined
        ? null
        : { kind: "range", minimum: launchInstant.time, maximum: null, unit: "s", open: "minimum" },
      reason: launchInstant === undefined
        ? "the throwing arm never reaches its release angle"
        : `the throwing arm releases at ${launchInstant.time} s, not before end ${end} s`,
      fix: "extend end past the throwing arm's release instant or check the counterweight mechanics",
    }, { filmTime: releaseTime, point: placement.position });
  }

  const preparedPendulum: ReturnType<typeof AutoMovieCoreMotionProfile.prepare> =
    AutoMovieCoreMotionProfile.prepare(pendulumProfile);
  if (!preparedPendulum.success) {
    return refusePropMotion(trebuchet.id, "trebuchet", null, "track", {
      axis: "mechanics",
      value: mechanics,
      feasible: null,
      reason: preparedPendulum.errors[0]?.reason ?? "invalid trebuchet pendulum profile",
      fix: "check the trebuchet pendulum parameters",
    }, { filmTime: releaseTime, point: placement.position });
  }

  const launchTime: number = launchInstant.time;
  const angularRate: number = preparedPendulum.value.at(launchTime).rate;
  const trebuchetReader = AutoMovieCoreEntity.prepareReader(trebuchetPlan);
  const pouchReader: (t: number) => IAutoMovieRigidTransform =
    trebuchetReader.site(pouchSite);
  const pouchAtLaunch: IAutoMovieRigidTransform = pouchReader(launchTime);

  let launchVelocity: IAutoMovieVector3;
  if (aim === undefined || aim.type === "natural") {
    const angleRad: number = mechanics.release * DEGREE;
    const tipSpeed: number = angularRate * DEGREE * mechanics.armLength;
    const localVelocity: IAutoMovieVector3 = {
      x: 0,
      y: tipSpeed * Math.cos(angleRad),
      z: -tipSpeed * Math.sin(angleRad),
    };
    launchVelocity = AutoMovieCoreQuaternion.rotateVector(
      placement.rotation,
      localVelocity,
    );
  } else {
    const elevation: number = aim.elevation ?? (90 - mechanics.release);
    if (elevation <= 0 || elevation >= 90) {
      return refusePropMotion(stone.id, "trebuchet", null, "aim", {
        axis: "aim.elevation",
        value: elevation,
        feasible: { kind: "range", minimum: 0, maximum: 90, unit: "deg", open: "both" },
        reason: "ballistic launch elevation must lie strictly between 0 and 90 degrees",
        fix: "supply an aim elevation inside (0, 90) degrees",
      }, { filmTime: launchTime, point: pouchAtLaunch.position });
    }
    const solved: IAutoMovieVector3 | undefined = prepareBallisticElevation(elevation)(
      pouchAtLaunch.position,
      aim.point,
    );
    if (solved === undefined) {
      return refusePropMotion(stone.id, "trebuchet", null, "aim", {
        axis: "aim.point",
        value: aim.point,
        feasible: null,
        reason: "no drag-free trajectory at the requested launch elevation reaches the target point",
        fix: "raise aim.elevation above the line of sight to the target or move the target farther horizontally",
      }, { filmTime: launchTime, point: pouchAtLaunch.position });
    }
    launchVelocity = solved;
  }

  const flightResult: ReturnType<typeof AutoMovieCoreMotionBallistic.prepareFlight> =
    AutoMovieCoreMotionBallistic.prepareFlight({
      projectile: {
        origin: pouchAtLaunch.position,
        velocity: launchVelocity,
        gravity: AutoMovieCoreGravity.down(),
        attitude: { kind: "fixed", rotation: pouchAtLaunch.rotation },
      },
      radius: stoneRadius,
      scope: { start: launchTime, end },
    });
  if (!flightResult.success || flightResult.value === null) {
    return {
      success: false,
      value: null,
      errors: flightResult.success
        ? [
            describePropMotionFinding(
              stone.id,
              "trebuchet",
              "launch",
              {
                axis: "end",
                value: end,
                feasible: null,
                reason: "the stone flight window has zero duration",
                fix: "extend end after the stone leaves the pouch",
              },
              { filmTime: launchTime, point: pouchAtLaunch.position },
            ),
          ]
        : flightResult.errors.map((error) =>
            describePropMotionFinding(
              stone.id,
              "trebuchet",
              error.cause,
              error,
              {
                filmTime: launchTime,
                point: pouchAtLaunch.position,
              },
            ),
          ),
    };
  }
  const flight: AutoMovieCoreMotionBallistic.IFlightLeg = flightResult.value;

  const colliders: IAutoMovieProjectileFirstContact.ICollider[] = [];
  if (impactPlane !== undefined) {
    const normLen: number = Math.hypot(
      impactPlane.normal.x,
      impactPlane.normal.y,
      impactPlane.normal.z,
    );
    if (normLen <= 1e-9) {
      return refusePropMotion(
        stone.id,
        "trebuchet",
        null,
        "impactPlane",
        {
          axis: "impactPlane.normal",
          value: impactPlane.normal,
          feasible: null,
          reason: "impactPlane.normal must be a nonzero vector",
          fix: "supply a nonzero normal facing the incoming stone",
        },
        { filmTime: launchTime, point: impactPlane.point },
      );
    }
    colliders.push(
      AutoMovieCorePhysicalProjectile.planeCollider(
        "wall",
        impactPlane.point,
        AutoMovieCoreVector3.scale(impactPlane.normal, 1 / normLen),
      ),
    );
  }
  colliders.push(
    AutoMovieCorePhysicalProjectile.planeCollider(
      "floor",
      { x: 0, y: floor, z: 0 },
      { x: 0, y: 1, z: 0 },
    ),
  );

  const contactResult: ReturnType<typeof AutoMovieCorePhysicalProjectile.firstPlaneContact> =
    AutoMovieCorePhysicalProjectile.firstPlaneContact(flight, colliders, {
      window: flight.interval,
      includeEnd: true,
    });
  if (!contactResult.success) {
    return {
      success: false,
      value: null,
      errors: contactResult.errors.map((error) =>
        describePropMotionFinding(stone.id, "trebuchet", error.cause, error, {
          filmTime: launchTime,
          point: pouchAtLaunch.position,
        }),
      ),
    };
  }

  let impact: AutoMovieMotionSiege.IImpactCue | null = null;
  let floorContact: AutoMovieMotionSiege.IImpactCue | null = null;
  let stopTime: number = end;
  const endState: AutoMovieCoreMotionBallistic.IFlightLegState = flight.at(
    flight.interval.end,
  );
  let stopFrame: IAutoMovieRigidTransform = {
    position: endState.position,
    rotation: pouchAtLaunch.rotation,
  };

  if (contactResult.value !== null) {
    const hit: AutoMovieCorePhysicalProjectile.IPlaneContact = contactResult.value;
    const hitTime: number = launchTime + hit.time;
    const cue: AutoMovieMotionSiege.IImpactCue = {
      time: hitTime,
      position: { ...hit.before.position },
      velocity: { ...hit.before.velocity },
    };
    stopTime = hitTime;
    stopFrame = {
      position: { ...hit.before.position },
      rotation: { ...pouchAtLaunch.rotation },
    };
    if (hit.id === "wall") {
      impact = cue;
    } else {
      floorContact = cue;
    }
  }

  const startFilm: number = trebuchetPlan.start;
  const stoneInstants: IAutoMovieMotionEntityPlan.IInstant[] = [
    { name: "launch", time: launchTime },
    ...(impact !== null ? [{ name: "impact", time: impact.time }] : []),
    ...(floorContact !== null ? [{ name: "floor-contact", time: floorContact.time }] : []),
  ];

  function stoneRoot(t: number): IAutoMovieRigidTransform {
    if (t < launchTime) {
      return pouchReader(t);
    }
    if (t >= stopTime) {
      return {
        position: { ...stopFrame.position },
        rotation: { ...stopFrame.rotation },
      };
    }
    const sample: AutoMovieCoreMotionBallistic.IFlightLegState = flight.at(
      t - launchTime,
    );
    return {
      position: sample.position,
      rotation: sample.rotation!,
    };
  }

  const stonePlan: IAutoMovieMotionEntityPlan<StoneLink> = {
    entity: stone,
    start: startFilm,
    end,
    cycles: [],
    instants: stoneInstants,
    root: stoneRoot,
    pose: (t: number): IAutoMovieMotionPose<StoneLink> => ({
      root: stoneRoot(t),
      links: {},
      travels: {},
    }),
    rate: (): null => null,
  };

  const launchCue: AutoMovieMotionSiege.ILaunchCue = {
    time: launchTime,
    position: { ...pouchAtLaunch.position },
    velocity: { ...launchVelocity },
    angularRate,
  };

  const instants: readonly IAutoMovieMotionEntityPlan.IInstant[] = [
    ...trebuchetPlan.instants,
    ...stoneInstants,
  ].sort(
    (
      a: IAutoMovieMotionEntityPlan.IInstant,
      b: IAutoMovieMotionEntityPlan.IInstant,
    ): number => a.time - b.time,
  );

  return {
    success: true,
    value: {
      trebuchet: trebuchetPlan,
      stone: stonePlan,
      launch: launchCue,
      impact,
      floorContact,
      instants,
    },
  };
}
