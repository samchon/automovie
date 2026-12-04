import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionFrame,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanFrameBefore } from "../../authoring/internal/HumanFrameBefore";
import type { HumanFrameDelay } from "../../authoring/internal/HumanFrameDelay";
import type { HumanPostureAt } from "../../authoring/internal/HumanPostureAt";
import { humanFrameScope } from "../../authoring/internal/humanFrameScope";
import { prepareFirstHumanBinding } from "../../authoring/internal/prepareFirstHumanBinding";
import { prepareHumanFramePosture } from "./prepareHumanFramePosture";
import { preparePointHumanLink } from "../../authoring/internal/preparePointHumanLink";
import { readHumanFramePerformer as performerOf } from "./readHumanFramePerformer";

/**
 * The entities an action context sees, as the engine's frame reader takes them
 * (`IAutoMovieMotionEntityReader.IScope`): the acting performer, read on its
 * own posture so far, and every other performer and prop through the context's
 * readers. Reads take film seconds, as every entity reader does.
 *
 * The acting performer's posture at an action second is the `before` reader's,
 * else the carrier's for an overlay, else the entry posture held still. Its
 * frame leaves can take the posture reader from the timed input. The carrier
 * supplies its root sample when it carries the actor's posture. Other rates
 * are differentiated centrally by the engine.
 * Parameter context: The occurrence's context.
 * Returns: The scope on a posture so far.
 */
export function prepareHumanFrameScope(
  context: IAutoMovieMotionHumanActionContext,
  delay: HumanFrameDelay = 0,
): (before?: HumanFrameBefore) => HumanFrameScope {
  return (before?: HumanFrameBefore): HumanFrameScope => {
    const actor: () => HumanFrameEntityReader =
      prepareFirstHumanBinding(() => acting(context, before));
    return {
      actor: context.subject,
      reader: (entity: string): HumanFrameEntityReader =>
        entity === context.subject ? actor() : other(context, entity, delay),
    };
  };
}

type HumanFrameScope = AutoMovieEngineMotionFrame.IScope<HumanPostureAt>;

type HumanFrameEntityReader = AutoMovieEngineMotionFrame.IReader<HumanPostureAt>;

/*
 * The acting performer's reader on its posture so far: the `before` reader's,
 * else the carrier's for an overlay, else the entry posture held still.
 */
function acting(
  context: IAutoMovieMotionHumanActionContext,
  before: HumanFrameBefore | undefined,
): HumanFrameEntityReader {
  const body: IAutoMovieMotionHumanBody = context.body;
  const offset: number = context.offset;
  const carrier: IAutoMovieMotionHumanActionContext.ICarrier | undefined =
    before === undefined ? context.carrier : undefined;
  const read = prepareHumanFramePosture(context, before);
  const rests: boolean = before === undefined && carrier === undefined;
  function posture(
    film: number,
    input?: HumanPostureAt,
  ): IAutoMovieMotionHumanPosture {
    return read(film - offset, input);
  }
  return {
    entity: context.subject,
    root: (film: number, input?: HumanPostureAt): IAutoMovieRigidTransform =>
      humanFrameScope.root(posture(film, input)),
    link: (link: string): ReturnType<HumanFrameEntityReader["link"]> => {
      const read: (
        posture: IAutoMovieMotionHumanPosture,
      ) => IAutoMovieRigidTransform = humanFrameScope.prepareLink(
        body,
        link as AutoMovieHumanoidBone,
      );
      return (film: number, input?: HumanPostureAt): IAutoMovieRigidTransform =>
        read(posture(film, input));
    },
    segment: (
      link: string,
      share: number,
      face: IAutoMovieMotionFrameTargetSegment["face"],
    ): ReturnType<HumanFrameEntityReader["segment"]> => {
      const read: (
        posture: IAutoMovieMotionHumanPosture,
      ) => IAutoMovieRigidTransform = humanFrameScope.prepareLink(
        body,
        link as AutoMovieHumanoidBone,
      );
      const point: IAutoMovieRigidTransform = preparePointHumanLink(
        body,
        link as AutoMovieHumanoidBone,
      )(share, face);
      return (film: number, input?: HumanPostureAt): IAutoMovieRigidTransform =>
        AutoMovieEngineRigidTransform.prepareCompose(
          read(posture(film, input)),
        )(point);
    },
    site: (site: string): ReturnType<HumanFrameEntityReader["site"]> => {
      const read: (
        posture: IAutoMovieMotionHumanPosture,
      ) => IAutoMovieRigidTransform = humanFrameScope.prepareSite(body, site);
      return (film: number, input?: HumanPostureAt): IAutoMovieRigidTransform =>
        read(posture(film, input));
    },
    rate: (
      target: IAutoMovieMotionEntityReader.ITarget,
    ): ReturnType<HumanFrameEntityReader["rate"]> =>
      target.type === "root" && carrier !== undefined
        ? (film: number): IAutoMovieMotionFrameSample =>
            carrier.frame(film - offset)
        : (): null => null,
    cycle: (): undefined => undefined,
    instant: (): undefined => undefined,
    claims: (): [] => [],
    restsThrough: (): boolean => rests,
  };
}

