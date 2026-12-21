import { PlaygroundAddress, SCENES, SceneBuild } from "@automovie/gallery";
import type { IPlaygroundComposition, IScene } from "@automovie/gallery";
import { MotionInventory, PlaygroundChain, SceneStatus } from "@automovie/gallery/compute";
import { MOTION_SOLO_DEFAULTS, MOTION_SOLO_TRIALS } from "./MOTION_SOLO_TRIALS";

/**
 * Where the site's scenes use each action or row: the reverse index the
 * reference pages show beside every name, and the first use, which a "Try it"
 * link starts from.
 */
export namespace MotionUsage {
  /** The uses of one name. */
  export interface IUse {
    /** The scenes that compose it, in the gallery's order. */
    scenes: { id: string; title: string }[];

    /** Its first use, in the first of `scenes`; null when no scene uses it. */
    first: IFirst | null;
  }

  /** The first use of a name. */
  export interface IFirst {
    /** The scene's id, the first of `IUse.scenes`. */
    scene: string;

    /**
     * The parameters of the scene's first performer action of that name; null
     * when the scene names it only as a mutual action, which no one performs
     * alone.
     */
    params: Record<string, unknown> | null;

    /** Whether that action runs over a carrier in the scene. */
    overlay: boolean;
  }

  interface IEntry extends IUse {
    /** First playable use, even if the first authored use is set aside. */
    playing?: IScene;
    /** First performer action when it carries no reference to its stage. */
    solo?: IPlaygroundComposition.IAction;
  }

  // Each scene contributes once to the reverse index. A mutual can refer
  // to the same name as a performer action, so visit the performers first.
  const index: ReadonlyMap<string, IEntry> = collect();

  function collect(): Map<string, IEntry> {
    const entries: Map<string, IEntry> = new Map();
    for (const scene of SCENES) {
      const composition: IPlaygroundComposition | null = scene.composition;
      if (scene.hidden === true || composition === null) continue;
      const seen: Set<string> = new Set();
      const known: Set<string> = new Set();
      const candidates: [IEntry, IPlaygroundComposition.IAction][] = [];
      const plays: boolean = SceneStatus.of(scene).kind === "plays";
      function include(name: string, params: Record<string, unknown> | null, overlay: boolean): void {
        if (seen.has(name)) return;
        seen.add(name);
        let entry: IEntry | undefined = entries.get(name);
        if (entry === undefined) {
          entry = { scenes: [], first: { scene: scene.id, params, overlay } };
          entries.set(name, entry);
          if (!overlay && params !== null && !MOTION_SOLO_TRIALS.has(name))
            candidates.push([entry, { name, params }]);
        }
        entry.scenes.push({ id: scene.id, title: scene.title });
        if (plays) entry.playing ??= scene;
      }
      function visit(action: IPlaygroundComposition.IAction, overlay: boolean): void {
        include(action.name, action.params, overlay);
        if (action.anchor !== undefined) known.add(action.anchor);
        action.over?.forEach((inner): void => visit(inner, true));
      }
      for (const performer of composition.performers) {
        known.add(performer.subject);
        for (const action of performer.actions) visit(action, false);
      }
      for (const mutual of composition.mutuals) {
        include(mutual.name, null, false);
        for (const { act } of PlaygroundChain.parts(mutual, composition.objects ?? []).value ?? [])
          include(act.name, null, false);
      }
      // Resolve only after collecting every anchor, including later overlays.
      if (candidates.length === 0 || (composition.forces?.length ?? 0) !== 0) continue;
      for (const object of composition.objects ?? []) known.add(object.subject);
      for (const [entry, action] of candidates)
        if (!names(known, action.params)) entry.solo = action;
    }
    return entries;
  }

  /** Read one name without exposing the index's mutable lists. */
  export function of(name: string): IUse {
    const entry: IEntry | undefined = index.get(name);
    return {
      scenes: entry?.scenes.map((use) => ({ ...use })) ?? [],
      first: entry?.first ? { ...entry.first } : null,
    };
  }

  /** Seconds a trial of one motion alone stands before the motion starts. */
  export const OPENING: number = 0.5;

  /** What a "Try it" link opens, and what it says. */
  export interface ITrial {
    /** The link's text. */
    label: string;

    /**
     * Whether the motion is tried by one person alone, rather than in the first
     * scene that performs it.
     */
    alone: boolean;

    /** The scene it is tried in; null when it is tried alone. */
    scene: string | null;

    /** The playground composition it opens. */
    composition: IPlaygroundComposition;
  }

  /**
   * What a "Try it" link opens. A standalone trial uses an authored action
   * sequence or copies compatible parameters from the action's first scene.
   * A use that needs its scene opens the first playing scene that performs it.
   *
   * @param name The action's or row's name.
   * @returns The link's text and composition, or null when no trial would play.
   */
  export function trial(name: string): ITrial | null {
    const use: IEntry | undefined = index.get(name);
    const authored: readonly IPlaygroundComposition.IAction[] | undefined =
      MOTION_SOLO_TRIALS.get(name);
    const single: IPlaygroundComposition.IAction | undefined =
      use === undefined ? MOTION_SOLO_DEFAULTS.get(name) : use.solo;
    const actions: readonly IPlaygroundComposition.IAction[] | undefined =
      authored ?? (single === undefined ? undefined : [{ ...single }]);
    const opening = actions?.[0];
    const play = opening && MotionInventory.templates.get(opening.name)?.bind(opening.params);
    const base = play?.success && play.value.law.type === "human" ? play.value.law.base : undefined;
    const operation = base?.type === "input" ? base.operation : base?.type;
    const seated = operation === "standUp" || operation === "scoot" ||
      (base?.type === "entered" && base.props.require?.base === "seated");
    if (actions !== undefined)
      return {
        label: "Try it alone",
        alone: true,
        scene: null,
        composition: {
          version: PlaygroundAddress.VERSION,
          seed: "try",
          performers: [
            {
              subject: "a",
              body: "m1",
              x: 0,
              z: 0,
              yaw: 0,
              proficiency: "trained",
              actions: [
                { name: "stand", params: { hold: OPENING } },
                ...(seated
                  ? [SceneBuild.act("seatedTransitionsSit", {
                      seat: SceneBuild.seat("chair"),
                      descent: 0.9,
                      forward: 0.6,
                      settle: 0.5,
                      hold: 0.5,
                    })]
                  : []),
                ...actions,
              ],
            },
          ],
          ...(seated
            ? {
                objects: [
                  SceneBuild.object("chair", "createSeat", "office", 0, -0.3, 0, 0, {
                    mass: 14,
                    seatWidth: 0.48,
                  }),
                ],
              }
            : {}),
          mutuals: [],
        },
      };

    const playing: IScene | undefined = use?.playing;
    if (playing === undefined || playing.composition === null) return null;
    return {
      label: `Try it in ${playing.title}`,
      alone: false,
      scene: playing.id,
      composition: {
        ...playing.composition,
        version: PlaygroundAddress.VERSION,
      },
    };
  }

  /**
   * Whether parameters name a person, an object or an anchor of a composition,
   * or a seat.
   */
  function names(
    known: ReadonlySet<string>,
    params: Record<string, unknown>,
  ): boolean {
    function visit(value: unknown): boolean {
      return typeof value === "string"
        ? known.has(value)
        : Array.isArray(value)
          ? value.some(visit)
          : typeof value === "object" && value !== null
            ? "$seat" in value || Object.values(value).some(visit)
            : false;
    }
    return visit(params);
  }
}
