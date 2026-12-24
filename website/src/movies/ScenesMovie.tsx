"use client";

import Link from "next/link";
import {
  type ChangeEvent,
  type Dispatch,
  type ReactElement,
  type SetStateAction,
  useEffect,
  useState,
} from "react";

import { GalleryNav } from "../components/gallery/GalleryNav";
import { SceneCard } from "../components/scenes/SceneCard";
import { IScene } from "@automovie/gallery/page";
import { SceneFacts } from "../scenes/SceneFacts";
import type { ISceneCard } from "../scenes/structures/ISceneCard";

/** The address's query: the setting shown and the words searched. */
interface IFilter {
  /** The setting, or every setting when absent. */
  setting: IScene.Setting | null;

  /** The words a scene must match. */
  query: string;
}

/**
 * The place of each setting on this page, lowest first: the scenes that show
 * the most motion lead. A setting of the gallery without a place is a type
 * error, so no scene can be left off the page.
 */
const PLACES: Readonly<Record<IScene.Setting, number>> = {
  combat: 0,
  sport: 1,
  partner: 2,
  gym: 3,
  street: 4,
  everyday: 5,
  work: 6,
  ride: 7,
  troops: 8,
  entity: 9,
};

/** Every setting of the gallery, in this page's order. */
const ORDER: readonly IScene.Setting[] = [...IScene.SETTINGS].sort(
  (a: IScene.Setting, b: IScene.Setting): number => PLACES[a] - PLACES[b],
);

/**
 * The scene gallery: every scene that plays, as a card with its still,
 * grouped by setting, and below them a folded list of the scenes the packages
 * refuse or cannot compose yet.
 *
 * The setting and the search live in the address's query, so a link shows
 * the same selection.
 *
 * @param props The cards of the listed scenes, the ids of those that play, and
 *   why each motion of a thing without a scene has none.
 * @returns The page.
 */
export default function ScenesMovie(props: {
  scenes: ISceneCard[];
  playing: string[];
  unstaged: Readonly<Record<string, string>>;
}): ReactElement {
  const [filter, setFilter]: [IFilter, Dispatch<SetStateAction<IFilter>>] =
    useState<IFilter>({ setting: null, query: "" });

  // The query is read once the page runs, then kept equal to the filter.
  useEffect((): void => {
    const params: URLSearchParams = new URLSearchParams(window.location.search);
    const setting: string | null = params.get("setting");
    setFilter({
      setting: (IScene.SETTINGS as readonly string[]).includes(setting ?? "")
        ? (setting as IScene.Setting)
        : null,
      query: params.get("q") ?? "",
    });
  }, []);
  function change(next: IFilter): void {
    setFilter(next);
    const params: URLSearchParams = new URLSearchParams();
    if (next.setting !== null) params.set("setting", next.setting);
    if (next.query !== "") params.set("q", next.query);
    const query: string = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${query === "" ? "" : `?${query}`}`,
    );
  }

  const playing: Set<string> = new Set(props.playing);
  const listed: ISceneCard[] = props.scenes;
  const shown: ISceneCard[] = listed.filter(
    (scene: ISceneCard): boolean =>
      playing.has(scene.id) &&
      (filter.setting === null || scene.setting === filter.setting) &&
      SceneFacts.matches(scene, filter.query),
  );
  const settings: IScene.Setting[] = ORDER.filter(
    (setting: IScene.Setting): boolean =>
      listed.some(
        (s: ISceneCard): boolean => s.setting === setting && playing.has(s.id),
      ),
  );
  const coming: ISceneCard[] = listed.filter(
    (s: ISceneCard): boolean => !playing.has(s.id),
  );

  return (
    <main className="am-app am-catalogue" data-pagefind-body>
      <header className="am-catalogue-head">
        <h1>Scene studies</h1>
        <p>
          Short studies of what the motion vocabulary composes: a bout, a rally,
          a class, a crowd. Point at one to play it; open it for its takes, its
          timeline and the code that writes it.
        </p>
      </header>
      <GalleryNav current="scenes" />

      <div className="am-catalogue-bar" role="search">
        <div className="am-chips" role="group" aria-label="Setting">
          {[null, ...settings].map(
            (setting: IScene.Setting | null): ReactElement => (
              <button
                key={setting ?? "all"}
                type="button"
                className="am-chip"
                aria-pressed={filter.setting === setting}
                onClick={(): void => change({ ...filter, setting })}
              >
                {setting === null ? "All" : IScene.SETTING_LABELS[setting]}
                <span className="am-chip-count">
                  {setting === null
                    ? listed.filter((s: ISceneCard): boolean =>
                        playing.has(s.id),
                      )
                        .length
                    : listed.filter(
                        (s: ISceneCard): boolean =>
                          s.setting === setting && playing.has(s.id),
                      ).length}
                </span>
              </button>
            ),
          )}
        </div>
        <label className="am-search">
          <span className="am-visually-hidden">Search scenes</span>
          <input
            type="search"
            placeholder="Search: kick, sword, sit, wave"
            value={filter.query}
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              change({ ...filter, query: event.target.value })
            }
          />
        </label>
      </div>

      {settings.map((setting: IScene.Setting): ReactElement | null => {
        const group: ISceneCard[] = shown.filter(
          (s: ISceneCard): boolean => s.setting === setting,
        );
        if (group.length === 0) return null;
        return (
          <section
            key={setting}
            className="am-catalogue-group"
            aria-labelledby={`am-setting-${setting}`}
          >
            <h2 id={`am-setting-${setting}`}>
              {IScene.SETTING_LABELS[setting]}
              <span className="am-catalogue-count">{group.length}</span>
            </h2>
            <ul className="am-scene-grid">
              {group.map(
                (scene: ISceneCard): ReactElement => (
                  <SceneCard key={scene.id} scene={scene} />
                ),
              )}
            </ul>
          </section>
        );
      })}
      {shown.length === 0 ? (
        <p className="am-status">No scene matches this selection.</p>
      ) : null}

      {filter.setting === "entity" ? (
        <details className="am-roadmap">
          <summary>Entity laws without a scene</summary>
          <ul className="am-roadmap-list">
            {Object.entries(props.unstaged).map(([name, reason]) => (
              <li key={name}>
                <code>{name}</code>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {coming.length === 0 ? null : (
        <details className="am-roadmap">
          <summary>
            In the works{" "}
            <span className="am-catalogue-count">{coming.length}</span>
          </summary>
          <p className="am-muted">
            Scenes the packages refuse or cannot compose yet. Each joins the
            scene studies on the release that closes the issue on its page.
          </p>
          <ul className="am-roadmap-list">
            {coming.map(
              (scene: ISceneCard): ReactElement => (
                <li key={scene.id}>
                  <Link href={`/scenes/${scene.id}/`}>{scene.title}</Link>
                  <span>{scene.summary}</span>
                </li>
              ),
            )}
          </ul>
        </details>
      )}
    </main>
  );
}
