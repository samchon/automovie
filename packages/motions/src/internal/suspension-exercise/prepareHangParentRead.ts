import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHangParentRead } from "./IHangParentRead";
import type { IHangParentSample } from "./IHangParentSample";

/** Share one rigid parent between two named sites during support preparation. */
export function prepareHangParentRead(
  context: IAutoMovieMotionHumanActionContext,
  stances: readonly IAutoMovieMotionHumanBase.IHangStance<string>[],
): IHangParentRead | undefined {
  const holds: readonly IAutoMovieMotionHumanBase.IHold[] | undefined =
    stances.length === 1 ? stances[0]!.holds : undefined;
  if (holds?.length !== 2) return undefined;
  const a: IAutoMovieMotionHumanBase.IHoldTarget = holds[0]!.target;
  const b: IAutoMovieMotionHumanBase.IHoldTarget = holds[1]!.target;
  if (
    a.type !== "site" || b.type !== "site" || a.site === b.site ||
    a.entity === undefined || a.entity !== b.entity || a.entity === context.subject
  ) return undefined;

  let active: boolean = true;
  let previous: IHangParentSample | undefined;
  return {
    context: {
      ...context,
      performer: (subject: string) => context.performer(subject),
      prop(subject: string): IAutoMovieMotionHumanPropReader {
        const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
        if ("prepareSite" in reader) return reader;
        const site: IAutoMovieMotionHumanPropReader = {
          prop: reader.prop,
          restsThrough: (time: number): boolean => reader.restsThrough?.(time) ?? false,
          frame(time: number): IAutoMovieRigidTransform {
            if (!active) return reader.frame(time);
            const read: IAutoMovieMotionHumanPropReader["frame"] = reader.frame;
            const prop: IAutoMovieMotionHumanProp = reader.prop;
            if (
              previous !== undefined &&
              previous.site !== site &&
              previous.reader === reader &&
              previous.read === read &&
              previous.prop === prop &&
              Object.is(previous.time, time)
            ) {
              const frame: IAutoMovieRigidTransform = previous.frame;
              previous = undefined;
              return frame;
            }
            const sampled: IAutoMovieRigidTransform = read.call(reader, time);
            const frame: IAutoMovieRigidTransform = {
              position: { ...sampled.position },
              rotation: { ...sampled.rotation },
            };
            previous = { site, reader, read, prop, time, frame };
            return frame;
          },
        };
        return site;
      },
    },
    release(): void {
      active = false;
      previous = undefined;
    },
  };
}
