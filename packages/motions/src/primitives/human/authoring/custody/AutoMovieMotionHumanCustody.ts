import type {
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPartCustodyBend,
  IAutoMovieMotionHumanPartCustodyCarry,
  IAutoMovieMotionHumanPartCustodyCede,
  IAutoMovieMotionHumanPartCustodyCradle,
  IAutoMovieMotionHumanPartCustodyGive,
  IAutoMovieMotionHumanPartCustodyJuggle,
  IAutoMovieMotionHumanPartCustodyLaunch,
  IAutoMovieMotionHumanPartCustodyLoose,
  IAutoMovieMotionHumanPartCustodyMount,
  IAutoMovieMotionHumanPartCustodyMove,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPartCustodyPush,
  IAutoMovieMotionHumanPartCustodyReceive,
  IAutoMovieMotionHumanPartCustodyRegrip,
  IAutoMovieMotionHumanPartCustodySeize,
  IAutoMovieMotionHumanPartCustodyShare,
  IAutoMovieMotionHumanPartCustodyStrike,
  IAutoMovieMotionHumanPartCustodyTool,
  IAutoMovieMotionHumanPartCustodyToss,
} from "@automovie/interface";

/**
 * Declares who holds a prop and where it goes.
 *
 * Each function returns one operation of a composition, and its instants name
 * those of the clock it is bound on. A prop has one carrier at a time: a hand,
 * a body it is worn on, another prop, a surface or its own flight.
 *
 * Take a prop up with `AutoMovieMotionHumanGrip.on`. Every operation here
 * starts from a prop that is already held, carried or flying.
 */
export namespace AutoMovieMotionHumanCustody {
  /**
   * Carry a held prop with the hands that hold it.
   *
   * @param props The prop, its holding hands, whether it turns with the hand or
   *   stays upright, and the interval.
   * @returns The carry.
   */
  export function prepareCarry<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.ICarry<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyCarry<Instant> {
    return { type: "custodyCarry", props };
  }

  /**
   * Set a held prop down, put it on a body or mount it on another prop.
   *
   * The prop travels through `stages`, arrives straight along `approach` and
   * keeps its place from the release. `support` lets the other hand hold it on
   * the way.
   *
   * @param props The prop, the hand, the destination, the prop's site laid on
   *   it, the freedoms it leaves and the instants.
   * @returns The placement, with the prop's new carrier.
   */
  export function place<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IPlace<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyPlace<Instant> {
    return { type: "custodyPlace", props };
  }

  /**
   * Hand a held prop to a partner at a shared meeting.
   *
   * @param props The prop, the giving hand, the meeting and how the hand-over
   *   ends. Omit the prop to mime it.
   * @returns The giver's half. The partner performs {@link receive}.
   */
  export function give<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IGive<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyGive<Instant> {
    return { type: "custodyGive", props };
  }

  /**
   * Take a prop that a partner hands over at a shared meeting.
   *
   * @param props The prop, the free site it is taken by, the receiving hand,
   *   the meeting and the stages after the take.
   * @returns The receiver's half. The partner performs {@link give}.
   */
  export function receive<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IReceive<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyReceive<Instant> {
    return { type: "custodyReceive", props };
  }

  /**
   * Take a prop out of the hand of a partner who does not give it.
   *
   * @param props The prop, its holder, the taking hand and the instant the grip
   *   closes.
   * @returns The taker's half. The holder performs {@link cede}.
   */
  export function seize<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.ISeize<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodySeize<Instant> {
    return { type: "custodySeize", props };
  }

  /**
   * Lose a held prop to a partner who takes it.
   *
   * @param props The prop, its taker and the instant the hand opens.
   * @returns The holder's half. The taker performs {@link seize}.
   */
  export function cede<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.ICede<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyCede<Instant> {
    return { type: "custodyCede", props };
  }

  /**
   * Move a held prop along authored poses.
   *
   * The lead hand holds it rigidly. The other hand can hold one of its sites
   * for the whole path or a part of it.
   *
   * @param props The prop, its poses and their frame, the lead hand and the
   *   optional support.
   * @returns The movement, with the prop still held.
   */
  export function move<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IMove<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyMove<Instant> {
    return { type: "custodyMove", props };
  }

