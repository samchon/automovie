import type { IPlaygroundComposition, IScene } from "@automovie/gallery";

/** One take the build computes ahead of the visitor, and how its still is drawn. */
export interface IBakeJob {
  /** Whether it is a scene's first take or a motion tried alone. */
  kind: "scene" | "motion";

  /** The scene's id or the motion's name, which names its files. */
  id: string;

  /** What is performed. */
  composition: IPlaygroundComposition;

  /** The view the still is drawn from. */
  view: IScene.ICamera["view"];

  /**
   * The act a motion's trial shows, by its performer and its place among that
   * performer's actions, before which the still draws nothing. Null for a
   * scene, which is shown whole.
   */
  act: { subject: string; index: number } | null;

  /** Whether the act has no entry staged for it, so its base may refuse it. */
  unstaged: boolean;
}
