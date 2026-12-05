import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The partner's waist a hand holds, on the partner's displayed body.
 * Parameter partner: The partner held.
 * Parameter region: The side of the pelvis held.
 * Returns: The region's surface point at a film second, world metres.
 */
export function prepareHumanBoardHandoverWaist(
  partner: IAutoMovieMotionHumanPerformerReader,
  region: AutoMovieHumanoidRegion,
): (t: number) => IAutoMovieVector3 {
  const frame: IAutoMovieHumanoidSurfaces.IFrame =
    partner.body.surfaces.regions[region];
  const bone: number = AutoMovieEngineBoneIndex[frame.bone];
  const wanted: readonly AutoMovieHumanoidBone[] = [frame.bone];
  const bones = partner.prepareBones(wanted);
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
    frame,
  );
  return (t: number): IAutoMovieVector3 =>
    place(bones(t)[bone]!).point;
}
