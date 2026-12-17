import {
  AutoMovieCoreGravity,
  AutoMovieCoreMotionBallistic,
  AutoMovieCorePhysicalProjectile,
  AutoMovieCorePhysicalProp,
} from "@automovie/core";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionProp,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionProp } from "../../primitives/entity/prop/AutoMovieMotionProp";
import type { AutoMovieMotionSiege } from "../../templates/siege/AutoMovieMotionSiege";
import { describePropMotionFinding } from "../entity-interaction/prop-motion/describePropMotionFinding";
import { fractureBottom } from "../entity-interaction/prop-motion/fractureBottom";
import { prepareFractureFloor } from "../entity-interaction/prop-motion/prepareFractureFloor";
import { refusePropMotion } from "../entity-interaction/prop-motion/refusePropMotion";
import { ZERO } from "../reference-frames/ZERO";
import type { IPreparedWallShard } from "./IPreparedWallShard";
import { computeWallShardVelocities } from "./computeWallShardVelocities";

/**
 * Connect a projectile impact cue directly to `AutoMovieMotionProp.fracture`,
 * preparing each convex shard's ballistic fall and post-landing ground slide
 * once during preparation for O(1) per-shard sampling.
 */
export function prepareWallBreak<WallLink extends string>(
  props: AutoMovieMotionSiege.IWallBreakProps<WallLink>,
): IAutoMovieResult<
  AutoMovieMotionSiege.IWallBreakPlan,
  IAutoMovieMotionProp.IError<AutoMovieMotionSiege.WallBreakCause>,
  null