  /**
   * Change the grip on a held prop: turn it, shift along it, roll it or pass it
   * to the other hand.
   *
   * @param props The prop, the hand, the change and the interval.
   * @returns The new grip on the prop.
   */
  export function regrip<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IRegrip<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyRegrip<Instant> {
    return { type: "custodyRegrip", props };
  }

  /**
   * Hand a prop that no hand holds over to another prop's contact.
   *
   * @param props The prop, its new carrier, the carrier's contact and the
   *   instant it takes the prop.
   * @returns The transfer.
   */
  export function mount<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IMount<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyMount<Instant> {
    return { type: "custodyMount", props };
  }

  /**
   * Move one prop on its own path while several hands hold it.
   *
   * Every performer of the hold declares the same holders, path and frame.
   *
   * @param props The prop, each hand with its site and interval, and the prop's
   *   poses.
   * @returns This performer's hands on the prop.
   */
  export function share<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IShare<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyShare<Instant> {
    return { type: "custodyShare", props };
  }

  /**
   * Push, pull or drag a carrier by its handles.
   *
   * @param props The carrier, the hands on its handles, the way it moves, what
   *   resists it, its optional path and the instants.
   * @returns The hands, the lean into the load and the carrier's travel.
   */
  export function push<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IPush<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyPush<Instant> {
    return { type: "custodyPush", props };
  }

  /**
   * Cradle a body in the crook of one arm, with an optional sway.
   *
   * @param props The carried body, the arm, the sway and the instant it lies in
   *   the crook.
   * @returns The cradle hold.
   */
  export function cradle<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.ICradle<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyCradle<Instant> {
    return { type: "custodyCradle", props };
  }

  /**
   * Release a held prop into flight.
   *
   * @param props The prop, the releasing hands, the release and where the prop
   *   goes: a target, a velocity, a rebound or the velocity of the hand.
   * @returns The end of the hold and the flight.
   */
  export function prepareLaunch<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.ILaunch<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyLaunch<Instant> {
    return { type: "custodyLaunch", props };
  }

  /**
   * Wind up, throw a held prop and follow through.
   *
   * @param props The prop, the throwing hands, the style, where the prop goes
   *   and the instants.
   * @returns The throw and the flight.
   */
  export function toss<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IToss<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyToss<Instant> {
    return { type: "custodyToss", props };
  }

  /**
   * Open the hand on a launcher it holds back, such as a drawn bowstring.
   *
   * @param props The loosed prop, its line from tail to tip, the hand and the
   *   speed in metres per second.
   * @returns The release and the flight along the prop's own line.
   */
  export function loose<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.ILoose<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyLoose<Instant> {
    return { type: "custodyLoose", props };
  }

  /**
   * Send a prop away with a body part or a held tool.
   *
   * @param props The struck prop, the striking surface, the impact and where
   *   the prop goes: a target, a velocity or a deflection.
   * @returns The impact and the flight.
   */
  export function strike<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IStrike<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyStrike<Instant> {
    return { type: "custodyStrike", props };
  }

  /**
   * Juggle props with both hands in a siteswap pattern.
   *
   * @param props The pattern, its height and dwell, the props, the leading hand,
   *   the count of throws and the first throw.
   * @returns Every throw, flight and catch, and each stated drop.
   */
  export function juggle<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IJuggle<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyJuggle<Instant> {
    return { type: "custodyJuggle", props };
  }

  /**
   * Bend a held pole between its planted tip and the top hand.
   *
   * @param props The pole, its plant, the top hand and the interval.
   * @returns The bent pole.
   */
  export function bend<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IBendPole<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyBend<Instant> {
    return { type: "custodyBend", props };
  }

  /**
   * Wield a held prop as a tool.
   *
   * @param props The prop, its hand, its working point and the sites that give
   *   its line and edge.
   * @returns The tool, for the operations that aim it.
   */
  export function tool(
    props: IAutoMovieMotionHumanCustody.ITool,
  ): IAutoMovieMotionHumanPartCustodyTool {
    return { type: "custodyTool", props };
  }
}
