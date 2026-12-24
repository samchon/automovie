import type { IScene } from "@automovie/gallery";

/**
 * What a card and the page of scenes show and search of a scene, read while the
 * site is exported, so a page of cards carries no scene's composition.
 */
export interface ISceneCard {
  /** The scene's id. */
  id: string;

  /** Its title. */
  title: string;

  /** What happens in it. */
  summary: string;

  /** The setting it is listed under. */
  setting: IScene.Setting;

  /** Who or what is in it and how long its baked take is, such as "3 people · 15.2 s". */
  facts: string;

  /** The words a search finds it by, in lower case. */
  words: string;

  /** Whether its first take was baked. */
  baked: boolean;
}