/*
 * Another performer's or a prop's reader. A subject the context knows as a
 * performer is read as one; any other is read as a prop, whose reader refuses
 * a subject the performance does not place.
 */
function other(
  context: IAutoMovieMotionHumanActionContext,
  entity: string,
  delay: HumanFrameDelay,
): IAutoMovieMotionEntityReader {
  const performer: IAutoMovieMotionHumanPerformerReader | undefined =
    performerOf(context, entity);
  if (performer !== undefined)
    return humanFrameScope.performer(entity, performer, delay);
  const prop: IAutoMovieMotionHumanPropReader = context.prop(entity);
  return {
    entity,
    root: (t: number): IAutoMovieRigidTransform => prop.frame(t),
    link: (link: string): never => {
      throw new Error(`The prop ${entity} has no rig link ${link} to read`);
    },
    site: (site: string): ((t: number) => IAutoMovieRigidTransform) => {
      const own: ((t: number) => IAutoMovieRigidTransform) | undefined =
        prop.prepareSite?.(site);
      if (own !== undefined)
        return (t: number): IAutoMovieRigidTransform => own(t);
      // A prop placed without a site reader is rigid: its declared
      // affordance's frame rides its displayed frame.
      const declared: IAutoMovieAffordance | undefined =
        prop.prop.affordances?.find(
          (a: IAutoMovieAffordance): boolean => a.id === site,
        );
      if (declared === undefined) {
        const point: IAutoMovieVector3 | undefined = prop.prop.points[site]?.point;
        if (point === undefined)
          throw new Error(`The prop ${entity} reads no site ${site}`);
        return (t: number): IAutoMovieRigidTransform => {
          const frame: IAutoMovieRigidTransform = prop.frame(t);
          return {
            position: AutoMovieEngineRigidTransform.preparePoint(frame)(point),
            rotation: AutoMovieEngineQuaternion.normalize(frame.rotation),
          };
        };
      }
      return (t: number): IAutoMovieRigidTransform => {
        const frame: IAutoMovieRigidTransform = prop.frame(t);
        return {
          position: AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(
              frame.rotation,
              declared.frame.translation,
            ),
          ),
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              frame.rotation,
              declared.frame.rotation,
            ),
          ),
        };
      };
    },
    segment: (link: string): never => {
      throw new Error(`The prop ${entity} has no rig link ${link} to read`);
    },
    rate: (): (() => null) => (): null => null,
    cycle: (): undefined => undefined,
    instant: (): undefined => undefined,
    claims: (): [] => [],
    restsThrough: (t: number): boolean => prop.restsThrough?.(t) ?? false,
  };
}
