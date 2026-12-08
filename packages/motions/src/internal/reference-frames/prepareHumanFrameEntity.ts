import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import type { IEntityStage } from "./IEntityStage";
import type { IHumanFrameSolves } from "./IHumanFrameSolves";
import { prepareAimedFrameTarget } from "./prepareAimedFrameTarget";
import { prepareBetweenFrameTarget } from "./prepareBetweenFrameTarget";
import { prepareHumanFramePlace } from "./prepareHumanFramePlace";
import { prepareMirrorFrameTarget } from "./prepareMirrorFrameTarget";
import { prepareOffsetFrameTarget } from "./prepareOffsetFrameTarget";
import { prepareStillFrameTarget } from "./prepareStillFrameTarget";
import { prepareSurfacePatchAim } from "./prepareSurfacePatchAim";
import { prepareSurfacePatchFrameTarget } from "./prepareSurfacePatchFrameTarget";
import { prepareTurnFrameTarget } from "./prepareTurnFrameTarget";
import { prepareWornFrameTarget } from "./prepareWornFrameTarget";
import { readHeldFrameTarget } from "./readHeldFrameTarget";
import { readRingFrameTargetOffset } from "./readRingFrameTargetOffset";

/**
 * A frame target as one the engine reads at a film second: a place, a surface,
 * a held prop and a worn prop resolved, an offset's base and a mirror's two
 * frames resolved in turn.
 */
export function prepareHumanFrameEntity(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  solves: IHumanFrameSolves,
): IEntityStage {
  switch (target.type) {
    case "world":
    case "root":
    case "site":
    case "link":
    case "segment":
      return prepareStillFrameTarget(target);
    case "offset": {
      const of: IEntityStage = prepareHumanFrameEntity(
        context,
        target.of,
        solves.of!,
      );
      return prepareOffsetFrameTarget(target, of);
    }
    case "surfacePatch": {
      const of: IEntityStage =
        "kind" in target.of
          ? prepareSurfacePatchAim(context, target.of)
          : prepareHumanFrameEntity(context, target.of, solves.of!);
      const placement = target.placement;
      const toward: IEntityStage | undefined =
        placement.type === "nearest"
          ? prepareHumanFrameEntity(context, placement.toward, solves.toward!)
          : undefined;
      return prepareSurfacePatchFrameTarget(placement, of, toward);
    }
    case "mirror": {
      const of: IEntityStage = prepareHumanFrameEntity(
        context,
        target.of,
        solves.of!,
      );
      const plane: IEntityStage = prepareHumanFrameEntity(
        context,
        target.plane,
        solves.plane!,
      );
      return prepareMirrorFrameTarget(target, of, plane);
    }
    case "turn": {
      const of: IEntityStage = prepareHumanFrameEntity(
        context,
        target.of,
        solves.of!,
      );
      const from: IEntityStage = prepareHumanFrameEntity(
        context,
        target.from,
        solves.from!,
      );
      const to: IEntityStage = prepareHumanFrameEntity(
        context,
        target.to,
        solves.to!,
      );
      return prepareTurnFrameTarget(target, of, from, to);
    }
    case "ring": {
      return prepareHumanFrameEntity(
        context,
        readRingFrameTargetOffset(context, target),
        solves,
      );
    }
    case "between": {
      const share: number = AutoMovieMotionHumanRefusal.Bound.within(
        "target.share",
        target.share ?? 0.5,
        0,
        1,
      );
      const a: IEntityStage = prepareHumanFrameEntity(
        context,
        target.a,
        solves.a!,
      );
      const b: IEntityStage = prepareHumanFrameEntity(
        context,
        target.b,
        solves.b!,
      );
      return prepareBetweenFrameTarget(context.subject, target, share, a, b);
    }
    case "aimed": {
      const at: IEntityStage = prepareHumanFrameEntity(
        context,
        target.at,
        solves.at!,
      );
      const toward: IEntityStage = prepareHumanFrameEntity(
        context,
        target.toward,
        solves.toward!,
      );
      const roll: IEntityStage = prepareHumanFrameEntity(
        context,
        target.roll,
        solves.roll!,
      );
      return prepareAimedFrameTarget(target, at, toward, roll);
    }
    case "place":
      return prepareHumanFramePlace(context, target, solves);
    case "surface":
      // The ground plane under the point, its +Y up. A deck or terrain a
      // support declares joins with the support reader.
      return prepareStillFrameTarget({
        type: "world",
        transform: {
          position: { x: target.under.x, y: 0, z: target.under.z },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      });
    case "held":
      return (): IEntityReader => prepareStillFrameTarget(readHeldFrameTarget(context, target.prop))();
    case "worn":
      return (binding: IEntityBinding): IEntityReader => prepareWornFrameTarget(context, target)(
        binding,
      );
  }
}
