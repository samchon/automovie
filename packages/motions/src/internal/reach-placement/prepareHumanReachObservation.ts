import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareFirstHumanBinding } from "../reference-frames/prepareFirstHumanBinding";

/** Bind the observed prop's entry geometry for the nominal reach. */
export function prepareHumanReachObservation(
  context: IAutoMovieMotionHumanActionContext,
  entity: string,
): IAutoMovieMotionHumanActionContext {
  const time: number = context.offset;
  const prop: IAutoMovieMotionHumanPropReader = context.prop(entity);
  const frame: () => IAutoMovieRigidTransform = prepareFirstHumanBinding(() =>
    prop.frame(time),
  );
  const prepareSite: IAutoMovieMotionHumanPropReader["prepareSite"] =
    prop.prepareSite?.bind(prop);
  const prepareSites: IAutoMovieMotionHumanPropReader["prepareSites"] =
    prop.prepareSites?.bind(prop);
  // Each site reader is pinned to the observed second where its consumer
  // prepares it, once, in that consumer's own preparation.
  const read: IAutoMovieMotionHumanPropReader = {
    ...prop,
    frame,
    ...(prepareSite === undefined
      ? {}
      : {
          prepareSite(id: string): () => IAutoMovieRigidTransform {
            const at: (t: number) => IAutoMovieRigidTransform = prepareSite(id);
            return prepareFirstHumanBinding(() => at(time));
          },
        }),
    ...(prepareSites === undefined
      ? {}
      : {
          prepareSites(
            ids: readonly string[],
          ): () => readonly IAutoMovieRigidTransform[] {
            const at: (t: number) => readonly IAutoMovieRigidTransform[] =
              prepareSites(ids);
            return prepareFirstHumanBinding(() => at(time));
          },
        }),
  };
  return {
    ...context,
    prop: (subject: string): IAutoMovieMotionHumanPropReader =>
      subject === entity ? read : context.prop(subject),
  };
}
