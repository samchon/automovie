import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";
import { prepareFirstHumanBinding } from "../../authoring/internal/prepareFirstHumanBinding";
import type { IAgainst } from "./IAgainst";
import type { IExternalSubject } from "./IExternalSubject";
import type { IHumanClearanceFramedReader } from "./IHumanClearanceFramedReader";
import type { IMeasuredPart } from "./IMeasuredPart";
import type { IReadExternalSubject } from "./IReadExternalSubject";
import type { IShapeDistance } from "./IShapeDistance";
import { prepareAgainst } from "./prepareAgainst";

export function preparePartExternal(
  part: IMeasuredPart,
  subjects: readonly (IHumanClearanceFramedReader | undefined)[],
): readonly (IReadExternalSubject | undefined)[] {
  return subjects.map((subject): IReadExternalSubject | undefined => {
    if (subject === undefined) return undefined;
    const fixed = prepareFirstHumanBinding((): readonly IAgainst[] | null => {
      const profile = subject.profile();
      return profile === undefined
        ? null
        : prepareExternalAgainst(part, profile);
    });
    return (framed): IExternalSubject => ({
      framed,
      against: fixed() ?? prepareExternalAgainst(part, framed),
    });
  });
}

function prepareExternalAgainst(
  part: IMeasuredPart,
  against: readonly Pick<IAutoMovieMotionHumanColliders.IFramed, "shapes">[],
): readonly IAgainst[] {
  return part.profile.map(({ shapes }) =>
    prepareAgainst(shapes, against, prepareExternalDistance),
  );
}

function prepareExternalDistance(
  shape: IAutoMoviePhysicalShape,
  target: IAutoMoviePhysicalShape,
): IShapeDistance {
  try {
    return AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
      shape,
      target,
    );
  } catch (error) {
    // Keep a pair's error at its first distance read. An absent placed segment
    // never reaches its pairs.
    return (): never => {
      throw error;
    };
  }
}
