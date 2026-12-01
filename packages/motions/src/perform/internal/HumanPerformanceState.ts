import {
  AutoMovieEngineSchedule,
} from "@automovie/engine";
import type {
  IAutoMovieCheckLegality,
  IAutoMovieComposition,
  IAutoMovieIntent,
  IAutoMovieInteractionEvent,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanBlast,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanLayerSource,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceSoft,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSegment,
  IAutoMovieSchedule,
  IAutoMovieScheduleContext,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanForce } from "./HumanForce";
import { HumanPerformanceBonds } from "./HumanPerformanceBonds";
import { HumanPerformanceHold } from "./HumanPerformanceHold";
import { HumanPerformanceHoldKit } from "./HumanPerformanceHoldKit";
import { HumanPerformanceLayers } from "./HumanPerformanceLayers";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { HumanPerformanceOverlays } from "./HumanPerformanceOverlays";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { HumanPerformanceSchedule } from "./HumanPerformanceSchedule";
import { HumanPerformanceSoftBudget } from "./HumanPerformanceSoftBudget";
import { HumanPerformanceTether } from "./HumanPerformanceTether";
import { arrestHumanStrikes } from "./arrestHumanStrikes";
import { composeHumanPerson } from "./composeHumanPerson";
import { sourceHumanLayers } from "./sourceHumanLayers";
import { anchorHumanPerformanceLayers } from "./anchorHumanPerformanceLayers";
import { createHumanPerformancePerson } from "./createHumanPerformancePerson";
import { prepareHumanPerformance } from "./prepareHumanPerformance";
import { validateInitialPropMounts } from "./validateInitialPropMounts";

/*
 * Everything a performance resolves and its readers share: the people with
 * their placed actions, the props, the cue tracks and the schedule,
 * built once by the constructor.
 *
 * `AutoMovieMotionHumanPerformance` is the public surface over it. The state's members are
 * public so the `AutoMovieMotionHumanPerformance*` namespaces, which hold the performance's
 * work by responsibility (placing, contacts, layers, the schedule, aiming and
 * reading), can share them; nothing outside the performance reads it, and the
 * package does not export it.
 */
export class HumanPerformanceState {
  /*
   * The resolved schedule.
   */
  public readonly schedule: IAutoMovieSchedule;

  /*
   * Seconds from 0 to the last action's end.
   */
  public readonly duration: number;

  /*
   * The people, as the performance was given them.
   */
  public readonly performers: readonly IAutoMovieMotionHumanPerformer[];

  /*
   * The people with their placed actions, holds, layers and pose caches, by
   * subject.
   */
  public readonly people: Map<string, IAutoMovieMotionHumanSegment.IPerson>;

  /*
   * The props, by subject.
   */
  public readonly props: Map<string, IAutoMovieMotionHumanProp>;

  /*
   * The planned entities' readers, by id.
   */
  public readonly entities: ReadonlyMap<string, IAutoMovieMotionEntityReader>;

  /* Prepared shared carries, available to prop reads during placement. */
  public readonly sharedCarry: IAutoMovieMotionHumanPerformanceState["sharedCarry"];

  /*
   * The lines between props by the far prop each runs to, built once from the
   * props (`HumanPerformanceTether.index`).
   */
  public readonly tethered: ReadonlyMap<
    string,
    readonly IAutoMovieMotionHumanPerformanceState.ITethered[]
  >;

  /*
   * The placed actions that carry an anchor, by the anchor, with their
   * performer.
   */
  public readonly anchors: Map<
    string,
    IAutoMovieMotionHumanPerformanceState.IPlacedSubject
  >;

  /*
   * The spans in which each prop is held or worn, by the prop: who holds it in
   * which hand or wears it on which bone, from when to when and at which offset
   * from the hand or the bone; solved once when the performance is prepared.
   */
  public readonly grips: Map<
    string,
    IAutoMovieMotionHumanPerformanceState.IGrip[]
  > = new Map();

  /*
   * The meetings of the mutual actions, by their kind, start and performers:
   * the performer who computed each and the meeting every role reads.
   */
  public readonly meetings: Map<
    string,
    IAutoMovieMotionHumanPerformanceState.IMeetingEntry
  > = new Map();

  /*
   * The schedule entries that are overlays, by walk-order index: they ride a
   * carrier and never follow or precede one.
   */
  public readonly riding: Set<number> = new Set();

  /*
   * What stands in the performers' way.
   */
  public readonly obstacles: readonly IAutoMovieMotionHumanObstacle[];

  /*
   * The forces on the performers: the scene's
   * (`AutoMovieMotionHumanPerformance.IInput.forces`), then the ones the
   * people's actions put on one another.
   */
  public readonly forces: readonly IAutoMovieMotionHumanForce[];

  /*
   * The cue tracks, by name.
   */
  public readonly cues: Readonly<
    Record<string, readonly IAutoMovieScheduleCue[]>
  >;

  /*
   * Where an action aligned into its performer's previous one ended that one,
   * by the previous one's schedule entry.
   */
  public readonly clipped: Map<number, number> = new Map();

