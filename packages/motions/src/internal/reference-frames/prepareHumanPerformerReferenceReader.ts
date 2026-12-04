import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { HumanFrameDelay } from "../../authoring/internal/HumanFrameDelay";
import { preparePointHumanLink } from "../../authoring/internal/preparePointHumanLink";
import { readPosedBoneRigidFrame } from "./readPosedBoneRigidFrame";
import { readHumanBodySurfaceFrame } from "./readHumanBodySurfaceFrame";
import { prepareHumanBoneSurfaceFrame } from "./prepareHumanBoneSurfaceFrame";

/** Prepare the named performer's body and frame readers. */
export function prepareHumanPerformerReferenceReader(
  entity: string,
  performer: IAutoMovieMotionHumanPerformerReader,
  delay: HumanFrameDelay = 0,
): IAutoMovieMotionEntityReader {
  function earlier(t: number): number {
    return t - (typeof delay === "number" ? delay : delay(t));
  }
  function boneAt(
    name: AutoMovieHumanoidBone,
  ): (t: number) => IAutoMovieResolvedBone {
    const requested: readonly AutoMovieHumanoidBone[] = [name];
    const index: number = AutoMovieEngineBoneIndex[name];
    const bones: (t: number) => IAutoMovieResolvedBones =
      performer.prepareBones(requested);
    return (t: number): IAutoMovieResolvedBone =>
      bones(earlier(t))[index]!;
  }
  const about: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return {
    entity,
    root: (t: number): IAutoMovieRigidTransform => {
      const root: IAutoMovieMotionHumanActionContext.IRoot =
        performer.root(earlier(t));
      return { position: root.position, rotation: about(root.yaw) };
    },
    link: (link: string): ((t: number) => IAutoMovieRigidTransform) => {
      const bone: (t: number) => IAutoMovieResolvedBone = boneAt(
        link as AutoMovieHumanoidBone,
      );
      return (t: number): IAutoMovieRigidTransform => readPosedBoneRigidFrame(bone(t));
    },
    segment: (
      link: string,
      share: number,
      face: IAutoMovieMotionFrameTargetSegment["face"],
    ): ((t: number) => IAutoMovieRigidTransform) => {
      const point: IAutoMovieRigidTransform = preparePointHumanLink(
        performer.body,
        link as AutoMovieHumanoidBone,
      )(share, face);
      const bone: (t: number) => IAutoMovieResolvedBone = boneAt(
        link as AutoMovieHumanoidBone,
      );
      return (t: number): IAutoMovieRigidTransform =>
        AutoMovieEngineRigidTransform.prepareCompose(readPosedBoneRigidFrame(bone(t)))(point);
    },
    site: (site: string): ((t: number) => IAutoMovieRigidTransform) => {
      const frame: IAutoMovieHumanoidSurfaces.IFrame = readHumanBodySurfaceFrame(
        performer.body,
        site,
      );
      const surfaced: (
        bone: IAutoMovieResolvedBone,
      ) => IAutoMovieRigidTransform = prepareHumanBoneSurfaceFrame(frame);
      const bone: (t: number) => IAutoMovieResolvedBone = boneAt(
        frame.bone,
      );
      return (t: number): IAutoMovieRigidTransform => surfaced(bone(t));
    },
    rate: (): (() => null) => (): null => null,
    cycle: (): undefined => undefined,
    instant: (): undefined => undefined,
    claims: (): [] => [],
    restsThrough: (): boolean => false,
  };
}
