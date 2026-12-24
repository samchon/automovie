import { PlaygroundAddress, SCENES, type IPlaygroundComposition, type IScene } from "@automovie/gallery";
import { MotionInventory, motionOpeningBase, PlaygroundChain, PlaygroundObjects } from "@automovie/gallery/compute";
import {
  MOTION_SOLO_DEFAULTS,
  MOTION_SOLO_TRIAL_OBJECTS,
  MOTION_SOLO_TRIALS,
} from "./MOTION_SOLO_TRIALS";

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
    /** The scene of the first use. */
    playing: IScene;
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
      function include(name: string, params: Record<string, unknown> | null, overlay: boolean): void {
        if (seen.has(name)) return;
        seen.add(name);
        let entry: IEntry | undefined = entries.get(name);
        if (entry === undefined) {
          entry = { scenes: [], first: { scene: scene.id, params, overlay }, playing: scene };
          entries.set(name, entry);
          if (!overlay && params !== null && !MOTION_SOLO_TRIALS.has(name))
            candidates.push([entry, { name, params }]);
        }
        entry.scenes.push({ id: scene.id, title: scene.title });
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
        for (const law of MotionInventory.mutual(mutual.name)?.laws ?? [])
          include(law, null, false);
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

  /** Seconds a trial stands before an act that can follow a stand. */
  const LEAD_IN: number = 0.5;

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

    /**
     * The act the trial shows, by its performer and its place among that
     * performer's actions. The actions before it lead in to it. Null when a
     * scene plays it.
     */
    act: { subject: string; index: number } | null;

    /**
     * Whether the act stands alone without an entry staged for it, as one copied
     * from a scene does. Such an act may need the base its scene gives it.
     */
    unstaged: boolean;
  }

  /**
   * Whether a stand can lead in to an action. One that opens in water, in the
   * air or on a seat opens the film itself.
   *
   * @param action The trial's first action.
   * @param objects The objects the trial places.
   * @returns Whether the trial stands first.
   */
  function follows(
    action: IPlaygroundComposition.IAction,
    objects: readonly IPlaygroundComposition.IObject[],
  ): boolean {
    const binding: MotionInventory.IBinding | undefined = MotionInventory.templates.get(action.name);
    const params: ReturnType<typeof PlaygroundObjects.resolve> = PlaygroundObjects.resolve(action.params, objects);
    if (binding === undefined || !params.success) return true;
    const bound: ReturnType<MotionInventory.IBinding["bind"]> = binding.bind(params.value);
    return !bound.success || motionOpeningBase(bound.value) === "standing";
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
    const objects: readonly IPlaygroundComposition.IObject[] | undefined =
      MOTION_SOLO_TRIAL_OBJECTS.get(name);
    if (actions !== undefined && actions[0] !== undefined) {
      const index: number = actions.findIndex((action): boolean => action.name === name);
      if (index === -1) throw new Error(`The trial of ${name} does not perform it`);
      const lead: readonly IPlaygroundComposition.IAction[] = follows(actions[0], objects ?? [])
        ? [{ name: "stand", params: { hold: LEAD_IN } }]
        : [];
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
              actions: [...lead, ...actions],
            },
          ],
          ...(objects === undefined ? {} : { objects: [...objects] }),
          mutuals: [],
        },
        act: { subject: "a", index: lead.length + index },
        unstaged: authored === undefined,
      };
    }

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
      act: null,
      unstaged: false,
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
