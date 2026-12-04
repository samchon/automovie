import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineRigidCarrierSample,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanContactWindowSocketSelection,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { contactWindowSocket } from "../../../law/internal/contactWindowSocket";
import type { IPlaceRideFeetRetain } from "./IPlaceRideFeetRetain";
import type { IPlaceRideFeetRetained } from "./IPlaceRideFeetRetained";

/*
 * Change frames only when an astride entry actually carries the named
 * stirrup's plant. The displayed ankle and its bend keep their relative pose
 * in the stirrup, and the declared contact stays in the ankle's rest frame.
 * Parameter input: The entering foot, goal and support.
 * Returns: A material-relative foot reader when the mount owns the plant.
 */
export function placeRideFeetRetain(input: IPlaceRideFeetRetain): IPlaceRideFeetRetained | undefined {
  const { entry, foot, goal, support, side, id, start } = input;
  const prepareSite: IAutoMovieMotionHumanPropReader["prepareSite"] =
    support.prepareSite;
  if (
    entry.base.kind !== "seated" ||
    entry.base.seat?.astride !== true ||
    !foot.planted ||
    goal.on !== undefined ||
    goal.contact === undefined ||
    prepareSite === undefined ||
    !support.prop.affordances?.some(
      (a: IAutoMovieAffordance): boolean =>
        a.id === id && a.kind === "stirrup",
    )
  )
    return undefined;

  const bearing: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    entry.supports.find(
      (entry: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        entry.part === `${side}Foot` &&
        entry.kind === "plant" &&
        entry.support.kind === "prop" &&
        entry.support.subject === support.prop.subject &&
        entry.support.point === id &&
        retainedSocket(entry.socket) !== undefined,
    );
  if (bearing === undefined) return undefined;
  const site = prepareSite.call(support, id);
  const socket: IPlaceRideFeetRetained["socket"] = retainedSocket(bearing.socket)!;
  const contact: IAutoMovieVector3 =
    socket === "ball" ? goal.contact : socket;

  const local: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(site(start))({
      position: foot.ankle,
      rotation: foot.rotation,
    });
  const bend: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(foot.rotation),
    AutoMovieEngineVector3.subtract(goal.bend, foot.ankle),
  );
  return {
    side,
    id,
    socket,
    at(
      t: number,
      sample?: AutoMovieEngineRigidCarrierSample.IRead,
    ): IAutoMovieHumanLimbGoal {
      const part: IAutoMovieTransform | undefined = sample?.point(id);
      const ankle: IAutoMovieRigidTransform =
        AutoMovieEngineRigidTransform.prepareCompose(
          part === undefined
            ? site(t)
            : { position: part.translation, rotation: part.rotation },
        )(local);
      return {
        ...goal,
        point: ankle.position,
        rotation: ankle.rotation,
        contact,
        bend: AutoMovieEngineVector3.add(
          ankle.position,
          AutoMovieEngineQuaternion.rotateVector(ankle.rotation, bend),
        ),
        planted: true,
      };
    },
  };
}

/*
 * The foot point a stirrup holds: the ball by name or a point relative to the
 * ankle; any other sole socket is not held.
 */
function retainedSocket(
  socket: IAutoMovieMotionHumanContactWindow.Socket | undefined,
): IPlaceRideFeetRetained["socket"] | undefined {
  const selected:
    | IAutoMovieMotionHumanContactWindowSocketSelection
    | undefined = contactWindowSocket(socket);
  if (selected === undefined) return undefined;
  if (selected.type === "point") return selected.point;
  return selected.name === "ball" ? "ball" : undefined;
}
