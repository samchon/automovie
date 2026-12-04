import {
  AutoMovieEngineAir,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanPropOutcome,
  IAutoMovieMotionPropLaunch,
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanPerformanceBones,
} from "../../internal/human-performance-reading/prepareHumanPerformanceBones";
import {
  prepareHumanPerformanceProp,
} from "../../internal/human-performance-reading/prepareHumanPerformanceProp";
import { HumanPropOutcome } from "./HumanPropOutcome";

/*
 * The displayed origin of a prop already in flight and its frame at a contact.
 */
export namespace HumanPropFlightFrame {
  /*
   * Read the displayed world frame of a flight at film seconds.
   */
  export function prepareSample(
    self: IAutoMovieMotionHumanPerformanceState,
    latest: Omit<IAutoMovieMotionHumanPropFlight.IFlight, "frame">,
  ): (t: number) => IAutoMovieRigidTransform {
    const origin: ReturnType<typeof prepareOriginFrame> = prepareOriginFrame(
      latest.published.sphere,
    );
    const legs: readonly ILeg[] = (latest.legs ?? []).map(
      (leg: IAutoMovieMotionHumanPropOutcome.ILeg): ILeg => ({
        start: leg.start,
        end: leg.end,
        at: leg.at,
        contact:
          leg.contact === undefined
            ? undefined
            : prepareRested(self, leg.contact),
      }),
    );
    const first: IRested | undefined =
      latest.contact === undefined
        ? undefined
        : prepareRested(self, latest.contact);
    return (t: number): IAutoMovieRigidTransform => {
      const local: number = t - latest.launch;
      if (t < latest.end) {
        const state: IAutoMovieProjectileState = latest.at(local);
        return origin(state.position, state.rotation!);
      }

      // After the first contact: the leg running at that second, or the
      // contact the last one ended at.
      let contact: IRested = first!;
      for (const leg of legs) {
        if (local < leg.start) break;
        if (local < leg.end) {
          const state: IAutoMovieProjectileState = leg.at(local);
          return origin(state.position, state.rotation ?? contact.rotation);
        }
        contact = leg.contact!;
      }
      return contact.frame(t);
    };
  }

  /*
   * Place the contact on the film clock and express the displayed rest relative
   * to what it struck.
   */
  export function prepareContactOf(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
    sphere: IAutoMovieMotionPropLaunch["sphere"],
  ): (
    meeting: IAutoMovieMotionHumanPropOutcome.IMeeting,
    projectile: IAutoMovieProjectile,
    zero: number,
  ) => IAutoMovieMotionHumanPropFlight.IContact {
    const origin: ReturnType<typeof prepareOriginFrame> =
      prepareOriginFrame(sphere);
    const rest: ReturnType<typeof HumanPropOutcome.prepareRest> =
      HumanPropOutcome.prepareRest(prop, sphere?.radius);
    const decide: ReturnType<typeof HumanPropOutcome.prepareDecide> =
      HumanPropOutcome.prepareDecide(prop, sphere?.radius);
    return (
      meeting: IAutoMovieMotionHumanPropOutcome.IMeeting,
      projectile: IAutoMovieProjectile,
      zero: number,
    ): IAutoMovieMotionHumanPropFlight.IContact => {
      const state: IAutoMovieProjectileState = AutoMovieEngineAir.prepareProjectile(
        projectile,
      )(meeting.hit.time);
      const world: IAutoMovieRigidTransform = origin(
        rest(meeting.struck, state),
        state.rotation!,
      );
      const carrier: IAutoMovieRigidTransform | undefined = prepareStruckFrame(
        self,
        meeting.struck,
      )(zero + meeting.hit.time);
      return {
        struck: meeting.struck,
        point: meeting.hit.point,
        normal: meeting.hit.normal!,
        velocity: state.velocity,
        offset:
          carrier === undefined
            ? world
            : AutoMovieEngineRigidTransform.prepareRelative(carrier)(world),
        outcome: decide(meeting.struck)?.kind ?? "stick",
      };
    };
  }

  /*
   * Where a prop rests after a contact, riding what it struck.
   */
  function prepareRested(
    self: IAutoMovieMotionHumanPerformanceState,
    { struck, offset }: IAutoMovieMotionHumanPropFlight.IContact,
  ): IRested {
    const carrier: ReturnType<typeof prepareStruckFrame> = prepareStruckFrame(
      self,
      struck,
    );
    return {
      rotation: offset.rotation,
      frame: (t: number): IAutoMovieRigidTransform => {
        const placed: IAutoMovieRigidTransform | undefined = carrier(t);
        return placed === undefined
          ? offset
          : AutoMovieEngineRigidTransform.prepareCompose(placed)(offset);
      },
    };
  }

  /*
   * Convert a projectile's centre back to the displayed prop origin.
   */
  function prepareOriginFrame(
    sphere: IAutoMovieMotionPropLaunch["sphere"],
  ): (
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieRigidTransform {
    return (
      position: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieRigidTransform => ({
      position:
        sphere === undefined
          ? position
          : AutoMovieEngineVector3.subtract(
              position,
              AutoMovieEngineQuaternion.rotateVector(rotation, sphere.centre),
            ),
      rotation,
    });
  }

  /*
   * The world frame of what a flight struck at a second: a bone's, a prop's, or
   * none for the floor.
   */
  function prepareStruckFrame(
    self: IAutoMovieMotionHumanPerformanceState,
    struck: IAutoMovieMotionHumanPropFlight.IStruck,
  ): (t: number) => IAutoMovieRigidTransform | undefined {
    switch (struck.kind) {
      case "person": {
        const index: number = AutoMovieEngineBoneIndex[struck.bone];
        const shown: ReturnType<typeof prepareHumanPerformanceBones> =
          prepareHumanPerformanceBones(self, struck.subject);
        return (t: number): IAutoMovieRigidTransform =>
          AutoMovieEngineRigidTransform.bone(shown(t)[index]!);
      }
      case "prop":
        return prepareHumanPerformanceProp(self, struck.subject);
      case "ground":
        return (): undefined => undefined;
    }
  }
}

/*
 * A leg of a flight after its first contact.
 */
interface ILeg {
  /* Seconds since the launch it starts. */
  start: number;

  /* Seconds since the launch it ends. */
  end: number;

  /* The centre's state at seconds since the launch. */
  at: IAutoMovieMotionHumanPropOutcome.ILeg["at"];

  /* Where its contact leaves the prop; none for one no contact ends. */
  contact: IRested | undefined;
}

/*
 * A prop at rest on what it struck.
 */
interface IRested {
  /* Its rotation there. */
  rotation: IAutoMovieQuaternion;

  /* Its world frame at a film second. */
  frame: (t: number) => IAutoMovieRigidTransform;
}
