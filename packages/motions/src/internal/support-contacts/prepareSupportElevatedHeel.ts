import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSupport,
  IAutoMoviePose,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanFrameProp } from "../../internal/reference-frames/readHumanFrameProp";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";
import type { IHumanMaterialContactFace } from "../material-contact/geometry/IHumanMaterialContactFace";
import type {
  IHumanPreparedMaterialContactSite,
} from "../material-contact/site/IHumanPreparedMaterialContactSite";
import {
  prepareHumanMaterialContact,
} from "../material-contact/site/prepareHumanMaterialContact";
import { prepareHumanMaterialContactPoint } from "../material-contact/geometry/prepareHumanMaterialContactPoint";
import type { ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";
import type { ISupportContactStance } from "../../internal/support-contacts/ISupportContactStance";
import { supportContactOnFloor } from "../../internal/support-contacts/supportContactOnFloor";

/** Bind one retained heel and its fixed receiving face before fitting stances. */
export function prepareSupportElevatedHeel(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
  stances: readonly ISupportContactStance[],
  heel: ISupportContactPlaced,
  end: number,
): IElevatedHeel {
  const { identity, part, target } = heel;
  const ground: ISupportContactPlaced | undefined = stances[0]!.contacts.find(
    (contact) =>
      contact.part === (part === "leftFoot" ? "rightFoot" : "leftFoot") &&
      contact.kind === "bear" &&
      contact.socket === undefined &&
      contact.target === undefined,
  );
  if (
    (part !== "leftFoot" && part !== "rightFoot") ||
    heel.kind !== "bear" ||
    heel.step === true ||
    ground === undefined ||
    ground.step === true ||
    context.params.assist !== undefined ||
    stances.some(
      (stance) =>
        stance.free?.some(
          (released) => released === part || released === ground.part,
        ) === true ||
        stance.contacts.length !== 2 ||
        !stance.contacts.some((contact) => contact.identity === identity) ||
        !stance.contacts.some((contact) => contact.identity === ground.identity),
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stances.heel",
      value: part,
      reason: "an elevated heel needs the same heel and opposite floor foot throughout the stances",
      fix: "keep the elevated heel and the opposite floor foot in every stance",
    });
  function refuseFace(reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "stances.heel",
      value: target,
      reason,
      fix: "name a rigid stationary prop's finite face with an elevated origin inside the outline",
    });
  }
  if (target === undefined || target === "on" || target.kind !== "prop")
    return refuseFace("an elevated heel needs a named material face");
  const reader: IAutoMovieMotionHumanPropReader | undefined =
    readHumanFrameProp(context, target.subject);
  if (
    reader?.prop.fixed !== true ||
    reader.prop.soft !== undefined ||
    reader.restsThrough?.(context.offset + end) !== true
  )
    return refuseFace("the heel's prop must be a rigid fixture proven stationary through the hold");
  const site: IHumanPreparedMaterialContactSite | undefined =
    prepareHumanMaterialContact(reader, target.point)(context.offset);
  if (site === undefined)
    return refuseFace("the heel's target has no finite face");
  const face: IHumanMaterialContactFace = site.opening();
  const point: IAutoMovieVector3 = face.frame.position;
  const onFace: ReturnType<typeof prepareHumanMaterialContactPoint> =
    prepareHumanMaterialContactPoint(face);
  if (
    supportContactOnFloor(point) ||
    AutoMovieEngineMath.prepareConvexHull2D()(face.outline).length < 3 ||
    onFace(point) === undefined
  )
    return refuseFace("the heel's face origin must be elevated and lie on its finite outline");
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    face.frame.rotation,
    HUMAN_MATERIAL_CONTACT_NORMAL,
  );
  const { body }: typeof context = context;
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    part === "leftFoot"
      ? body.surfaces.sockets.heelLeft
      : body.surfaces.sockets.heelRight;
  const index: number = AutoMovieEngineBoneIndex[socket.bone];
  const bones: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones([socket.bone]);
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
    socket,
  );
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const opposed: number = -Math.cos(
    AutoMovieEngineFilmTolerance.SITE_ATTITUDE *
      AutoMovieEngineQuaternion.DEG2RAD,
  );
  return {
    identity,
    aim: { point, normal },
    check(posture): void {
      const pose: IAutoMoviePose =
        posture === undefined ? context.entry.pose : display(posture);
      const shown: IAutoMovieHumanoidSurfaces.IPlaceResult =
        place(bones.map(pose)[index]!);
      const gap: number = AutoMovieEngineVector3.distance(shown.point, point);
      const alignment: number = AutoMovieEngineVector3.dot(shown.normal, normal);
      if (
        gap > AutoMovieEngineFilmTolerance.SITE ||
        alignment > opposed ||
        onFace(shown.point) === undefined
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "stances.heel",
          value: { part, gap, alignment },
          reason: `the displayed heel misses the station or fails to face its surface (${gap} m, normal dot ${alignment})`,
          fix: "stage the fixed face where the heel can reach it and oppose its normal",
        });
    },
  };
}

interface IElevatedHeel {
  identity: number;
  aim: IAutoMovieMotionHumanPerformanceAim.IResult;
  /** Check a fitted posture, or the displayed entry when omitted. */
  check(posture?: IAutoMovieMotionHumanPosture): void;
}
