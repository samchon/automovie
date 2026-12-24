"use client";

import Link from "next/link";
import {
  type Dispatch,
  type ReactElement,
  type SetStateAction,
  useEffect,
  useState,
} from "react";

import { BakedClient } from "../../baked/BakedClient";
import type { SceneClock } from "../../scenes/SceneClock";
import type { IScene } from "@automovie/gallery";
import type { ISceneCard } from "../../scenes/structures/ISceneCard";
import type { IScenePlayer } from "../../scenes/structures/IScenePlayer";
import { SceneView } from "./SceneView";
import { useSceneClock } from "./useSceneClock";

/**
 * One scene in the gallery: its still, its title, what happens and who is in
 * it, linking to its page. Pointing at the card or focusing it plays the
 * scene's baked take in 3D in place of the still, and leaving it lets the view
 * go, so a page of cards draws only the one the visitor looks at.
 *
 * The link is named by the title alone; the still and the view are decoration
 * inside it.
 *
 * @param props The scene's card.
 * @returns The card.
 */
export function SceneCard(props: { scene: ISceneCard }): ReactElement {
  const { scene }: typeof props = props;
  const [live, setLive]: [boolean, Dispatch<SetStateAction<boolean>>] =
    useState<boolean>(false);
  const poster: string = BakedClient.address("scene", scene.id, "svg");
  return (
    <li
      className="am-scene-card"
      onPointerEnter={(): void => setLive(true)}
      onPointerLeave={(): void => setLive(false)}
      onFocus={(): void => setLive(true)}
      onBlur={(): void => setLive(false)}
    >
      <Link href={`/scenes/${scene.id}/`} className="am-scene-card-link">
        <span className="am-scene-card-view">
          {scene.baked ? (
            <img
              src={poster}
              alt=""
              width={480}
              height={360}
              loading="lazy"
              decoding="async"
            />
          ) : (
            <span className="am-scene-card-blank" aria-hidden="true" />
          )}
          {live && scene.baked ? (
            <LiveTake id={scene.id} poster={poster} />
          ) : null}
        </span>
        <span className="am-scene-card-title">{scene.title}</span>
      </Link>
      <span className="am-scene-card-summary">{scene.summary}</span>
      <span className="am-scene-card-facts">
        {scene.facts}
      </span>
    </li>
  );
}

/** The scene's first take, playing over the still while the card is pointed at. */
function LiveTake(props: { id: string; poster: string }): ReactElement | null {
  const clock: SceneClock = useSceneClock();
  const [scene, setScene]: [
    IScene | null,
    Dispatch<SetStateAction<IScene | null>>,
  ] = useState<IScene | null>(null);

  // The record is loaded with the first card pointed at, so a page of cards
  // does not carry the compositions and the packages behind them. The still
  // stays in place when it cannot be loaded.
  useEffect((): (() => void) => {
    let alive: boolean = true;
    import("@automovie/gallery")
      .then(({ requireScene }): void => {
        if (alive) setScene(requireScene(props.id));
      })
      .catch((error: unknown): void => console.error(error));
    return (): void => {
      alive = false;
    };
  }, [props.id]);
  if (scene === null) return null;
  return (
    <span className="am-scene-card-live">
      <SceneView
        scene={scene}
        take={0}
        clock={clock}
        decorative
        baked="scene"
        poster={props.poster}
        onLoad={(player: IScenePlayer): void => clock.load(player)}
      />
    </span>
  );
}
