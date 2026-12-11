import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IScreen } from "./IScreen";
import type { ISwipe } from "./ISwipe";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../../human-refusal-diagnostics/HumanMotionBound";

/**
 * Resolve the fixed glass and finite width shares as world geometry.
 *
 * Adapted from AutoMovie 71aba3973e5eb28a08f51cc04124f530377faa1c,
 * `packages/motions/src/everyday/internal/swipeTouchscreenScreen.ts`.
 */
export function prepareScreen(
  context: IAutoMovieMotionHumanActionContext,
  props: ISwipe,
): IScreen {
  const from: number = HumanMotionBound.within(
    "from",
    props.from,
    -0.5,
    0.5,
  );
  const to: number = HumanMotionBound.within(
    "to",
    props.to,
    -0.5,
    0.5,
  );
  const { entity, site }: ISwipe["screen"] = props.screen;
  const read: IAutoMovieMotionHumanPropReader = context.prop(entity);
  const screen: IAutoMovieAffordance | undefined = read.prop.affordances?.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === site,
  );
  if (
    screen?.kind !== "surface" ||
    screen.width === undefined ||
    screen.width <= 0 ||
    screen.rides !== undefined ||
    screen.frame.scale.x !== 1 ||
    screen.frame.scale.y !== 1 ||
    screen.frame.scale.z !== 1 ||
    read.prop.fixed !== true ||
    read.prop.motion !== undefined ||
    read.prop.soft !== undefined ||
    read.prop.worn !== undefined ||
    read.prop.mounted !== undefined
  )
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "screen",
      value: `${entity}.${site}`,
      reason: "the swipe needs an unscaled surface with positive width on a stationary rigid fixture",
      fix: "stage a fixed prop with a unit-scale surface affordance and width",
    });
  const first: number = from * screen.width;
  const last: number = to * screen.width;
  const distance: number = HumanMotionBound.above(
    "swipe distance",
    Math.abs(last - first),
    0,
    "m",
  );
  const frame: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(
      read.frame(context.offset + props.start),
    )({ position: screen.frame.translation, rotation: screen.frame.rotation });
  const at: (p: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.preparePoint(frame);
  return {
    first: at({ x: first, y: 0, z: 0 }),
    last: at({ x: last, y: 0, z: 0 }),
    distance,
    inward: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: -1,
      z: 0,
    }),
    forward: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: 0,
      z: 1,
    }),
  };
}
