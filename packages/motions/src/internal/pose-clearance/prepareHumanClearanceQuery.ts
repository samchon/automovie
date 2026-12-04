import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { findLeastHumanClearance } from "./findLeastHumanClearance";
import type { IExternalSubject } from "./IExternalSubject";
import type { IFramedSubjects } from "./IFramedSubjects";
import type { IHumanClearanceFramedReader } from "./IHumanClearanceFramedReader";
import type { IMeasuredPart } from "./IMeasuredPart";
import type { IMeasuredPlacement } from "./IMeasuredPlacement";
import type { IReadExternalSubject } from "./IReadExternalSubject";
import { prepareFramedSubjects } from "./prepareFramedSubjects";
import { prepareMeasuredPart } from "./prepareMeasuredPart";
import { preparePartExternal } from "./preparePartExternal";
import { readFramedSubjects } from "./readFramedSubjects";

/** Prepare signed shape distances in part and subject declaration order. */
export function prepareHumanClearanceQuery(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanClearance.IQuery, "parts" | "subjects">,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => readonly IAutoMovieMotionHumanClearance.IDistance[] {
  const carriers: readonly AutoMovieHumanoidBone[] =
    context.body.colliders.bones;
  const parts: IMeasuredPart[] = props.parts.map((part) =>
    prepareMeasuredPart(context, part, props.subjects),
  );
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
    carriers,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const framed: readonly (IHumanClearanceFramedReader | undefined)[] =
    prepareFramedSubjects(context, props.subjects);
  const readExternal: (readonly (IReadExternalSubject | undefined)[])[] =
    parts.map((part) => preparePartExternal(part, framed));
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): readonly IAutoMovieMotionHumanClearance.IDistance[] => {
    const bones: IAutoMovieResolvedBones = posed(resolve(posture).pose);
    const film: number = context.offset + t;
    const subjects: IFramedSubjects = readFramedSubjects(framed, film);
    return parts.flatMap(
      (
        measured: IMeasuredPart,
        p: number,
      ): IAutoMovieMotionHumanClearance.IDistance[] => {
        const segments: readonly IMeasuredPlacement[] =
          measured.segments(bones);
        if (segments.length === 0)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "parts",
            value: measured.part,
            reason: `the ${measured.part} carries no collider on this body, so it has no distance to measure`,
            fix: "name a bone that carries a collider segment",
          });
        return props.subjects.map(
          (
            subject: IAutoMovieMotionHumanClearance.ISubject,
            i: number,
          ): IAutoMovieMotionHumanClearance.IDistance => {
            const external: IExternalSubject | undefined =
              readExternal[p]![i]?.(subjects[i]!);
            return {
              part: measured.part,
              subject,
              distance: findLeastHumanClearance(
                segments,
                external?.framed ?? measured.own[i]!(bones),
                i,
                external,
              ),
            };
          },
        );
      },
    );
  };
}
