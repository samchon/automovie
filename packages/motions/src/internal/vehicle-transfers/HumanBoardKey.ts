import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBoard,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSeated,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanTrunkRegion } from "../trunk-pose/prepareHumanTrunkRegion";
import type { HumanMountedFrame, IHumanMountedFrameReader } from "../rider-placement/equestrian/HumanMountedFrame";
import { prepareHangMountedLeg } from "../rider-placement/equestrian/prepareHangMountedLeg";
import type { IHumanBoardKeyKey } from "./IHumanBoardKeyKey";
import { BACKS as SIT_PLACE_BACKS } from "./sit-place/BACKS";
import { prepareRoot as seatedPrepareRoot } from "../seated-placement/seated/prepareRoot";
import { point as seatedPoint } from "../seated-placement/seated/point";

/*
 * A boarding's seated key in the seat's frame: upright and astride with the
 * legs hanging (`hangMountedLeg`), seated on the seat's declared depth, and,
 * for a passenger boarding behind a partner, set back along the seat's forward
 * axis until the front of the pelvis meets the partner's seat region as the
 * partner is displayed at the landing.
 * Parameter context: The boarding's context.
 * Parameter support: The carrier's reader.
 * Parameter carrier: The seat contact's moving frame.
 * Parameter from: The entry posture in the seat's frame.
 * Parameter flight: The flight's length, seconds.
 * Returns: The seat, the pillion's set-back and the key.
 */
export function HumanBoardKey(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBoard>,
  support: IAutoMovieMotionHumanPropReader,
  carrier: IHumanMountedFrameReader,
  from: IAutoMovieMotionHumanPosture,
  flight: number,
): IHumanBoardKeyKey {
  // The seated key, upright and astride with the legs hanging, in the seat's frame.
  const declared: IAutoMovieAffordance | undefined =
    support.prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === context.params.seat,
    );
  const seat: IAutoMovieMotionHumanSeated.ISeat = {
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    astride: true,
    ...(declared?.depth === undefined ? {} : { depth: declared.depth }),
  };
  const upright: (typeof SIT_PLACE_BACKS)["upright"] = SIT_PLACE_BACKS.upright;
  const rootOf: ReturnType<typeof seatedPrepareRoot> = seatedPrepareRoot(
    context.body,
  );
  function sat(at: IAutoMovieVector3): IAutoMovieMotionHumanPosture {
    return {
      ...from,
      root: rootOf(seatedPoint(context.body, { ...seat, at }), {
        yaw: 0,
        pitch: upright.pitch,
        roll: 0,
      }),
      yaw: 0,
      pitch: upright.pitch,
      roll: 0,
      joints: { ...upright.joints },
      limbs: {},
    };
  }
  // A passenger boarding behind a partner (a pillion) sits directly behind
  // them, the front of the pelvis against the partner's seat, along the
  // seat's own forward axis: the bodies' own surfaces place it, not the
  // seat's point alone, so the hands reach the partner's waist on bent
  // elbows.
  const behind: IAutoMovieVector3 = ((): IAutoMovieVector3 => {
    const partner: string | undefined = context.params.hand?.partner;
    if (partner === undefined) return { x: 0, y: 0, z: 0 };
    const other: IAutoMovieMotionHumanPerformerReader =
      context.performer(partner);
    const landing: IAutoMovieRigidTransform = carrier(context.offset + flight);
    const frame: IAutoMovieHumanoidSurfaces.IFrame =
      other.body.surfaces.regions.seat;
    const back: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(landing.rotation),
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          frame,
        )(
          other.prepareBones([frame.bone])(context.offset + flight)[
            AutoMovieEngineBoneIndex[frame.bone]
          ]!,
        ).point,
        landing.position,
      ),
    );
    const front: IAutoMovieVector3 = prepareHumanTrunkRegion({
      body: context.body,
      region: "groin",
    })(sat({ x: 0, y: 0, z: 0 })).point;
    return { x: 0, y: 0, z: back.z - front.z };
  })();
  const sitting: IAutoMovieMotionHumanPosture = sat(behind);
  const key: IAutoMovieMotionHumanPosture = {
    ...sitting,
    limbs: {
      leftLeg: prepareHangMountedLeg(context.body, "left")(sitting),
      rightLeg: prepareHangMountedLeg(context.body, "right")(sitting),
    },
  };
  return { seat, behind, key };
}

export type { IHumanBoardKeyKey } from "./IHumanBoardKeyKey";
