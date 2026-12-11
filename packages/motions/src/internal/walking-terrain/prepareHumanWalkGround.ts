import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionFoothold,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionGround,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FOOT_SOCKETS } from "../foot-support/HUMAN_FOOT_SOCKETS";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { UP } from "../reference-frames/UP";
import type { IHumanWalkPrint } from "../walk-footprints/IHumanWalkPrint";
import type { IHumanWalkGround } from "./IHumanWalkGround";
import type { IHumanWalkGroundFoot } from "./IHumanWalkGroundFoot";

/**
 * Bind the walk's sole samples and admit each print against the terrain.
 * The engine owns sole alignment and support admission, following the
 * hit-normal ankle target in ozz-animation's `samples/foot_ik` at 744eb9d.
 * The displayed ankle is kept for entry and shifted from the admitted sole
 * position along its support normal for each new print.
 *
 * @param context The displayed entry and canonical foot geometry.
 * @param ground The terrain to read during preparation.
 * @returns The height and fitted footprint readers.
 * @throws {AutoMovieMotionHumanRefusal} When the entry or a new print cannot
 *   rest on the supplied terrain.
 */
export function prepareHumanWalkGround(
  context: IAutoMovieMotionHumanActionContext,
  ground: IAutoMovieMotionGround,
): IHumanWalkGround {
  const support: IAutoMovieMotionGround =
    ground.sample === undefined && ground.normal === undefined
      ? {
          height: (x: number, z: number): number => ground.height(x, z),
          normal: (): IAutoMovieVector3 => UP,
          ...(ground.friction === undefined
            ? {}
            : {
                friction: (x: number, z: number): number => ground.friction!(x, z),
              }),
        }
      : ground;
  function height({ x, z }: IAutoMovieVector3): number {
    return support.height(x, z);
  }
  function prepareSide(side: AutoMovieHumanSide): IHumanWalkGroundFoot {
    const { body, entry }: IAutoMovieMotionHumanActionContext = context;
    const { ankle, rotation, planted } = entry.feet[side];
    if (!planted)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "ground",
        value: side,
        reason: `the ${side} foot is not planted at terrain entry`,
        fix: "enter standing with both feet on the supplied ground",
      });
    const depth: number = -prepareHumanFootOffset(body, side, "sole")().y;
    const sole: readonly IAutoMovieVector3[] = HUMAN_FOOT_SOCKETS.map(
      (socket): IAutoMovieVector3 => {
        const offset: IAutoMovieVector3 = prepareHumanFootOffset(body, side, socket)();
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          ankle,
          AutoMovieEngineQuaternion.rotateVector(rotation, offset),
        );
        const gap: number = point.y - height(point);
        if (
          gap < -AutoMovieEngineFilmTolerance.RIGID ||
          gap > AutoMovieEngineFilmTolerance.SITE
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "base",
            axis: "ground",
            value: gap,
            reason: `the displayed ${side} sole does not rest on the supplied ground`,
            fix: "match the entry stance to the terrain before walking",
          });
        return { ...offset, y: offset.y + depth };
      },
    );
    return {
      place(near, yaw): Omit<IHumanWalkPrint, "side" | "yaw"> {
        const fit: ReturnType<typeof AutoMovieEngineMotionFoothold.find> =
          AutoMovieEngineMotionFoothold.find({
            near,
            heading: yaw,
            sole,
            ground: support,
            radius: 0,
          });
        if (!fit.success) {
          const finding = fit.errors[0]!;
          throw new AutoMovieMotionHumanRefusal({
            kind: "affordance",
            axis: "ground",
            value: finding.value,
            reason: `the ${side} sole does not have a holding print (${finding.cause})`,
            feasible: finding.feasible,
            fix: finding.fix,
          });
        }
        if (fit.value.slips)
          throw new AutoMovieMotionHumanRefusal({
            kind: "affordance",
            axis: "ground",
            value: fit.value.demand,
            reason: `the ${side} sole would slip on that grade`,
            fix: "give the route a firm patch for each footfall",
          });
        const { position: contact, normal, rotation } = fit.value;
        // A horizontal fit keeps the current ankle datum and heading exactly.
        if (normal.x === 0 && normal.z === 0)
          return { ankle: { ...near, y: near.y + contact.y }, contact };
        return {
          ankle: AutoMovieEngineVector3.addScaled(contact, normal, depth),
          rotation,
          contact,
        };
      },
    };
  }
  return { height, left: prepareSide("left"), right: prepareSide("right") };
}
