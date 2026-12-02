import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineBoneNames,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionTarget,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerception } from "../../law/internal/HumanPerception";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { refuseHumanMissing } from "./refuseHumanMissing";
import { findHumanProp } from "./findHumanProp";

/*
 * A target's world point and outward normal at a film second: a person's
 * region, the performer's own, a prop's point, a point of the world or of the
 * performer's frame, or the virtual opponent of no target.
 */
export namespace HumanPerformanceAim {
  /*
   * A target's world point and outward normal at a film second. Another
   * performer's region is read one reaction time earlier; a target naming the
   * aiming performer uses their supplied own-body frame instead.
   * Parameter target: The target.
   * Parameter meetings: The instant each partner of the aiming action's own
   * parallel group is read no later than, the end of their placed actions
   * when the action was placed, for a partner whose part still waited, so the
   * aim reads the same pose whenever it is asked.
   * Parameter own: The aiming person: their body for `point` targets in the
   * performer frame and `none`, their body and bones for `self`, and their
   * subject for a `person` that names them (read as `self`).
   * Returns: The reader of the aim at a film second on the aiming person's
   * posture then.
   */
  export function prepareAim(
    self: IAutoMovieMotionHumanPerformanceState,
    target: IAutoMovieMotionTarget,
    own: IAutoMovieMotionHumanPerformanceAim.IOwn,
    meetings?: readonly (number | undefined)[],
  ): Aim {
    switch (target.kind) {
      case "person":
        return preparePersonAim(self, target, own, meetings);
      case "self":
        return prepareSelfAim(own, target.region);
      case "prop":
        return preparePropAim(self, target, own);
      case "point":
        return preparePointAim(target, own);
      case "none": {
        const { line, range } = target;
        const y: number =
          line === "low"
            ? own.heights.low
            : line === "high"
              ? own.heights.high
              : own.heights.middle;
        return (
          _: number,
          posture: IAutoMovieMotionHumanPosture,
        ): IAutoMovieMotionHumanPerformanceAim.IResult => {
          const forward: IAutoMovieVector3 = heading(posture.yaw);
          return {
            point: AutoMovieEngineVector3.add(
              { x: posture.root.x, y, z: posture.root.z },
              AutoMovieEngineVector3.scale(forward, range ?? own.range),
            ),
            normal: AutoMovieEngineVector3.scale(forward, -1),
          };
        };
      }
    }
  }

