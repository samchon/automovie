import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { EntityStage } from "./EntityStage";
import type { HumanFrameAtResult } from "./HumanFrameAtResult";
import type { HumanPostureAt } from "./HumanPostureAt";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import { bindHumanFrameSelector } from "./bindHumanFrameSelector";
import { prepareAimedFrameTarget } from "./prepareAimedFrameTarget";
import { prepareBetweenFrameTarget } from "./prepareBetweenFrameTarget";
import { prepareDepthFrameTarget } from "./prepareDepthFrameTarget";
import { prepareExtendedFrameTarget } from "./prepareExtendedFrameTarget";
import { prepareFirstHumanBinding } from "./prepareFirstHumanBinding";
import { prepareHumanFramePlace } from "./prepareHumanFramePlace";
import { prepareKeptFrameTarget } from "./prepareKeptFrameTarget";
import { prepareLowerFaceFrameTarget } from "./prepareLowerFaceFrameTarget";
import { prepareMeetingFrameTarget } from "./prepareMeetingFrameTarget";
import { prepareMirrorFrameTarget } from "./prepareMirrorFrameTarget";
import { prepareOffsetFrameTarget } from "./prepareOffsetFrameTarget";
import { prepareProportionalFrameTarget } from "./prepareProportionalFrameTarget";
import { prepareRefusedFrameTarget } from "./prepareRefusedFrameTarget";
import { prepareStationFrameTarget } from "./prepareStationFrameTarget";
import { prepareStillFrameTarget } from "./prepareStillFrameTarget";
import { prepareSurfacePatchAim } from "./prepareSurfacePatchAim";
import { prepareSurfacePatchFrameTarget } from "./prepareSurfacePatchFrameTarget";
import { prepareTurnFrameTarget } from "./prepareTurnFrameTarget";
import { prepareWornFrameTarget } from "./prepareWornFrameTarget";
import { readAgainstFrameTarget } from "./readAgainstFrameTarget";
import { readAlongFrameTargetOffset } from "./readAlongFrameTargetOffset";
import { readCentreFrameTargetOffset } from "./readCentreFrameTargetOffset";
import { readHeldFrameTarget } from "./readHeldFrameTarget";
import { readRingFrameTargetOffset } from "./readRingFrameTargetOffset";
import { readScatteredFrameTarget } from "./readScatteredFrameTarget";
import { readStringFrameTargetOffset } from "./readStringFrameTargetOffset";
import { readWithinFrameTargetOffset } from "./readWithinFrameTargetOffset";
import { readWorldFrameTarget } from "./readWorldFrameTarget";

/**
 * A frame target as one the engine reads at a film second: every target that
 * names others is resolved over theirs, each place solved once.
 */
