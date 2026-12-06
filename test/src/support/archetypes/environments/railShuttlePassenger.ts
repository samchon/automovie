import {
  AutoMovieEngineBeat,
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieEnvironment,
  IAutoMovieModel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSupportTransfer,
  IAutoMovieRigidTransform,
  IAutoMovieStageActor,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCarrier,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";

import { motionHumanBody } from "../../human/motionHumanBody";

/**
 * Board the parked shuttle, ride on the aisle, and alight on the second
 * platform.
 */
export function railShuttlePassenger(
  environment: IAutoMovieEnvironment,
  exitFrom: number,
): { film: AutoMovieMotionHumanPerformance; actor: IAutoMovieStageActor } {
  const carrier: string = "rail/shuttle/carrier";
  const car: IAutoMovieModel = environment.runtime.props.find(
    (prop) => prop.node === carrier,
  )!.model;
  const carrierAt = AutoMovieEngineBeat.prepareBakedTransformFromClipsAt(
    environment.runtime.objectMotions,
    carrier,
  );
  function placement(time: number): IAutoMovieRigidTransform {
    const frame: IAutoMovieTransform = carrierAt(Math.max(0, time))!;
    return { position: frame.translation, rotation: frame.rotation };
  }
  function point(contact: string, time: number, x: number): IAutoMovieVector3 {
    const local: IAutoMovieVector3 = car.affordances!.find(
      (item) => item.id === contact,
    )!.frame.translation;
    const frame = placement(time);
    return AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
        ...local,
        x: local.x + x,
      }),
    );
  }
  const origin = platform(environment, "origin");
  const destination = platform(environment, "destination");
  const facingDeg: number = -90;
  const actor: IAutoMovieStageActor = {
    node: "rail-passenger",
    // Both posed toes clear the platform's inner edge by 8.5 mm at this mark.
    position: { ...origin.center, x: origin.innerEdge + 0.29 },
    facingDeg,
  };
  function wait(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanEveryday.stand({
      ...context,
      params: {
        sway: 0,
        hold: exitFrom - context.offset,
        on: { prop: carrier },
      },
    });
  }
  const threshold: IAutoMovieMotionHumanSupportTransfer.ISurface = {
    prop: carrier,
    surface: "threshold",
  };
  const film: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "rail-passenger",
      props: [
        origin.prop,
        destination.prop,
        AutoMovieMotionHumanObject.prop(carrier, car, placement(0), placement),
      ],
      performers: [
        {
          subject: actor.node,
          body: motionHumanBody("m-average"),
          at: actor.position,
          yaw: actor.facingDeg,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject(actor.node)
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.8, sway: 0, on: { prop: origin.prop.subject } },
        })
        .play({
          name: "railDockTransfer",
          template: AutoMovieMotionHumanCarrier.supportTransfer,
          params: {
            from: { prop: origin.prop.subject, surface: "floor" },
            to: threshold,
            landing: { x: 0.02, z: 0 },
            lead: "left",
            duration: 2,
          },
        })
        .play({
          name: "walk",
          template: AutoMovieMotionHumanGait.walk,
          params: {
            to: point("aisle", 0, 0),
            face: facingDeg,
            pace: "normal",
            on: { prop: carrier },
          },
        })
        .play({ name: "railCarWait", template: wait, params: {} })
        // Leave room for the outward-facing toes on the narrow step before crossing.
        .play({
          name: "walk",
          template: AutoMovieMotionHumanGait.walk,
          params: {
            to: point("threshold", exitFrom, -0.07),
            face: -facingDeg,
            pace: "normal",
            on: { prop: carrier },
          },
        })
        .play({
          name: "railDockTransfer",
          template: AutoMovieMotionHumanCarrier.supportTransfer,
          params: {
            from: threshold,
            to: { prop: destination.prop.subject, surface: "floor" },
            landing: {
              x: destination.innerEdge + 0.15 - destination.center.x,
              z: 0,
            },
            lead: "right",
            duration: 2,
          },
        })
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.8, sway: 0, on: { prop: destination.prop.subject } },
        }).node,
    });
  return { film, actor };
}

/** Expose the emitted shuttle platform as the named motion support. */
function platform(
  environment: IAutoMovieEnvironment,
  stop: string,
): {
  center: IAutoMovieVector3;
  innerEdge: number;
  prop: IAutoMovieMotionHumanProp;
} {
  const id: string = `rail/shuttle/stops/${stop}`;
  const patch = environment.stage.space!.surfaces.find(
    (surface) => surface.id === id,
  );
  if (patch?.height?.kind !== "constant")
    throw new Error(`Missing level shuttle platform ${id}`);
  const xs: number[] = patch.polygon.map((point) => point.x);
  const zs: number[] = patch.polygon.map((point) => point.z);
  const minX: number = Math.min(...xs);
  const maxX: number = Math.max(...xs);
  const minZ: number = Math.min(...zs);
  const maxZ: number = Math.max(...zs);
  const center: IAutoMovieVector3 = {
    x: (minX + maxX) / 2,
    y: patch.height.value,
    z: (minZ + maxZ) / 2,
  };
  const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    id,
    {
      affordances: [
        {
          id: "floor",
          kind: "surface",
          frame: AutoMovieEngineTransform.identity(),
          extent: null,
          width: maxX - minX,
          depth: maxZ - minZ,
        },
      ],
    },
    {
      position: center,
      rotation: AutoMovieEngineQuaternion.identity(),
      fixed: true,
    },
  );
  return { center, innerEdge: minX, prop };
}
