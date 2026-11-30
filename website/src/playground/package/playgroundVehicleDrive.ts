import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionCourse,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieModel,
  IAutoMovieMotionCourse,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieVehicle,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";

import type { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";

/**
 * Drive a vehicle archetype along a course by the vehicle law
 * (`AutoMovieMotionVehicle.drive`) over the archetype's entity
 * (`AutoMovieEngineEntity.fromModel`), as the playground's ride reader.
 *
 * The course is planned by the engine (`AutoMovieEngineMotionCourse`), so a
 * course the vehicle cannot follow, such as a bend tighter than its lock or its
 * lean allows, is refused before the take plays. Each film second reads the
 * plan's root as the vehicle's placement and its link travels as the
 * archetype's articulation state, every link being the articulation of its own
 * id. The ride's instants are the plan's: the course's and those its vehicle
 * adds, such as a crank's top dead centres.
 *
 * @param model The vehicle archetype at rest.
 * @param vehicle Its vehicle sheet, such as `AutoMovieArchetypeCar.vehicle`'s.
 * @param course The course its root follows.
 * @returns The ride reader.
 * @throws {Error} With the refusal's reason and fix when the course or the
 *   vehicle law refuses it.
 */
export function playgroundVehicleDrive(
  model: IAutoMovieModel,
  vehicle: IAutoMovieVehicle,
  course: IAutoMovieMotionCourse.ICourse,
): ArchetypeRegistry.IRide {
  const planned: IAutoMovieMotionCourse.IResult =
    AutoMovieEngineMotionCourse.plan(course);
  if (!planned.success) throw refusal(model, planned);
  const entity: IAutoMovieEntity = AutoMovieEngineEntity.fromModel(model);
  const driven: IAutoMovieMotionVehicleDrive.IResult<string> =
    AutoMovieMotionVehicle.drive({ entity, vehicle, course: planned.plan });
  if (!driven.success) throw refusal(model, driven);
  const plan: IAutoMovieMotionEntityPlan<string> = driven.plan;
  return {
    at: (seconds: number): ArchetypeRegistry.ISample => {
      const pose: IAutoMovieMotionPose<string> = plan.pose(seconds);
      return {
        placement: {
          translation: pose.root.position,
          rotation: pose.root.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
        state: pose.travels,
      };
    },
    instants: plan.instants.map(
      (
        instant: IAutoMovieMotionEntityPlan.IInstant,
      ): ArchetypeRegistry.IInstant => ({
        label: instant.name,
        seconds: instant.seconds,
      }),
    ),
  };
}

/*
 * A refusal as the error the playground reports, naming the vehicle.
 */
function refusal(
  model: IAutoMovieModel,
  failure: IAutoMovieMotionCourse.IFailure,
): Error {
  return new Error(
    `${model.id}: ${failure.axis} ${failure.reason}; ${failure.fix}`,
  );
}
