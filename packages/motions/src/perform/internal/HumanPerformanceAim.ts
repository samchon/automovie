import {
  AutoMovieEngineBoneIndex,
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
   * Returns: The reader of the aim at a film second, with the aiming person's
   * own frame, for `point` targets in the performer frame and `none`, their own
   * body and bones, for `self`, and their subject, for a `person` that names
   * them (read as `self`).
   */
  export function prepareAim(
    self: IAutoMovieMotionHumanPerformanceState,
    target: IAutoMovieMotionTarget,
    meetings?: readonly (number | undefined)[],
  ): Aim {
    switch (target.kind) {
      case "person":
        return preparePersonAim(self, target, meetings);
      case "self":
        return prepareSelfAim(target.region);
      case "prop":
        return preparePropAim(self, target);
      case "point":
        return preparePointAim(target);
      case "none": {
        const { line, range } = target;
        return (
          _: number,
          frame: IAutoMovieMotionHumanPerformanceAim.IFrame,
        ): IAutoMovieMotionHumanPerformanceAim.IResult => {
          const forward: IAutoMovieVector3 = heading(frame.yaw);
          return {
            point: AutoMovieEngineVector3.add(
              {
                x: frame.root.x,
                y:
                  line === "low"
                    ? frame.heights.low
                    : line === "high"
                      ? frame.heights.high
                      : frame.heights.middle,
                z: frame.root.z,
              },
              AutoMovieEngineVector3.scale(forward, range ?? frame.range),
            ),
            normal: AutoMovieEngineVector3.scale(forward, -1),
          };
        };
      }
    }
  }

  /*
   * The aim at a film second, with the aiming person's own frame.
   */
  export type Aim = (
    t: number,
    frame: IAutoMovieMotionHumanPerformanceAim.IFrame,
  ) => IAutoMovieMotionHumanPerformanceAim.IResult;

  /*
   * The aim at another performer's region, or at one's own.
   */
  function preparePersonAim(
    self: IAutoMovieMotionHumanPerformanceState,
    target: Extract<IAutoMovieMotionTarget, { kind: "person" }>,
    meetings: readonly (number | undefined)[] | undefined,
  ): Aim {
    const own: Aim = prepareSelfAim(target.region);
    const place: number = self.people.findIndex(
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
      meetings?.[place],
    );
    const regions: IAutoMovieHumanoidSurfaces["regions"] | undefined =
      self.people[place]?.performer.body.surfaces.regions;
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
    return (
      t: number,
      frame: IAutoMovieMotionHumanPerformanceAim.IFrame,
    ): IAutoMovieMotionHumanPerformanceAim.IResult => {
      // The aiming performer's own body is its own, as a `self` target's.
      if (frame.subject !== undefined && target.subject === frame.subject)
        return own(t, frame);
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
  function prepareSelfAim(name: AutoMovieHumanoidRegion): Aim {
    return (
      _: number,
      frame: IAutoMovieMotionHumanPerformanceAim.IFrame,
    ): IAutoMovieMotionHumanPerformanceAim.IResult => {
      const region: IAutoMovieHumanoidSurfaces.IFrame | undefined =
        frame.body.surfaces.regions[name];
      if (region === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "target.region",
          value: name,
          feasible: {
            kind: "alternatives",
            values: Object.keys(frame.body.surfaces.regions),
          },
          reason: `the performer's body has no region named ${name}`,
          fix: "aim at one of the regions the body declares",
        });
      const placed: IAutoMovieHumanoidSurfaces.IPlaceResult =
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          region,
        )(
          frame.prepareBones([region.bone])()[
            AutoMovieEngineBoneIndex[region.bone]
          ]!,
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
      HumanPerformanceObject.preparePoint(self, prop, target.point);
    const state: ReturnType<typeof HumanPerformanceObject.prepareState> =
      HumanPerformanceObject.prepareState(self, prop);
    const displayed: ReturnType<typeof HumanPerformanceRead.prepareProp> =
      HumanPerformanceRead.prepareProp(self, target.subject);
    const moves: ReturnType<NonNullable<typeof prop.point>> | undefined =
      prop.point?.(target.point);
    return (
      t: number,
      frame: IAutoMovieMotionHumanPerformanceAim.IFrame,
    ): IAutoMovieMotionHumanPerformanceAim.IResult => {
      // A part an act has moved is where the prop's state poses it.
      const local: ReturnType<typeof point> = point(t);
      if (local === undefined)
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
      // A part that moves within the prop is where the prop says it is.
      const moving: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
        moves?.(t, state(t));
      if (moving !== undefined) return moving;
      // A prop the performer carries is read on the performer's own body,
      // as their own region is (`HumanPerformanceRead.prepareProp`).
      const placed: IAutoMovieRigidTransform = displayed(
        t,
        frame.subject === undefined
          ? undefined
          : { subject: frame.subject, prepareBones: frame.prepareBones },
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
  ): Aim {
    if (target.frame === "world") {
      const normal: IAutoMovieVector3 | undefined =
        target.normal === undefined
          ? undefined
          : AutoMovieEngineVector3.normalize(target.normal);
      return (
        _: number,
        frame: IAutoMovieMotionHumanPerformanceAim.IFrame,
      ): IAutoMovieMotionHumanPerformanceAim.IResult => ({
        point: target.at,
        normal:
          normal === undefined
            ? AutoMovieEngineVector3.scale(heading(frame.yaw), -1)
            : { ...normal },
      });
    }
    const stature: boolean = target.frame === "stature";
    return (
      _: number,
      frame: IAutoMovieMotionHumanPerformanceAim.IFrame,
    ): IAutoMovieMotionHumanPerformanceAim.IResult => {
      const forward: IAutoMovieVector3 = heading(frame.yaw);
      return {
        // A point stated in statures is the performer's own measure times its
        // stature, so it fits any body.
        point: AutoMovieEngineVector3.add(
          { x: frame.root.x, y: 0, z: frame.root.z },
          turned(
            forward,
            stature
              ? AutoMovieEngineVector3.scale(
                  target.at,
                  frame.body.measure.stature,
                )
              : target.at,
          ),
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
   * The aiming frame of a performer standing in a posture: its root and
   * heading, and a `none` target's lines on a virtual opponent of the
   * performer's own build: the thigh's middle, where a low kick lands; the
   * chest joint; and the chin, whose mandible's lower border lies at about the
   * third cervical vertebra (Gray's Anatomy), the middle of the cervical spine
   * between the neck's base and the head joint. The opponent stands at the
   * performer's arm's length, the measure a straight arm meets them at. All in
   * metres.
   * Parameter body: The performer's body.
   * Parameter subject: Their subject id.
   * Returns: The reader of the frame in a posture, with their bones in it, read
   * only for a `self` target or a prop they carry.
   */
  export function prepareFrame(
    body: IAutoMovieMotionHumanBody,
    subject?: string,
  ): (
    posture: Pick<IAutoMovieMotionHumanPosture, FramePosture>,
    prepareBones: IAutoMovieMotionHumanPerformanceAim.IFrame["prepareBones"],
  ) => IAutoMovieMotionHumanPerformanceAim.IFrame {
    const heights: IAutoMovieMotionHumanPerformanceAim.IFrame["heights"] = {
      low: body.measure.hipHeight - body.measure.thigh / 2,
      middle: body.measure.chestHeight,
      high: (body.measure.neckHeight + body.measure.headHeight) / 2,
    };
    const range: number =
      body.measure.upperArm + body.measure.forearm + body.measure.hand;
    return (
      posture: Pick<IAutoMovieMotionHumanPosture, FramePosture>,
      prepareBones: IAutoMovieMotionHumanPerformanceAim.IFrame["prepareBones"],
    ): IAutoMovieMotionHumanPerformanceAim.IFrame => ({
      root: posture.root,
      yaw: posture.yaw,
      heights,
      range,
      body,
      prepareBones,
      ...(subject === undefined ? {} : { subject }),
    });
  }

  /*
   * The +Z forward direction at a heading in degrees about world +Y.
   */
  function heading(degrees: number): IAutoMovieVector3 {
    const yaw: number = (degrees * Math.PI) / 180;
    return { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) };
  }
}

/*
 * The alternatives of `FramePosture`'s site.
 */
type FramePosture = "root" | "yaw";
