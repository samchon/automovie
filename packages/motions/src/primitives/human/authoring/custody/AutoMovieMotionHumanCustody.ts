import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPartCustodyBend,
  IAutoMovieMotionHumanPartCustodyCarry,
  IAutoMovieMotionHumanPartCustodyCradle,
  IAutoMovieMotionHumanPartCustodyGive,
  IAutoMovieMotionHumanPartCustodyJuggle,
  IAutoMovieMotionHumanPartCustodyLaunch,
  IAutoMovieMotionHumanPartCustodyLoose,
  IAutoMovieMotionHumanPartCustodyMove,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPartCustodyPush,
  IAutoMovieMotionHumanPartCustodyReceive,
  IAutoMovieMotionHumanPartCustodyRegrip,
  IAutoMovieMotionHumanPartCustodyShare,
  IAutoMovieMotionHumanPartCustodyStrike,
  IAutoMovieMotionHumanPartCustodyTool,
  IAutoMovieMotionHumanPartCustodyTransfer,
  IAutoMovieMotionHumanPartFreeHand,
  IAutoMovieMotionHumanPartHoldsProp,
  IAutoMovieMotionHumanPartMoveHeld,
  IAutoMovieMotionHumanPartWithdraw,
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
   * Give a prop another holder at one instant, without moving a body.
   *
   * Use it when a hand takes a prop that its holder does not offer, when the
   * holder loses it, or when another prop takes it up. Close the taking hand
   * with `AutoMovieMotionHumanGrip.on` and open the losing one with
   * `AutoMovieMotionHumanHand.shape`.
   *
   * @param props The prop, its new holder and the instant.
   * @returns The transfer.
   */
  export function transfer<Instant extends string>(
    props: IAutoMovieMotionHumanCustody.ITransfer<Instant>,
  ): IAutoMovieMotionHumanPartCustodyTransfer<Instant> {
    return { type: "custodyTransfer", props };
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
   * @todo Waits for digits that find a new hold while the prop stays in the hand,
   *   and for an exchange between the hands. The compiler solves a `twist` alone,
   *   in which hand and prop turn as one, and refuses the other changes.
   */
  export function regrip<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IRegrip<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyRegrip<Instant> {
    return { type: "custodyRegrip", props };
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
   * Bend a held, hinged pole between a tip planted on a target and the top
   * hand's grip, as a vaulting pole bends.
   *
   * Over the interval the tip stays on `plant` and the pole runs through the top
   * hand, straight above it. The pole keeps its hold.
   *
   * @param props The pole, where its tip is planted, the top hand and the
   *   interval.
   * @returns The bend of the pole's hinges.
   */
  export function bend<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IBend<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyBend<Instant> {
    return { type: "custodyBend", props };
  }

  /**
   * Release a held prop into flight.
   *
   * @param props The prop, the releasing hands, the release, where the prop
   *   goes (a target, a velocity, a rebound or the velocity of the hand) and
   *   the optional swing that throws it.
   * @returns The end of the hold and the flight.
   */
  export function prepareLaunch<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.ILaunch<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyLaunch<Instant> {
    return { type: "custodyLaunch", props };
  }

  /**
   * Loose a prop from a launcher, such as an arrow from a drawn bowstring or a
   * bullet out of a muzzle.
   *
   * @param props The loosed prop, the line it leaves along, its speed in metres
   *   per second and the hand that opens, if one does.
   * @returns The release and the flight along that line.
   */
  export function loose<Instant extends string>(
    props: IAutoMovieMotionHumanCustody.ILooseProps<Instant>,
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

  /**
   * Do one thing with a hand that holds a prop as the action is entered, and
   * another with a hand that does not.
   *
   * @param props The hand, the prop and the operation for each case. Without
   *   `otherwise` a hand that does not hold the prop does nothing.
   * @returns The choice, which the compiler makes at the entry.
   */
  export function holdsProp<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanPartHoldsProp<Instant>, "type">,
  ): IAutoMovieMotionHumanPartHoldsProp<Instant> {
    return { type: "holdsProp", ...props };
  }

  /**
   * Do something only with a hand that holds nothing as the action is entered.
   *
   * @param side The hand.
   * @param operation What it does when it is free. A hand that holds something
   *   keeps its hold instead.
   * @returns The condition, which the compiler reads at the entry.
   */
  export function freeHand<Instant extends string>(
    side: AutoMovieHumanSide,
    operation: IAutoMovieMotionHumanPartFreeHand<Instant>["operation"],
  ): IAutoMovieMotionHumanPartFreeHand<Instant> {
    return { type: "freeHand", side, operation };
  }

  /**
   * Move a prop that some hand holds as the action is entered.
   *
   * Use {@link move} when the author names the hand that leads.
   *
   * @param held The performer, the prop, the input a missing hold is refused on
   *   and the hand that has to hold it, either one when absent.
   * @param props The prop's poses, their frame and the other hand's optional
   *   grip.
   * @returns The movement, led by the hand that holds the prop.
   */
  export function moveHeld<Instant extends string>(
    held: IAutoMovieMotionHumanPartMoveHeld.IHeld<Instant>,
    props: IAutoMovieMotionHumanPartMoveHeld.IProps<Instant>,
  ): IAutoMovieMotionHumanPartMoveHeld<Instant> {
    return { type: "moveHeld", held, props };
  }

  /**
   * Draw a gripped prop out of what carries it, along the carrier's own slide.
   *
   * @param props The prop, the carrier with its socket and opening, the hand and
   *   the instants the draw starts and leaves the opening.
   * @returns The guided draw, after which the hand has the prop.
   * @todo Waits for a prop that travels along the slide of what carries it while a
   *   hand holds it. The compiler reads this declaration and solves no draw yet.
   */
  export function withdraw<Instant extends string>(
    props: IAutoMovieMotionHumanPartWithdraw.IProps<Instant>,
  ): IAutoMovieMotionHumanPartWithdraw<Instant> {
    return { type: "withdraw", props };
  }
}
