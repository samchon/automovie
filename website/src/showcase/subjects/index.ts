import type { AutoMovieRenderDrawSubjects, IAutoMovieRenderDrawSubject } from "@automovie/render";

import { studies, type IStudy } from "../catalog/studies";
import type { ISession } from "../runtime/types";
import { draw, type IInspection } from "../runtime/draw";
import type { ISceneRecipe } from "../catalog/stage";

export interface IHost {
  wantsForce(): boolean;
  open(id: string, recipe: ISceneRecipe): Promise<ISession>;
  inspect(inspection: IInspection, session: ISession): void;
  fail(error: unknown): void;
}

/** The browser provides a worker. A capture host can prepare the same module directly. */
export function subject(study: IStudy, host?: IHost): IAutoMovieRenderDrawSubject {
  return {
    async create() {
      try {
        const { recipe } = await study.load();
        const scene = recipe(study.seed);
        if (host) {
          const session = await host.open(study.id, scene);
          return draw(session.data, (review) => host.inspect(review, session), session.close, {
            type: "worker", requested: host.wantsForce, read: session.readLoads,
          });
        }
        const { prepare } = await import("../runtime/prepare");
        const session = prepare(study.id, scene);
        return draw(session.data, () => {}, session.close, { type: "capture", read: session.readLoads });
      } catch (error) {
        host?.fail(error);
        throw error;
      }
    },
  };
}

/** Named subjects for capture from the same source modules as the website. */
export const subjects: AutoMovieRenderDrawSubjects = () =>
  Object.fromEntries(studies.map((study) => [study.id, subject(study)]));
