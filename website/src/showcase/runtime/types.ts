import type {
  IAutoMovieErrorBase,
  IAutoMovieHumanProducts,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieStagedLoad,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAudit,
} from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import type { ISceneRecipe } from "../catalog/stage";

export type Drawing =
  | {
    type: "polygon";
    bones: IAutoMovieHumanProducts["polygonBind"];
    humanoid: IAutoMovieHumanProducts["humanoid"];
  }
  | { type: "model"; model: IAutoMovieModel; joints: IAutoMovieModelProducts["joints"] };

export interface IReview {
  readonly roles: readonly string[];
  readonly props: readonly string[];
  readonly events: readonly IAutoMovieRenderDrawScene.IEvent[];
  readonly checks: readonly string[];
  readonly findings: readonly IAutoMovieErrorBase[];
  readonly notes: readonly string[];
  readonly audit: IAutoMovieStagingAudit;
}

export interface IPerformance extends IReview {
  readonly camera: ISceneRecipe["camera"];
  readonly motion: IAutoMovieStagedMotion | null;
  readonly drawings: ReadonlyMap<string, Drawing>;
}

export interface ILoads {
  readonly second: number;
  readonly loads: readonly (IAutoMovieStagedLoad | null)[] | null;
  readonly findings: readonly IAutoMovieErrorBase[];
}

/** A live connection to the worker. Only its snapshots cross the message boundary. */
export interface ISession {
  readonly data: IPerformance;
  readLoads(second: number): Promise<ILoads>;
  close(): void;
}

export type Request =
  | { type: "open"; id: string; recipe: ISceneRecipe }
  | { type: "loads"; second: number }
  | { type: "close" };

export type Reply =
  | { type: "opened"; data: IPerformance }
  | { type: "progress"; message: string }
  | { type: "loads"; data: ILoads }
  | { type: "error"; message: string };
