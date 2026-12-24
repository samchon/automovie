import type { IPlaygroundComposition, IScene } from "@automovie/gallery";

import type { ISceneCard } from "./structures/ISceneCard";

/**
 * What a card and a page say about a scene, read from its record: who and what
 * is in it, and which actions it composes.
 */
export namespace SceneFacts {
  /**
   * Every distinct action name a scene composes, overlays and mutual actions
   * included, in the order they first appear.
   *
   * @param scene The scene.
   * @returns The names; empty for a planned scene.
   */
  export function actions(scene: IScene): string[] {
    const names: Set<string> = new Set();
    function visit(action: IPlaygroundComposition.IAction): void {
      names.add(action.name);
      action.over?.forEach(visit);
    }
    for (const performer of scene.composition?.performers ?? [])
      performer.actions.forEach(visit);
    for (const mutual of scene.composition?.mutuals ?? [])
      names.add(mutual.name);
    for (const movement of scene.composition?.entityMotion?.movements ?? [])
      names.add(movement.name);
    for (const law of scene.composition?.entityMotion?.fractures ?? [])
      names.add(law.name);
    for (const law of scene.composition?.entityMotion?.water ?? [])
      names.add(law.name);
    const cloth: IPlaygroundComposition.IEntityMotion["cloth"] =
      scene.composition?.entityMotion?.cloth;
    if (cloth !== undefined) names.add(cloth.name);
    return [...names];
  }

  /**
   * The ways a scene composes its actions beyond one action after another, as
   * its page lists them: performed over another action, cut early, timed to
   * another person's instant, done together, seated, riding, and holding or
   * using a placed object.
   *
   * @param scene The scene.
   * @returns The features in that order, each a short phrase; empty for a
   *   planned scene or a plain sequence.
   */
  export function features(scene: IScene): string[] {
    const composition: IPlaygroundComposition | null = scene.composition;
    if (composition === null) return [];
    const performed: IPlaygroundComposition.IAction[] = [];
    function visit(action: IPlaygroundComposition.IAction): void {
      performed.push(action);
      action.over?.forEach(visit);
    }
    for (const performer of composition.performers)
      performer.actions.forEach(visit);
    return FEATURES.filter(({ present }: IFeature): boolean =>
      present(performed, composition),
    ).map(({ label }: IFeature): string => label);
  }

  /** One way a scene composes its actions. */
  interface IFeature {
    /** The phrase its page lists. */
    label: string;

    /** Whether a scene's actions, overlays included, compose this way. */
    present(
      actions: readonly IPlaygroundComposition.IAction[],
      composition: IPlaygroundComposition,
    ): boolean;
  }

  /**
   * The features, in the order a page lists them.
   *
   * @todo Read "riding" from the declared supports of a scene, once a
   *   performer declares the moving subject it is mounted on. Then a rider of a
   *   motorcycle or a board is found, whatever the action is called.
   */
  const FEATURES: readonly IFeature[] = [
    {
      label: "performed over another action",
      present: (actions): boolean =>
        actions.some(({ over }): boolean => (over?.length ?? 0) !== 0),
    },
    {
      label: "cut early and redirected",
      present: (actions): boolean =>
        actions.some(({ until }): boolean => until !== undefined),
    },
    {
      label: "timed to another person's instant",
      present: (actions): boolean =>
        actions.some(({ sync }): boolean => sync !== undefined),
    },
    {
      label: "done together",
      present: (_, { mutuals }): boolean => mutuals.length !== 0,
    },
    {
      label: "seated",
      present: (actions): boolean =>
        actions.some(({ params }): boolean => holds(params, isSeat)),
    },
    {
      label: "riding",
      present: (actions): boolean =>
        actions.some(({ name }): boolean => name === "ride"),
    },
    {
      label: "with a placed object",
      present: (actions, { objects }): boolean => {
        const placed: ReadonlySet<unknown> = new Set(
          (objects ?? []).map(({ subject }): string => subject),
        );
        return actions.some(({ params }): boolean =>
          holds(params, (value: unknown): boolean => placed.has(value)),
        );
      },
    },
  ];

  /** Whether parameters, or anything they contain, satisfy a condition. */
  function holds(value: unknown, wanted: (value: unknown) => boolean): boolean {
    if (wanted(value)) return true;
    return (
      typeof value === "object" &&
      value !== null &&
      Object.values(value).some((inner: unknown): boolean => holds(inner, wanted))
    );
  }

  /** Whether a parameter is a seat of a placed object. */
  function isSeat(value: unknown): boolean {
    return (
      typeof value === "object" &&
      value !== null &&
      Object.prototype.hasOwnProperty.call(value, "$seat")
    );
  }

  /**
   * A scene's card.
   *
   * @param scene The scene.
   * @param seconds Its baked take's length; absent when no take was baked.
   */
  export function card(scene: IScene, seconds?: number): ISceneCard {
    return {
      id: scene.id,
      title: scene.title,
      summary: scene.summary,
      setting: scene.setting,
      facts: counts(scene, seconds),
      words: words(scene),
      baked: seconds !== undefined,
    };
  }

  /** The line a card shows under its title. */
  function counts(scene: IScene, seconds?: number): string {
    function plural(n: number, one: string, many: string): string {
      return `${n} ${n === 1 ? one : many}`;
    }
    if (scene.composition === null) return scene.planned?.cast ?? "";
    const subjects: string = scene.composition.entityMotion === undefined
      ? plural(scene.cast.length, "person", "people")
      : plural(scene.composition.objects?.length ?? 0, "entity", "entities");
    return seconds === undefined
      ? subjects
      : `${subjects} · ${seconds.toFixed(1)} s`;
  }

  /** The words of a scene's title, summary, roles and actions, in lower case. */
  function words(scene: IScene): string {
    return [
      scene.title,
      scene.summary,
      ...scene.cast.map((c: IScene.ICast): string => c.role),
      ...actions(scene),
      scene.planned?.pieces ?? "",
    ]
      .join(" ")
      .toLowerCase();
  }

  /**
   * Whether a scene matches a search: its card holds every word typed.
   *
   * @param scene The scene's card.
   * @param query The words typed.
   * @returns Whether it matches; every scene matches an empty query.
   */
  export function matches(scene: ISceneCard, query: string): boolean {
    return query
      .toLowerCase()
      .split(/\s+/)
      .filter((word: string): boolean => word !== "")
      .every((word: string): boolean => scene.words.includes(word));
  }
}
