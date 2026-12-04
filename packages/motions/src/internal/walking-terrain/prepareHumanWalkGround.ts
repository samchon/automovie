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
import { HUMAN_FOOT_SOCKETS } from "../../posture/internal/HUMAN_FOOT_SOCKETS";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import type { IHumanWalkPrint } from "../../compose/locomotion/IHumanWalkPrint";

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
 *   rest on the supplied terrain, or the terrain cannot report a height.
 */
export function prepareHumanWalkGround(
  context: IAutoMovieMotionHumanActionContext,
  ground: IAutoMovieMotionGround,
): IWalkGround {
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
    const y: number = support.height(x, z);
    if (!Number.isFinite(y))
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "ground",
        value: y,
        reason: "the terrain gives no finite height under the walk",
        fix: "provide ground heights along the route and under both soles",
      });
    return y;
  }
  function prepareSide(side: AutoMovieHumanSide): IWalkGroundFoot {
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
        if (!fit.success || fit.value.slips)
          throw new AutoMovieMotionHumanRefusal({
            kind: "affordance",
            axis: "ground",
            value: fit.success ? fit.value.demand : fit.value,
            reason: fit.success
              ? `the ${side} sole would slip on that grade`
              : `the ${side} sole does not have a holding print (${fit.type})`,
            fix: fit.success
              ? "give the route a firm patch for each footfall"
              : fit.fix,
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

interface IWalkGroundFoot {
  place(
    near: IAutoMovieVector3,
    yaw: number,
  ): Omit<IHumanWalkPrint, "side" | "yaw">;
}

interface IWalkGround extends Record<AutoMovieHumanSide, IWalkGroundFoot> {
  height(point: IAutoMovieVector3): number;
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
