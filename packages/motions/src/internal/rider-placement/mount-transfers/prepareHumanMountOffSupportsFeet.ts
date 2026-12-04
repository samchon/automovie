import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindowSocketSelection,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";
import { contactWindowSocket } from "../../../law/internal/contactWindowSocket";
import { prepareHumanFootOffset } from "../../../posture/internal/prepareHumanFootOffset";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../../../posture/internal/prepareReadHumanLimbSeed";
import type { IHumanMountOffSupportsContactFoot } from "./IHumanMountOffSupportsContactFoot";
import type { IHumanMountOffSupportsFrame } from "./IHumanMountOffSupportsFrame";
import { prepareHumanMountOffSupportsMaterial } from "./prepareHumanMountOffSupportsMaterial";
import { prepareHumanMountOffSupportsFoot } from "./prepareHumanMountOffSupportsFoot";

/*
 * Prepare a named entry plant from its displayed ankle and knee. The raw
 * goal supplies the material ball socket, and the displayed joints supply
 * the branch the solver actually chose.
 */
export function prepareHumanMountOffSupportsFeet(
  context: IHumanMountOffSupportsContext,
  off: (side: AutoMovieHumanSide) => number,
): Partial<Record<AutoMovieHumanSide, IHumanMountOffSupportsContactFoot>> {
  const { body, entry, offset: start }: IHumanMountOffSupportsContext = context;
  const held: IAutoMovieMotionHumanEntryState.ISupport[] = [];
  const requested: AutoMovieHumanoidBone[] = [];
  for (const side of ["left", "right"] as const) {
    const bearing: IAutoMovieMotionHumanEntryState.ISupport | undefined =
      entry.supports.find(
        (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean => {
          if (
            contact.part !== `${side}Foot` ||
            contact.kind !== "plant" ||
            contact.support.kind !== "prop" ||
            contact.support.point === undefined
          )
            return false;
          const socket:
            | IAutoMovieMotionHumanContactWindowSocketSelection
            | undefined = contactWindowSocket(contact.socket);
          return (
            (socket?.type === "named" && socket.name === "ball") ||
            socket?.type === "point"
          );
        },
      );
    if (bearing === undefined || !entry.feet[side].planted) continue;
    held.push(bearing);
    // Each side is visited once, so its lower leg is requested once.
    requested.push(side === "left" ? "leftLowerLeg" : "rightLowerLeg");
  }
  const out: Partial<Record<AutoMovieHumanSide, IHumanMountOffSupportsContactFoot>> = {};
  if (requested.length === 0) return out;
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    body,
    requested,
  )(entry.pose);
  for (const bearing of held) {
    if (bearing.support.kind !== "prop") continue;
    const prop: ReturnType<IHumanMountOffSupportsContext["prop"]> = context.prop(
      bearing.support.subject,
    );
    const name: string | undefined = bearing.support.point;
    const socket:
      | IAutoMovieMotionHumanContactWindowSocketSelection
      | undefined = contactWindowSocket(bearing.socket);
    if (
      socket?.type === "point" &&
      !prop.prop.affordances?.some(
        (site) => site.id === name && site.kind === "stirrup",
      )
    )
      continue;
    const side: AutoMovieHumanSide =
      bearing.part === "leftFoot" ? "left" : "right";
    const displayed: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
    const knee: IAutoMovieResolvedBone | undefined =
      bones[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftLowerLeg
          : AutoMovieEngineBoneIndex.rightLowerLeg
      ];
    if (knee === undefined) continue;
    const frame: IHumanMountOffSupportsFrame | undefined = prepareHumanMountOffSupportsMaterial(
      prop,
      name,
      start,
      off(side),
      {
        position: displayed.ankle,
        rotation: displayed.rotation,
      },
    );
    if (frame === undefined) continue;
    const limb: "leftLeg" | "rightLeg" =
      side === "left" ? "leftLeg" : "rightLeg";
    const seed: IAutoMovieSwivelSeed | null = prepareReadHumanLimbSeed(
      body,
      limb,
    )(entry.pose);
    out[side] = {
      ...prepareHumanMountOffSupportsFoot(
        {
          point: displayed.ankle,
          rotation: displayed.rotation,
          bend: knee.worldPosition,
          contact:
            socket?.type === "point"
              ? socket.point
              : (entry.posture.limbs[limb]?.contact ??
                prepareHumanFootOffset(body, side, "ball")()),
          planted: true,
          ...(seed === null ? {} : { seed }),
        },
        frame,
      ),
      contact: bearing,
    };
  }
  return out;
}

/*
 * The source pose and named material readers of the dismount.
 */
type IHumanMountOffSupportsContext = Pick<
  IAutoMovieMotionHumanActionContext,
  "body" | "entry" | "prop" | "offset"
>;