  /*
   * The aim at a film second, on the aiming person's posture then.
   */
  export type Aim = (
    t: number,
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPerformanceAim.IResult;

  /*
   * The aim at another performer's region, or at one's own.
   */
  function preparePersonAim(
    self: IAutoMovieMotionHumanPerformanceState,
    target: Extract<IAutoMovieMotionTarget, { kind: "person" }>,
    aimer: IAutoMovieMotionHumanPerformanceAim.IOwn,
    meetings: readonly (number | undefined)[] | undefined,
  ): Aim {
    // The aiming performer's own body is its own, as a `self` target's.
    if (aimer.subject !== undefined && target.subject === aimer.subject)
      return prepareSelfAim(aimer, target.region);
    const index: number = self.people.findIndex(
      ({ performer }: IAutoMovieMotionHumanSegment.IPerson): boolean =>
        performer.subject === target.subject,
    );
    // A person whose place at the perceived second is not decided yet is
    // refused, as every other reader of a performer refuses it, never
    // read in the pose they entered with; one of the aiming performer's
    // own parallel group is read no later than the aiming action's start
    // (`HumanPerformanceRead.prepareWhen`).
    const when: (t: number) => number = HumanPerformanceRead.prepareWhen(
      self,
      target.subject,
      (): string => "target.subject",
      meetings?.[index],
    );
    const regions: IAutoMovieHumanoidSurfaces.ISurfaces["regions"] | undefined =
      self.people[index]?.performer.body.surfaces.regions;
    const region: IAutoMovieHumanoidSurfaces.IFrame | undefined =
      regions?.[target.region];
    const bones: ReturnType<typeof HumanPerformanceRead.prepareBones> =
      HumanPerformanceRead.prepareBones(
        self,
        target.subject,
        region === undefined ? [] : [region.bone],
      );
    const place:
      | ReturnType<
          typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
        >
      | undefined =
      region === undefined
        ? undefined
        : AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
            region,
          );
    return (t: number): IAutoMovieMotionHumanPerformanceAim.IResult => {
      const perceived: number = when(t - HumanPerception.REACTION);
      if (region === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "target.region",
          value: target.region,
          feasible: {
            kind: "alternatives",
            values: Object.keys(regions!),
          },
          reason: `${target.subject}'s body has no region named ${target.region}`,
          fix: "aim at one of the regions the body declares",
        });

      // A person is followed as a person follows one: where the performer
      // perceived them a reaction time earlier. Read at the same instant,
      // two performers aiming at each other would each read the posture
      // still being solved.
      const placed: IAutoMovieHumanoidSurfaces.IPlaceResult = place!(
        bones(perceived)[AutoMovieEngineBoneIndex[region.bone]]!,
      );
      return { point: placed.point, normal: placed.normal };
    };
  }

  /*
   * The aim at the performer's own region.
   */
  function prepareSelfAim(
    own: IAutoMovieMotionHumanPerformanceAim.IOwn,
    name: AutoMovieHumanoidRegion,
  ): Aim {
    const region: IAutoMovieHumanoidSurfaces.IFrame | undefined =
      own.body.surfaces.regions[name];
    if (region === undefined)
      return (): never => {
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "target.region",
          value: name,
          feasible: {
            kind: "alternatives",
            values: Object.keys(own.body.surfaces.regions),
          },
          reason: `the performer's body has no region named ${name}`,
          fix: "aim at one of the regions the body declares",
        });
      };
    const place: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    > =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
        region,
      );
    const bones: ReturnType<typeof own.prepareBones> = own.prepareBones([
      region.bone,
    ]);
    const index: number = AutoMovieEngineBoneIndex[region.bone];
    return (
      _: number,
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPerformanceAim.IResult => {
      const placed: IAutoMovieHumanoidSurfaces.IPlaceResult = place(
        bones(posture)[index]!,
      );
      return { point: placed.point, normal: placed.normal };
    };
  }

  /*
   * The aim at a prop's point.
   */
  function preparePropAim(
    self: IAutoMovieMotionHumanPerformanceState,
    target: Extract<IAutoMovieMotionTarget, { kind: "prop" }>,
    own: IAutoMovieMotionHumanPerformanceAim.IOwn,
  ): Aim {
    const prop: IAutoMovieMotionHumanProp | undefined = findHumanProp(
      self,
      target.subject,
    )?.prop;
    if (prop === undefined)
      return (): never => {
        throw refuseHumanMissing("prop", target.subject, [
          ...self.props.map(({ prop }): string => prop.subject),
        ]);
      };
    const point: ReturnType<typeof HumanPerformanceObject.preparePoint> =
      HumanPerformanceObject.preparePoint(prop, target.point);
    const displayed: ReturnType<typeof HumanPerformanceRead.prepareProp> =
      HumanPerformanceRead.prepareProp(self, target.subject);
    const moves: ReturnType<NonNullable<typeof prop.point>> | undefined =
      prop.point?.(target.point);
    const travel: ReturnType<typeof HumanPerformanceObject.prepareActiveTravel> | undefined =
      point !== undefined && (point.articulated !== undefined || moves !== undefined)
        ? HumanPerformanceObject.prepareActiveTravel(self, prop)
        : undefined;
    const bones = own.subject === undefined
      ? undefined
      : AutoMovieEngineBoneNames.map((bone) => own.prepareBones([bone]));
    return (
      t: number,
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPerformanceAim.IResult => {
      // A part an act has moved is where the prop's state poses it.
      if (point === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "target",
          value: `${target.subject}.${target.point}`,
          feasible: {
            kind: "alternatives",
            values: Object.keys(prop.points),
          },
          reason: `prop ${target.subject} has no point named ${target.point}`,
          fix: `aim at a point the prop declares, or declare ${target.point} in the prop's points`,
        });
      const state: Readonly<Record<string, number>> | undefined = travel?.(t);
      const local: IAutoMovieMotionHumanPerformanceAim.IResult =
        (state === undefined ? undefined : point.articulated?.(state)) ??
        point.rest;
      // A part that moves within the prop is where the prop says it is.
      const moving: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
        moves?.(t, state ?? {});
      if (moving !== undefined) return moving;
      // A prop the performer carries is read on the performer's own body,
      // as their own region is (`HumanPerformanceRead.prepareProp`).
      const placed: IAutoMovieRigidTransform = displayed(
        t,
        own.subject === undefined
          ? undefined
          : {
              subject: own.subject,
              bones: (bone) => bones![bone]!(posture),
            },
      );
      return {
        point: AutoMovieEngineVector3.add(
          placed.position,
          AutoMovieEngineQuaternion.rotateVector(placed.rotation, local.point),
        ),
        normal: AutoMovieEngineQuaternion.rotateVector(
          placed.rotation,
          local.normal,
        ),
      };
    };
  }

  /*
   * The aim at a point of the world or of the performer's frame.
   */
  function preparePointAim(
    target: Extract<IAutoMovieMotionTarget, { kind: "point" }>,
    own: IAutoMovieMotionHumanPerformanceAim.IOwn,
  ): Aim {
    if (target.frame === "world") {
      const normal: IAutoMovieVector3 | undefined =
        target.normal === undefined
          ? undefined
          : AutoMovieEngineVector3.normalize(target.normal);
      return (
        _: number,
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPerformanceAim.IResult => ({
        point: target.at,
        normal:
          normal === undefined
            ? AutoMovieEngineVector3.scale(heading(posture.yaw), -1)
            : { ...normal },
      });
    }
    // A point stated in statures is the performer's own measure times its
    // stature, so it fits any body.
    const at: IAutoMovieVector3 =
      target.frame === "stature"
        ? AutoMovieEngineVector3.scale(target.at, own.body.measure.stature)
        : target.at;
    return (
      _: number,
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPerformanceAim.IResult => {
      const forward: IAutoMovieVector3 = heading(posture.yaw);
      return {
        point: AutoMovieEngineVector3.add(
          { x: posture.root.x, y: 0, z: posture.root.z },
          turned(forward, at),
        ),
        normal:
          target.normal === undefined
            ? AutoMovieEngineVector3.scale(forward, -1)
            : AutoMovieEngineVector3.normalize(turned(forward, target.normal)),
      };
    };
  }

  /*
   * A performer-frame vector in the world: x left, y up, z forward.
   */
  function turned(
    forward: IAutoMovieVector3,
    v: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const left: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(AutoMovieEngineVector3.scale(left, v.x), {
        x: 0,
        y: v.y,
        z: 0,
      }),
      AutoMovieEngineVector3.scale(forward, v.z),
    );
  }

  /*
   * The aiming person, fixed for them: a `none` target's lines on a virtual
   * opponent of the performer's own build, the thigh's middle, where a low kick
   * lands; the chest joint; and the chin, whose mandible's lower border lies at
   * about the third cervical vertebra (Gray's Anatomy), the middle of the
   * cervical spine between the neck's base and the head joint. The opponent
   * stands at the performer's arm's length, the measure a straight arm meets
   * them at. All in metres.
   * Parameter body: The performer's body.
   * Parameter prepareBones: The stage that reads their bones on a posture, read
   * only for a `self` target or a prop they carry.
   * Parameter subject: Their subject id.
   * Returns: The aiming person.
   */
  export function prepareOwn(
    body: IAutoMovieMotionHumanBody,
    prepareBones: IAutoMovieMotionHumanPerformanceAim.IOwn["prepareBones"],
    subject?: string,
  ): IAutoMovieMotionHumanPerformanceAim.IOwn {
    return {
      heights: {
        low: body.measure.hipHeight - body.measure.thigh / 2,
        middle: body.measure.chestHeight,
        high: (body.measure.neckHeight + body.measure.headHeight) / 2,
      },
      range: body.measure.upperArm + body.measure.forearm + body.measure.hand,
      body,
      prepareBones,
      ...(subject === undefined ? {} : { subject }),
    };
  }

  /*
   * The +Z forward direction at a heading in degrees about world +Y.
   */
  function heading(degrees: number): IAutoMovieVector3 {
    const yaw: number = (degrees * Math.PI) / 180;
    return { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) };
  }
}
