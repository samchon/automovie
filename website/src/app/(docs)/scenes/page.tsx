import type { Metadata } from "next";
import type { ReactElement } from "react";

import { BakedManifest } from "../../../baked/BakedManifest";
import ScenesMovie from "../../../movies/ScenesMovie";
import { SCENES, UNSTAGED_ENTITY_LAWS } from "@automovie/gallery";
import type { IScene } from "@automovie/gallery";
import { SceneStatus } from "@automovie/gallery/compute";
import type { IBakedManifest } from "../../../baked/IBakedManifest";
import { SceneFacts } from "../../../scenes/SceneFacts";
import type { ISceneCard } from "../../../scenes/structures/ISceneCard";

export const metadata: Metadata = {
  title: "Scene studies",
  description:
    "Whole performances composed from the motion vocabulary and the archetypes, each with its takes, its timeline and its code.",
};

/**
 * The scene studies' route. Which scenes play, and which were baked, is
 * read while the site is exported, so the page lists them before any script
 * runs.
 *
 * @returns The page.
 */
export default function ScenesPage(): ReactElement {
  const { scenes }: IBakedManifest = BakedManifest.read();
  return (
    <ScenesMovie
      scenes={SCENES.filter((scene: IScene): boolean => scene.hidden !== true).map(
        (scene: IScene): ISceneCard =>
          SceneFacts.card(scene, scenes[scene.id]?.duration),
      )}
      playing={SCENES.filter(
        (scene: IScene): boolean => SceneStatus.of(scene).kind === "plays",
      ).map((scene: IScene): string => scene.id)}
      unstaged={UNSTAGED_ENTITY_LAWS}
    />
  );
}
