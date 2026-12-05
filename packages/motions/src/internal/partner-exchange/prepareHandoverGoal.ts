import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHandover,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IHandoverGoal } from "./IHandoverGoal";
import { HumanGraspTarget } from "../grasp-target/HumanGraspTarget";
import { prepareHumanGraspSpan } from "../grasp/prepareHumanGraspSpan";
import { prepareHandshakeArm } from "./prepareHandshakeArm";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";

/**
 * The mutual goal's inputs from both partners as they stand.
 * Parameter exchange: The object's middle's height as a share of the partners'
 * mean sternum height (`HANDOVER_EXCHANGE_HEIGHT_RATIO`).
 * Returns: From both partners' bodies and acting sides, then from the
 * partners as they stand, the prop, its frame and the receiving grip, the
 * height and both arms.
 */
export function prepareHandoverGoal(
  exchange: number,
): (
  giver: Pick<IAutoMovieMotionHumanHandover.IPerson, PersonBody>,
  receiver: Pick<IAutoMovieMotionHumanHandover.IPerson, PersonBody>,
) => (input: Pick<IAutoMovieMotionHumanHandover.IInput, GoalInput>) => IHandoverGoal {
  const span: ReturnType<typeof prepareHumanGraspSpan> = prepareHumanGraspSpan(
    { x: 0, y: 1, z: 0 },
  );
  return (
    giver: Pick<IAutoMovieMotionHumanHandover.IPerson, PersonBody>,
    receiver: Pick<IAutoMovieMotionHumanHandover.IPerson, PersonBody>,
  ) => {
    const giverArm: ReturnType<typeof prepareHandshakeArm> =
      prepareHandshakeArm(giver.body, giver.side);
    const receiverArm: ReturnType<typeof prepareHandshakeArm> =
      prepareHandshakeArm(receiver.body, receiver.side);
    const giverSternum: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      giver.body.surfaces.regions.sternum,
    );
    const receiverSternum: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      receiver.body.surfaces.regions.sternum,
    );
    const giverPalm: ReturnType<typeof humanHandPrepareFrame> =
      humanHandPrepareFrame(giver.body, giver.side, "palm");
    return (
      input: Pick<IAutoMovieMotionHumanHandover.IInput, GoalInput>,
    ): IHandoverGoal => {
      const atStart: IAutoMovieMotionHumanGrasp.ITarget = HumanGraspTarget(
      input.prop,
      input.handle,
    ).at(input.frame);
      const [bottom, top]: readonly [number, number] = span(
        atStart.colliders,
      );
    // An object offered by a hook grip hangs from the hooked fingers (a
    // tote by its strap, Napier 1956's hook grip, which carries a hanging
    // load): the hands meet at the exchange height and the object hangs
    // below them. Any other is handed with its middle there.
      const exchanged: number =
      (exchange *
        (giverSternum(
          input.giver.bones[
            AutoMovieEngineBoneIndex[giver.body.surfaces.regions.sternum.bone]
          ]!,
        ).point.y +
          receiverSternum(
            input.receiver.bones[
              AutoMovieEngineBoneIndex[
                receiver.body.surfaces.regions.sternum.bone
              ]
            ]!,
          ).point.y)) /
      2;
    // The receiver's palm comes to the receiving grip, but the giver's holds
    // the prop elsewhere and goes with it, the prop offered unturned
    // (`planHumanHandover` moves the giver's hand by the grip's shift). So
    // the giver's reach bounds that palm, a fixed offset from the grip: the
    // mutual goal reads the giver's shoulder moved back by it.
      const held: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        giverPalm(input.giver.bones).point,
        atStart.point,
      );
      return {
      height:
        atStart.grip === "hook"
          ? exchanged
          : exchanged - ((bottom + top) / 2 - atStart.point.y),
      a: giverArm(
        AutoMovieEngineVector3.subtract(
          input.giver.bones[
            AutoMovieEngineBoneIndex[`${input.giver.side}UpperArm`]
          ]!.worldPosition,
          held,
        ),
      ),
      b: receiverArm(
        input.receiver.bones[
          AutoMovieEngineBoneIndex[`${input.receiver.side}UpperArm`]
        ]!.worldPosition,
      ),
    };
    };
  };
}

/**
 * The alternatives of `GoalInput`'s site.
 */
type GoalInput = "giver" | "receiver" | "prop" | "frame" | "handle";

/**
 * What the arm of a partner is prepared from.
 */
type PersonBody = "body" | "side";
