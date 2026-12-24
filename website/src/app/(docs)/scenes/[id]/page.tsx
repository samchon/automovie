import type { Metadata } from "next";
import type { ReactElement } from "react";

import { BakedManifest } from "../../../../baked/BakedManifest";
import { MotionIndex } from "../../../../motions/package/MotionIndex";
import SceneMovie from "../../../../movies/SceneMovie";
import { formatSceneChain, SCENES } from "@automovie/gallery";
import type { IPlaygroundComposition, IScene } from "@automovie/gallery";
import { SceneFacts } from "../../../../scenes/SceneFacts";
import { SceneChainNames } from "../../../../scenes/package/SceneChainNames";

/** What Next passes a page of this route. */
interface IPageProps {
  /** The scene's id. */
  params: Promise<{ id: string }>;
}

/** Only the scenes listed here have a page. */
export const dynamicParams: boolean = false;

/**
 * One page per listed scene.
 *
 * @returns The ids.
 */
export function generateStaticParams(): { id: string }[] {
  return SCENES.filter((s: IScene): boolean => s.hidden !== true).map(
    (s: IScene): { id: string } => ({ id: s.id }),
  );
}

/**
 * A scene page's title and description, from its record.
 *
 * @param props The route's parameters.
 * @returns The metadata.
 */
export async function generateMetadata(props: IPageProps): Promise<Metadata> {
  const { id }: { id: string } = await props.params;
  const scene: IScene | undefined = SCENES.find(
    (s: IScene): boolean => s.id === id,
  );
  return scene === undefined
    ? {}
    : { title: scene.title, description: scene.summary };
}

/** What an agent writes for a composition: its chains, or the motion of its things. */
function code(composition: IPlaygroundComposition): string {
  return composition.entityMotion === undefined
    ? formatSceneChain(composition, SceneChainNames.read(composition))
    : JSON.stringify(
        { objects: composition.objects, ...composition.entityMotion },
        null,
        2,
      );
}

/**
 * One scene's route: its record, whether the build baked its first take, the
 * code that writes it, and which of its actions have a motion page.
 *
 * @param props The route's parameters.
 * @returns The page.
 */
export default async function ScenePage(
  props: IPageProps,
): Promise<ReactElement> {
  const { id }: { id: string } = await props.params;
  const scene: IScene = SCENES.find((s: IScene): boolean => s.id === id)!;

  return (
    <SceneMovie
      scene={scene}
      baked={BakedManifest.read().scenes[scene.id] !== undefined}
      motions={SceneFacts.actions(scene).filter((name: string): boolean =>
        MotionIndex.has(name),
      )}
      code={scene.composition === null ? "" : code(scene.composition)}
    />
  );
}
