import { MotionUsage } from "../motions/MotionUsage";
import { MotionReference } from "../motions/package/MotionReference";
import type { IMotionReference } from "../motions/structures/IMotionReference";
import { SCENES, SceneTake, type IScene } from "@automovie/gallery";
import { SceneStatus } from "@automovie/gallery/compute";
import type { IBakeJob } from "./IBakeJob";

/**
 * What the build computes ahead of the visitor: the first take of every
 * listed scene that plays, and every motion that can be tried alone. A
 * motion tried only inside a scene borrows that scene's take, so it is not a
 * job of its own.
 */
export namespace BakeJobs {
  /**
   * First published takes of the visible scenes that play.
   *
   * @param catalog Scenes in page order.
   * @returns The scene jobs in the same order.
   */
  export function scenes(catalog: readonly IScene[]): IBakeJob[] {
    return catalog.filter(
      (scene: IScene): boolean =>
        scene.hidden !== true && SceneStatus.of(scene).kind === "plays",
    ).map((scene: IScene): IBakeJob => {
      const take: IScene.ITake | undefined = scene.takes[0];
      if (take === undefined) throw new Error(`${scene.id} has no published take to bake`);
      return {
        kind: "scene",
        id: scene.id,
        composition: SceneTake.apply(scene.composition!, take),
        view: scene.camera.view,
        act: null,
        unstaged: false,
      };
    });
  }

  /**
   * One job for every motion tried alone. A motion tried in a scene shares that
   * scene's take, and one without a trial has nothing to bake.
   *
   * @param names The motions, in the order the pages list them.
   * @param trial What a motion's "Try it" link opens.
   * @returns The motion jobs, one per name.
   */
  export function motions(
    names: Iterable<string>,
    trial: (name: string) => MotionUsage.ITrial | null,
  ): IBakeJob[] {
    return [...new Set(names)].flatMap((name: string): IBakeJob[] => {
      const tried: MotionUsage.ITrial | null = trial(name);
      if (tried === null || !tried.alone) return [];
      return [{
        kind: "motion",
        id: name,
        composition: tried.composition,
        view: "three-quarter",
        act: tried.act,
        unstaged: tried.unstaged,
      }];
    });
  }

  /**
   * Every job, scenes first, in the order the pages list them.
   *
   * @returns The jobs.
   */
  export function list(): IBakeJob[] {
    const reference: IMotionReference = MotionReference.read();
    const rows: IMotionReference.IRow[] = reference.families.flatMap(
      (family: IMotionReference.IFamily): IMotionReference.IRow[] => family.rows,
    );
    return [
      ...scenes(SCENES),
      ...motions(
        [...reference.actions, ...rows].map(({ name }): string => name),
        MotionUsage.trial,
      ),
    ];
  }

  /**
   * Whether a job's page plays the act's first scene in place of its trial.
   *
   * An act copied from a scene opens on a base of its own, so one that needs
   * the base its scene gives it fails on `base`. A staged trial brings the
   * entry it needs, so its own take is shown with what is wrong with it.
   *
   * @param job The job whose take does not play as declared.
   * @param kind The kind of its first finding.
   * @returns Whether the finding is the act's entry requirement.
   */
  export function needsScene(job: IBakeJob, kind: string): boolean {
    return job.unstaged && kind === "base";
  }
}