export function prepareHumanFrameEntity(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): EntityStage {
  function stage(other: IAutoMovieMotionFrameTarget): EntityStage {
    return prepareHumanFrameEntity(context, other);
  }
  /** A target that another one states, or the finding that keeps it from it. */
  function restated(
    other: IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null>,
  ): EntityStage {
    return other.success
      ? stage(other.value)
      : prepareRefusedFrameTarget(context.subject, other);
  }
  /** A named feature of one entity, bound at its first read. */
  function named(selector: Parameters<typeof bindHumanFrameSelector>[2]): EntityStage {
    const entity: string = selector.entity ?? context.subject;
    return (binding: IEntityBinding): IEntityReader => {
      const bind: () => HumanFrameAtResult = prepareFirstHumanBinding(
        (): HumanFrameAtResult =>
          bindHumanFrameSelector(
            context.subject,
            binding.scope.reader(entity),
            selector,
          ),
      );
      return readWorldFrameTarget(
        (film: number, input?: HumanPostureAt): ReturnType<HumanFrameAtResult> =>
          bind()(film, input),
      );
    };
  }
  switch (target.type) {
    case "world":
    case "root":
      return prepareStillFrameTarget(target);
    case "link":
    case "segment":
    case "site": {
      if (target.type === "segment") {
        const { face, ...place }: typeof target = target;
        return face === "down"
          ? prepareLowerFaceFrameTarget(context, target, stage)
          : named(face === undefined ? place : { ...place, face });
      }
      if (target.type === "site" && target.along !== undefined)
        return restated(
          readAlongFrameTargetOffset(context, {
            ...target,
            along: target.along,
          }),
        );
      return named(target);
    }
    case "offset":
      return prepareOffsetFrameTarget(target, stage(target.of));
    case "surfacePatch": {
      const { of, placement }: typeof target = target;
      if (placement.type === "depth")
        return "type" in of && of.type === "site"
          ? prepareDepthFrameTarget(context, of, placement, stage)
          : prepareRefusedFrameTarget(
              context.subject,
              refuseHumanMotion({
                kind: "parameter",
                axis: "target.of",
                value: of,
                performer: context.subject,
                reason: "a share of a depth needs a surface that declares its depth",
                fix: "name a site of the prop whose surface is crossed",
              }),
            );
      return prepareSurfacePatchFrameTarget(
        placement,
        "kind" in of ? prepareSurfacePatchAim(context, of) : stage(of),
        placement.type === "nearest" ? stage(placement.toward) : undefined,
      );
    }
    case "mirror":
      return prepareMirrorFrameTarget(
        target,
        stage(target.of),
        stage(target.plane),
      );
    case "turn":
      return prepareTurnFrameTarget(
        target,
        stage(target.of),
        stage(target.from),
        stage(target.to),
      );
    case "kept":
      return prepareKeptFrameTarget(
        context,
        target,
        stage(target.of),
        stage(target.from),
        stage(target.to),
      );
    case "extended":
      return prepareExtendedFrameTarget(context, target, stage(target.of));
    case "proportional":
      return prepareProportionalFrameTarget(context, target, stage);
    case "station":
      return prepareStationFrameTarget(context, target, stage);
    case "meeting":
      return prepareMeetingFrameTarget(context, target);
    case "against":
      return restated(readAgainstFrameTarget(context, target));
    case "ring":
      return restated(readRingFrameTargetOffset(context, target));
    case "within":
      return restated(readWithinFrameTargetOffset(context, target));
    case "centre":
      return restated(readCentreFrameTargetOffset(context, target));
    case "string":
      return restated(readStringFrameTargetOffset(context, target));
    case "scattered":
      return restated(readScatteredFrameTarget(context, target));
    case "between": {
      const share: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
        "target.share",
        target.share ?? 0.5,
        { kind: "range", minimum: 0, maximum: 1, unit: "" },
      );
      return share.success
        ? prepareBetweenFrameTarget(
            context.subject,
            target,
            share.value,
            stage(target.a),
            stage(target.b),
          )
        : prepareRefusedFrameTarget(context.subject, share);
    }
    case "aimed":
      return prepareAimedFrameTarget(
        context.subject,
        target,
        stage(target.at),
        stage(target.toward),
        stage(target.roll),
      );
    case "place":
      return prepareHumanFramePlace(context, target);
    case "surface":
      // The ground plane under the point, its +Y up. A deck or terrain a
      // support declares joins with the support reader.
      return prepareStillFrameTarget({
        type: "world",
        transform: {
          position: { x: target.under.x, y: 0, z: target.under.z },
          rotation: AutoMovieCoreQuaternion.identity(),
        },
      });
    case "held": {
      let read: IEntityReader | undefined;
      return (binding: IEntityBinding): IEntityReader => {
        if (read !== undefined) return read;
        const held: ReturnType<typeof readHeldFrameTarget> =
          readHeldFrameTarget(context, target.prop);
        read = held.success
          ? prepareStillFrameTarget(held.value)()
          : prepareRefusedFrameTarget(context.subject, held)(binding);
        return read;
      };
    }
    case "worn": {
      let read: IEntityReader | undefined;
      return (binding: IEntityBinding): IEntityReader => {
        read ??= prepareWornFrameTarget(context, target)(binding);
        return read;
      };
    }
  }
}