  /*
   * The instants of every anchored layer, by its anchor: those known before the
   * schedule from the start, the others once it is placed.
   */
  public readonly layered: Map<string, readonly IAutoMovieScheduleCue[]> =
    new Map();

  /*
   * The actions that carry the body the composition gives each person, overlays
   * aside, in walk order: a person's placed ones are its first as many as they
   * have placed, and the rest are still to come.
   */
  public readonly intended: Map<string, IAutoMovieIntent[]> = new Map();

  /*
   * The scene's blasts (`AutoMovieMotionHumanPerformance.IInput.blasts`).
   */
  public readonly blasts: readonly IAutoMovieMotionHumanBlast.IBlast[];

  /*
   * The resolved first contacts of every person's striking weapons, in time
   * order, kept for the hit record (`HumanPerformanceHits`).
   */
  public readonly strikes: IAutoMovieMotionHumanPerformanceState.IStrike[] = [];

  /*
   * Whether the schedule is still being resolved: until every action is placed,
   * a pose may read people not placed yet.
   */
  public resolving: boolean = true;

  /*
   * The resolver's demand placement while an action is timed
   * (`IAutoMovieMotionHumanPerformanceState.demand`).
   */
  public demand: IAutoMovieScheduleContext["demand"] = undefined;

  /*
   * The start up to which a subject holds their last placed pose while an
   * action is timed (`IAutoMovieMotionHumanPerformanceState.horizon`).
   */
  public horizon: IAutoMovieScheduleContext["horizon"] = undefined;

  /*
   * The start of a parallel group a read subject shares with the action timed
   * (`IAutoMovieMotionHumanPerformanceState.meeting`).
   */
  public meeting: IAutoMovieScheduleContext["meeting"] = undefined;

  /*
   * The placement of an anchor's waiting part while an action is timed
   * (`IAutoMovieMotionHumanPerformanceState.demandAnchor`).
   */
  public demandAnchor: IAutoMovieScheduleContext["demandAnchor"] = undefined;

  /*
   * How many actions and overlays have been placed so far: two instants with
   * the same count have the same placed state.
   */
  public placements: number = 0;

  /*
   * The last alignment's reading, which the placement of the same intent keeps.
   */
  public aligned: IAutoMovieMotionHumanPerformanceState.IAligned | undefined =
    undefined;


  /*
   * Each soft prop's solved lattice, by the prop, solved once when the
   * performance is prepared (`HumanPerformanceSoft`).
   */
  public readonly soft: Map<
    string,
    IAutoMovieMotionHumanPerformanceSoft.ISolved
  > = new Map();

  /*
   * Each prop's articulation writers in film order, by the prop, solved once
   * when the performance is prepared (`HumanPerformanceObject.writers`).
   */
  public readonly writers: Map<
    string,
    readonly IAutoMovieMotionHumanPerformanceState.IWriter[]
  > = new Map();

  /*
   * Each launched prop's flights, by the prop, solved once when the performance
   * is prepared (`HumanPropFlight.flights`).
   */
  public readonly flights: Map<
    string,
    readonly IAutoMovieMotionHumanPropFlight.IFlight[]
  > = new Map();

  /*
   * The flights of each prop being found, so a launch reading its prop sees the
   * flights before it.
   */
  public readonly flying: Map<
    string,
    IAutoMovieMotionHumanPropFlight.IFlight[]
  > = new Map();

  /*
   * Every hit of the placed performance in time order
   * (`HumanPerformanceHits.hits`), solved once when the performance is
   * prepared.
   */
  public hits: readonly IAutoMovieInteractionEvent[] | undefined;