> {
  const {
    wall,
    geometry,
    impact,
    floor,
    end,
    velocities: authoredVelocities,
  }: AutoMovieMotionSiege.IWallBreakProps<WallLink> = props;
  const friction: number = props.friction ?? DEFAULT_WALL_FRICTION;

  if (end <= impact.time) {
    return refusePropMotion(
      wall.entity.id,
      "wallBreak",
      null,
      "span",
      {
        axis: "end",
        value: end,
        feasible: {
          kind: "range",
          minimum: impact.time,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: "wallBreak must end after impact.time",
        fix: "set end strictly greater than impact.time",
      },
      { filmTime: impact.time, point: impact.position },
    );
  }
  if (friction <= 0) {
    return refusePropMotion(
      wall.entity.id,
      "wallBreak",
      null,
      "friction",
      {
        axis: "friction",
        value: friction,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "",
          open: "minimum",
        },
        reason: "ground friction must be positive",
        fix: "supply a positive kinetic friction coefficient",
      },
      { filmTime: impact.time, point: impact.position },
    );
  }

  const split: ReturnType<typeof AutoMovieMotionProp.fracture<WallLink>> =
    AutoMovieMotionProp.fracture({
      source: wall,
      time: impact.time,
      geometry,
    });
  if (!split.success) {
    return {
      success: false,
      value: null,
      errors: split.errors.map((error) =>
        describePropMotionFinding(
          wall.entity.id,
          "wallBreak",
          "fracture",
          {
            axis: "axis" in error ? error.axis : "geometry",
            value: error.value,
            feasible: "feasible" in error ? (error.feasible ?? null) : null,
            reason: error.reason,
            fix: error.fix,
            source: error,
          },
          {
            filmTime: impact.time,
            point: impact.position,
          },
        ),
      ),
    };
  }
  const fracturePlan: AutoMovieMotionProp.IFracturePlan = split.value;
  const captured: AutoMovieMotionProp.IFracturePlacement = fracturePlan.at(
    impact.time,
  )!;
  const { frame, shards }: AutoMovieMotionProp.IFracturePlacement = captured;

  if (
    authoredVelocities !== undefined &&
    authoredVelocities.length !== shards.length
  ) {
    return refusePropMotion(wall.entity.id, "wallBreak", null, "velocity-count", {
      axis: "velocities.length",
      value: authoredVelocities.length,
      feasible: { kind: "range", minimum: shards.length, maximum: shards.length, unit: "" },
      reason: `expected ${shards.length} shard velocities, received ${authoredVelocities.length}`,
      fix: "supply one velocity vector per fracture site in site order",
    }, { filmTime: impact.time, point: frame.position });
  }

  const impactSpeed: number = Math.hypot(
    impact.velocity.x,
    impact.velocity.y,
    impact.velocity.z,
  );
  const scatterSpeed: number = props.scatterSpeed ??
    Math.max(0.8, impactSpeed * 0.15);
  const shardVelocities: readonly IAutoMovieVector3[] =
    authoredVelocities ??
    computeWallShardVelocities(frame, geometry.sites, impact, scatterSpeed);

  const preparedShards: IPreparedWallShard[] = [];
  const contacts: Readonly<IAutoMovieMotionEntityPlan.IInstant>[] = [];
  const rotation: IAutoMovieRigidTransform["rotation"] = { ...frame.rotation };

  for (let i: number = 0; i < shards.length; ++i) {
    const shard = shards[i]!;
    const velocity: IAutoMovieVector3 = shardVelocities[i]!;
    const bottomOffset: number = fractureBottom(shard, rotation);
    const supportHeight: number = floor - bottomOffset;
    const clearance: number = frame.position.y - supportHeight;
    if (clearance < -FLOOR_CONTACT_EPSILON) {
      return refusePropMotion(
        wall.entity.id,
        "wallBreak",
        null,
        "floor",
        {
          axis: "floor",
          value: floor,
          feasible: {
            kind: "range",
            minimum: null,
            maximum: frame.position.y + bottomOffset,
            unit: "m",
          },
          reason: `shard ${shard.site} starts below floor height ${floor} m`,
          fix: "place the wall on or above the floor before impact",
        },
        { filmTime: impact.time, point: frame.position },
      );
    }

    const startOnFloor: boolean = clearance <= FLOOR_CONTACT_EPSILON &&
      velocity.y <= 0;
    let flight: AutoMovieCoreMotionBallistic.IFlightLeg | null = null;
    let landTime: number = impact.time;
    let landPosition: IAutoMovieVector3 = {
      x: frame.position.x,
      y: startOnFloor ? supportHeight : frame.position.y,
      z: frame.position.z,
    };
    let slideVelocity: IAutoMovieVector3 = {
      x: velocity.x,
      y: 0,
      z: velocity.z,
    };

    if (!startOnFloor) {
      const floorCollider = prepareFractureFloor(supportHeight, floor);
      if (!floorCollider.success) {
        return {
          success: false,
          value: null,
          errors: floorCollider.errors.map((error) =>
            describePropMotionFinding(
              wall.entity.id,
              "wallBreak",
              "floor",
              error,
              {
                filmTime: impact.time,
                point: frame.position,
              },
            ),
          ),
        };
      }
      const flightRes = AutoMovieCoreMotionBallistic.prepareFlight({
        projectile: {
          origin: frame.position,
          velocity,
          gravity: AutoMovieCoreGravity.down(),
          attitude: { kind: "fixed", rotation },
        },
        radius: 0,
        scope: { start: impact.time, end },
      });
      if (!flightRes.success || flightRes.value === null) {
        return refusePropMotion(
          wall.entity.id,
          "wallBreak",
          null,
          "span",
          {
            axis: "end",
            value: end,
            feasible: null,
            reason: "could not prepare shard ballistic leg",
            fix: "provide a valid positive duration after impact",
          },
          { filmTime: impact.time, point: frame.position },
        );
      }
      const leg: AutoMovieCoreMotionBallistic.IFlightLeg = flightRes.value;
      const contactRes = AutoMovieCorePhysicalProjectile.firstPlaneContact(
        leg,
        [floorCollider.value],
        { window: leg.interval, includeEnd: true },
      );
      if (!contactRes.success) {
        return {
          success: false,
          value: null,
          errors: contactRes.errors.map((error) =>
            describePropMotionFinding(
              wall.entity.id,
              "wallBreak",
              "floor",
              error,
              {
                filmTime: impact.time,
                point: frame.position,
              },
            ),
          ),
        };
      }
      flight = leg;
      if (contactRes.value !== null) {
        landTime = impact.time + contactRes.value.time;
        landPosition = {
          x: contactRes.value.before.position.x,
          y: supportHeight,
          z: contactRes.value.before.position.z,
        };
        slideVelocity = {
          x: contactRes.value.before.velocity.x,
          y: 0,
          z: contactRes.value.before.velocity.z,
        };
      } else {
        landTime = end;
        const atEnd = leg.at(leg.interval.end);
        landPosition = { ...atEnd.position };
        slideVelocity = ZERO;
      }
    }

    contacts.push(Object.freeze({ name: "floor-contact", time: landTime }));

    const horizSpeed: number = Math.hypot(slideVelocity.x, slideVelocity.z);
    let slide: ReturnType<typeof AutoMovieCorePhysicalProp.slide>["value"] = null;
    let settledFrame: IAutoMovieRigidTransform = {
      position: { ...landPosition },
      rotation: { ...rotation },
    };
    if (landTime < end && horizSpeed > 1e-6) {
      const slideRes = AutoMovieCorePhysicalProp.slide({
        from: { position: landPosition, rotation },
        velocity: slideVelocity,
        surface: {
          point: { x: landPosition.x, y: supportHeight, z: landPosition.z },
          normal: { x: 0, y: 1, z: 0 },
          friction,
          resistance: 0,
        },
        start: landTime,
        end,
      });
      if (slideRes.success && slideRes.value !== null) {
        slide = slideRes.value;
        settledFrame = slide.at(Math.min(end, slide.end)).transform;
      }
    }

    preparedShards.push({
      shard,
      rotation,
      flight,
      landTime,
      slide,
      settledFrame,
    });
  }

  const instant: Readonly<IAutoMovieMotionEntityPlan.IInstant> = fracturePlan.instant;

  return {
    success: true,
    value: {
      fracture: fracturePlan,
      instant,
      end,
      contacts: Object.freeze(contacts),
      at: (
        t: number,
      ): readonly AutoMovieMotionProp.IFracturePiecePlacement[] | null => {
        if (t < impact.time) return null;
        return preparedShards.map(
          (
            entry: IPreparedWallShard,
          ): AutoMovieMotionProp.IFracturePiecePlacement => {
            if (entry.flight !== null && t < entry.landTime) {
              const sample = entry.flight.at(t - impact.time);
              return {
                shard: entry.shard,
                frame: { position: sample.position, rotation: entry.rotation },
                velocity: sample.velocity,
              };
            }
            if (entry.slide !== null) {
              const clamped: number = Math.min(t, end);
              const sample = entry.slide.at(clamped);
              return {
                shard: entry.shard,
                frame: sample.transform,
                velocity: t > end || t >= entry.slide.end
                  ? ZERO
                  : sample.velocity,
              };
            }
            return {
              shard: entry.shard,
              frame: entry.settledFrame,
              velocity: ZERO,
            };
          },
        );
      },
    },
  };
}
const DEFAULT_WALL_FRICTION: number = 0.55;

const FLOOR_CONTACT_EPSILON: number = 1e-6;