  /*
   * Resolve a performance.
   * Parameter input: The chain seed, the performers, the props and the composition.
   * Parameter flight: The same admitted effective policy captured for this input's
   * structural key, without rereading input.flight.
   * Parameter observation: Optional native numeric observer forwarded only during
   * this physical planning operation; it is never stored in the resulting
   * state.
   * Parameter entities: The planned entities' readers, by id; none when absent.
   * Parameter exerted: The forces the people's actions put on one another, in
   * film seconds (`HumanPerformanceForces`), after the scene's; none when
   * absent.
   */
  public constructor(
    input: IAutoMovieMotionHumanPerformance.IInput,
    entities: ReadonlyMap<string, IAutoMovieMotionEntityReader> = new Map(),
    exerted: readonly IAutoMovieMotionHumanForce[] = [],
  ) {
    this.entities = entities;
    this.props = new Map(
      (input.props ?? []).map(
        (p: IAutoMovieMotionHumanProp): [string, IAutoMovieMotionHumanProp] => [
          p.subject,
          p,
        ],
      ),
    );
    validateInitialPropMounts(this.props);
    this.sharedCarry = HumanPerformanceHold.indexSharedCarry(input, this.props);
    this.tethered = HumanPerformanceTether.index(this.props);
    this.performers = [...input.performers];
    this.cues = input.cues ?? {};
    this.obstacles = input.obstacles ?? [];
    this.forces = [...(input.forces?.map(HumanForce.prepare) ?? []), ...exerted];
    this.blasts = input.blasts ?? [];
    const layerSources: ReadonlyMap<
      string,
      readonly IAutoMovieMotionHumanLayerSource[]
    > = sourceHumanLayers(input.layers);
    this.people = new Map();
    this.anchors = new Map();
    for (const performer of input.performers) {
      if (this.people.has(performer.subject))
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          performer: performer.subject,
          axis: "performers",
          value: performer.subject,
          reason: `two performers are named ${performer.subject}`,
          fix: "give every performer its own subject id",
        });
      this.people.set(
        performer.subject,
        createHumanPerformancePerson(
          this,
          performer,
          input.seed,
        ),
      );
    }
    // A prop held from the film's start names a performer the performance
    // places.
    for (const prop of this.props.values())
      if (prop.held !== undefined && !this.people.has(prop.held.subject))
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          axis: `props.${prop.subject}.held.subject`,
          value: prop.held.subject,
          feasible: { kind: "alternatives", values: [...this.people.keys()] },
          reason: `no performer named ${prop.held.subject} holds ${prop.subject}`,
          fix: "name a performer of this performance as the prop's holder",
        });
    // Listed before anything is placed, so a law that reads another
    // person's path can tell a finished chain from one still to be placed,
    // and an action can read what its performer does next.
    const list = (node: IAutoMovieComposition): void => {
      if (node.type === "at") list(node.part);
      else if (node.type !== "intent") node.parts.forEach(list);
      else if (node.intent.parameters?.over !== true) {
        const intents: IAutoMovieIntent[] =
          this.intended.get(node.intent.subject) ?? [];
        intents.push(node.intent);
        this.intended.set(node.intent.subject, intents);
      }
    };
    list(input.composition);

    // An anchored layer whose window waits for no action has its instants
    // before anything is placed, so actions can be synced to them: they are
    // given to the resolver as one more cue track.
    anchorHumanPerformanceLayers(this, layerSources);
    this.schedule = HumanPerformanceSchedule.resolve(this, input);
    for (const person of this.people.values())
      HumanPerformanceOverlays.validate(person);
    // A production's rules (a sport's fouls, a scene's constraints) judge the
    // placed schedule before any contact is resolved: an illegal performance is
    // refused outright, the way an undeclared cut is, instead of being shown.
    const violations: IAutoMovieCheckLegality.IViolation[] =
      input.rules === undefined
        ? []
        : AutoMovieEngineSchedule.checkLegality(this.schedule, input.rules);
    if (violations.length !== 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "rule",
        axis: "rules",
        value: violations.map(
          (v: IAutoMovieCheckLegality.IViolation): string => v.rule,
        ),
        reason: `the performance breaks its rules: ${violations
          .map(
            (v: IAutoMovieCheckLegality.IViolation): string =>
              `${v.rule} at entry ${v.entry}: ${v.detail}`,
          )
          .join("; ")}`,
        fix: "change the entries named so that each rule holds, or leave the rule out of the performance",
      });
    // The schedule gives every instant, so each layer is prepared over its
    // window, in the order given.
    for (const [subject, layers] of layerSources) {
      const person: IAutoMovieMotionHumanSegment.IPerson =
        HumanPerformanceRead.person(this, subject);
      person.layers = layers.map(
        (
          source: IAutoMovieMotionHumanLayerSource,
        ): IAutoMovieMotionHumanSegment.ILayered =>
          HumanPerformanceLayers.window(
            this,
            person,
            source.type === "wholeFilm"
              ? { type: "value", layer: source.layer, fade: 0 }
              : source,
          ),
      );
      composeHumanPerson(person);
    }
    // A linked wear binds its wearer's limbs from where the schedule puts it.
    HumanPerformanceBonds.attach(this);
    arrestHumanStrikes(this);
    this.resolving = false;
    for (const entry of this.schedule.entries) {
      const person: IAutoMovieMotionHumanSegment.IPerson =
        HumanPerformanceRead.person(this, entry.subject);
      const segment: IAutoMovieMotionHumanSegment | undefined = (
        this.riding.has(entry.index) ? person.overlays : person.segments
      ).find(
        (s: IAutoMovieMotionHumanSegment): boolean => s.entry === entry.index,
      );
      if (segment !== undefined)
        segment.end = this.clipped.get(entry.index) ?? entry.end;
    }
    // Every action ends where it is placed, so the props' drives are known.
    HumanPerformanceObject.admit(this);
    this.duration = this.schedule.duration;
    HumanPerformanceHoldKit.admitSharedCarry(this);
    for (const prop of this.props.values())
      if (prop.soft !== undefined)
        HumanPerformanceSoftBudget(prop.subject, prop.soft, this.duration);

    // Everything is resolved: every record a read evaluates is solved once
    // here, so every later read is a pure function of its film second.
    prepareHumanPerformance(this);
  }
}
