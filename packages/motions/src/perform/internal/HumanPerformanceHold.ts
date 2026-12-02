import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanCustody } from "./IHumanCustody";
import { prepareSelectHumanCustody } from "./selectHumanCustody";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { prepareReadHumanGrips } from "./readHumanGrips";
import { prepareGuideHumanSharedCarry } from "./guideHumanSharedCarry";
import { refuseHumanMissing } from "./refuseHumanMissing";
import { prepareRefuseHumanMountCycle } from "./refuseHumanMountCycle";
import { HumanPropFlight } from "./HumanPropFlight";
import { HumanPropHold } from "./HumanPropHold";

import { prepareHumanHoldCarrier } from "./prepareHumanHoldCarrier";
import { refuseHumanSharedCarry } from "./refuseHumanSharedCarry";
import { prepareSolveHumanHoldMoved } from "./solveHumanHoldMoved";
import { solveHumanHoldSeat } from "./solveHumanHoldSeat";
import { findHumanProp } from "./findHumanProp";

/*
 * A prop's world frame as the grips that hold it carry it: the reader
 * `HumanPerformanceRead.prepareProp` documents and delegates to, split from it so the
 * hold's reading, with a grip's in-hand motion, has a file of its own.
 *
 * A grip window that declares an in-hand motion (`HumanContactWindow.inHand`)
 * moves the prop within the hand: at a share s of the window, the prop's frame
 * in the hand is the motion's displacement d(s) composed before the offset
 * stored at closure, its position R_d p + t_d and its rotation R_d R, so d(0),
 * the identity, leaves the stored offset unchanged and the prop never jumps
 * when the grip closes.
 */
export namespace HumanPerformanceHold {
  /*
   * A prop's world frame at a film second (`HumanPerformanceRead.prepareProp`).
   * Parameter self: The performance's state.
   * Parameter subject: The prop.
   * Returns: The reader of its frame at a film second, with the performer
   * reading the prop and their own bones, for a prop they may carry.
   * If the selected socket chain revisits a prop at the
   * same film second.
   */
  export function prepareProp(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): (
    t: number,
    own?: IAutoMovieMotionHumanPerformanceHold.IPropOwn,
  ) => IAutoMovieRigidTransform {
    const declared: () => IAutoMovieMotionHumanPerformanceState.IPropState =
      prepareDeclared(self, subject);
    return (
      t: number,
      own?: IAutoMovieMotionHumanPerformanceHold.IPropOwn,
    ): IAutoMovieRigidTransform => declared().frame(t, own);
  }

  /*
   * The active mounted carrier, provided no newer flight has taken custody.
   */
  export function prepareMount(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): (
    t: number,
  ) => Pick<IAutoMovieMotionHumanProp.IMounted, MountResult> | undefined {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, subject);
    if (state?.prop.motion !== undefined) return (): undefined => undefined;
    const grips: ReturnType<typeof prepareReadHumanGrips> =
      prepareReadHumanGrips(self, subject);
    const guided: ReturnType<typeof prepareGuideHumanSharedCarry> =
      prepareGuideHumanSharedCarry(state?.sharedCarry ?? []);
    const flying: ReturnType<typeof HumanPropFlight.prepareActive> =
      HumanPropFlight.prepareActive(self, subject);
    return (
      t: number,
    ): Pick<IAutoMovieMotionHumanProp.IMounted, MountResult> | undefined => {
      const custody: IHumanCustody = prepareSelectHumanCustody(grips())(t, false);
      const { active, since } = custody;
      return active?.mount !== undefined &&
        guided(t, custody) === undefined &&
        flying(t, since) === undefined
        ? active.mount
        : undefined;
    };
  }

  /*
   * The hand holding a prop at a film second, by the same custody the frame is
   * read by: the latest grip still holding it, when it is a hand's and no
   * flight has taken the prop since.
   * Parameter self: The performance's state.
   * Parameter subject: The prop.
   * Returns: The reader at a film second of the holding performer and hand, or
   * none.
   */
  export function prepareHolder(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): (t: number) => IAutoMovieMotionHumanPropReader.IHolder | undefined {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, subject);
    if (state?.prop.motion !== undefined) return (): undefined => undefined;
    const grips: ReturnType<typeof prepareReadHumanGrips> =
      prepareReadHumanGrips(self, subject);
    const guided: ReturnType<typeof prepareGuideHumanSharedCarry> =
      prepareGuideHumanSharedCarry(state?.sharedCarry ?? []);
    const flying: ReturnType<typeof HumanPropFlight.prepareActive> =
      HumanPropFlight.prepareActive(self, subject);
    return (
      t: number,
    ): IAutoMovieMotionHumanPropReader.IHolder | undefined => {
      const custody: IHumanCustody = prepareSelectHumanCustody(grips())(t, false);
      const { active, since } = custody;
      const episode:
        | IAutoMovieMotionHumanSharedCarry.IPreparedEpisode
        | undefined = guided(t, custody);
      if (episode !== undefined) {
        let primary: IAutoMovieMotionHumanSharedCarry.IPreparedRole | undefined;
        for (const role of episode.roles)
          if (
            role.start <= t &&
            t < role.end &&
            (primary === undefined || primary.start <= role.start)
          )
            primary = role;
        return primary === undefined || flying(t, since) !== undefined
          ? undefined
          : { subject: primary.subject, side: primary.hand };
      }
      return active === undefined ||
        active.bone !== undefined ||
        active.mount !== undefined ||
        flying(t, since) !== undefined
        ? undefined
        : { subject: active.subject, side: active.side };
    };
  }

  /*
   * The offset a span holds its prop at from its carrier, kept from the span's
   * start: the performance solves it once for every span, in film order, when
   * it is prepared (`IAutoMovieMotionHumanPerformanceState.IGrip.offset`).
   * Parameter self: The performance's state.
   * Parameter subject: The prop.
   * Parameter grips: The prop's spans in film order.
   * Parameter w: The span.
   * Returns: The prop's frame in the carrier's frame.
   */
  export function seat(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
    w: IAutoMovieMotionHumanPerformanceState.IGrip,
  ): IAutoMovieRigidTransform {
    return solveHumanHoldSeat({
      state: self,
      prop: subject,
      grips,
      grip: w,
      time: w.start,
      path: [],
    });
  }

  /* Index independent paths before the placed actions read them. */
  export function indexSharedCarry(
    input: IAutoMovieMotionHumanPerformance.IInput,
    props: readonly IAutoMovieMotionHumanPerformanceState.IPropState[],
  ): void {
    const cast: readonly string[] = input.performers.map(
      ({ subject }) => subject,
    );
    const carried: IAutoMovieMotionHumanPerformanceState.IPropState[] = [];
    for (const episode of input.sharedCarry ?? []) {
      const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
        findHumanProp({ props }, episode.prop);
      const prop: IAutoMovieMotionHumanProp | undefined = state?.prop;
      if (
        state === undefined ||
        prop === undefined ||
        prop.fixed ||
        prop.motion !== undefined ||
        prop.soft !== undefined
      )
        refuseHumanSharedCarry(
          episode,
          "name a movable rigid prop with no independent motion callback",
        );
      const [first, second] = episode.roles;
      if (
        first.subject === second.subject ||
        first.handle === second.handle ||
        first.anchor === second.anchor ||
        episode.roles.some(
          (role) =>
            !cast.includes(role.subject) ||
            !prop.affordances?.some(
              (site) => site.id === role.handle && site.kind === "handle",
            ),
        )
      )
        refuseHumanSharedCarry(
          episode,
          "name two performers, different handles and separate played anchors",
        );
      if (
        episode.start < 0 ||
        episode.start !== Math.min(first.start, second.start) ||
        episode.end !== Math.max(first.end, second.end) ||
        episode.roles.some(
          (role) => role.start > episode.settled || role.end < episode.settled,
        ) ||
        Math.max(first.start, second.start) >= Math.min(first.end, second.end)
      )
        refuseHumanSharedCarry(
          episode,
          "give overlapping grip intervals through settling, with exact first and last seconds",
        );
      const copy: (t: number) => IAutoMovieRigidTransform =
        prepareCopySharedFrame(episode);
      const settled: number = episode.settled;
      const rest: IAutoMovieRigidTransform = copy(settled);
      const prepared: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode = {
        ...episode,
        roles: [{ ...first }, { ...second }],
        frame: (t: number): IAutoMovieRigidTransform =>
          t >= settled
            ? { position: { ...rest.position }, rotation: { ...rest.rotation } }
            : copy(t),
      };
      if (!carried.includes(state)) carried.push(state);
      state.sharedCarry.push(prepared);
    }
    for (const { sharedCarry: episodes } of carried) {
      episodes.sort((a, b) => a.start - b.start);
      for (let i: number = 1; i < episodes.length; ++i)
        if (episodes[i - 1]!.end >= episodes[i]!.start)
          refuseHumanSharedCarry(
            episodes[i]!,
            "place nonoverlapping episodes on separate intervals",
          );
    }
  }

  /*
   * A prop's frame on the actions placed so far, while the schedule is resolved
   * and until the performance prepares it (`prepareHumanPropFrame`): its grips
   * are collected, and a grip's seat solved, for this read.
   * Parameter self: The performance's state.
   * Parameter subject: The prop.
   * Returns: The reader of its frame at a film second, with the performer
   * reading the prop and their own bones, if any, and the socket chain's samples
   * read so far.
   */
  export function preparePlaced(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): (
    t: number,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  ) => IAutoMovieRigidTransform {
    const refuse: ReturnType<typeof prepareRefuseHumanMountCycle> =
      prepareRefuseHumanMountCycle(subject);
    const declared: () => IAutoMovieMotionHumanPerformanceState.IPropState =
      prepareDeclared(self, subject);
    const collected: ReturnType<typeof prepareReadHumanGrips> =
      prepareReadHumanGrips(self, subject);
    const flying: ReturnType<typeof HumanPropFlight.prepareFrame> =
      HumanPropFlight.prepareFrame(self, subject);
    const guided: ReturnType<typeof prepareGuideHumanSharedCarry> =
      prepareGuideHumanSharedCarry(
        findHumanProp(self, subject)?.sharedCarry ?? [],
      );
    return (
      t: number,
      own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
      path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
    ): IAutoMovieRigidTransform => {
      refuse(t, path);

      const prop: IAutoMovieMotionHumanProp = declared().prop;
      if (prop.motion !== undefined) return prop.motion(t);
      const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
        collected();
      const select: ReturnType<typeof prepareSelectHumanCustody> =
        prepareSelectHumanCustody(grips);
      const custody: IHumanCustody = select(t, own !== undefined);
      const { active, steady, released, since } = custody;

      // A launch after the latest grip's start sets the prop flying, and it
      // flies until a later grip takes it (a grip, then a worn bone,
      // then a flight or its rest).
      const flown: IAutoMovieRigidTransform | undefined = flying(t, since);
      if (flown !== undefined) return flown;
      const episode:
        | IAutoMovieMotionHumanSharedCarry.IPreparedEpisode
        | undefined = guided(t, custody);
      if (episode !== undefined) return episode.frame(t);
      const window: IAutoMovieMotionHumanPerformanceState.IGrip | undefined =
        active ?? released;
      if (window === undefined) return prop.frame;
      const time: number = Math.min(t, window.end);
      const visited: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[] =
        [...path, { subject, time: t }];
      function moved(
        w: IAutoMovieMotionHumanPerformanceState.IGrip,
        hand: IAutoMovieRigidTransform,
      ): IAutoMovieRigidTransform {
        return prepareSolveHumanHoldMoved({
          state: self,
          prop: subject,
          grips,
          grip: w,
          time: t,
          path,
        })(time, hand);
      }
      // Carried by the performer reading it: their own body as the read gives it.
      function hold(
        w: IAutoMovieMotionHumanPerformanceState.IGrip,
      ): HumanPropHold.IHand {
        if (
          own === undefined ||
          active === undefined ||
          w.mount !== undefined ||
          w.subject !== own.subject
        ) {
          const hand: IAutoMovieRigidTransform = prepareHumanHoldCarrier(self, w)(
            time,
            own,
            visited,
          );
          return { offset: moved(w, hand), hand };
        }
        const body: IAutoMovieMotionHumanBody = HumanPerformanceRead.person(
          self,
          own.subject,
        ).performer.body;
        const bone: AutoMovieHumanoidBone =
          w.bone ??
          body.surfaces.sockets[w.side === "left" ? "gripLeft" : "gripRight"]
            .bone;
        const hand: IAutoMovieRigidTransform = HumanPropHold.prepareFrame(
          body,
          w,
        )(own.bones(AutoMovieEngineBoneIndex[bone]));
        return { offset: moved(w, hand), hand };
      }
      // Taken in both of the performer's hands at once, it is one rigid thing
      // between the two fists; a hand closing on it later only steadies it.
      if (
        steady !== undefined &&
        window === active &&
        Math.abs(steady.start - active.start) <= 1e-6
      )
        return HumanPropHold.fit(hold(window), hold(steady));

      // Freeze the same fitted pose when a simultaneous two-hand grip ends,
      // rather than changing to one hand's implied pose at the release.
      if (
        active === undefined &&
        window.bone === undefined &&
        window.mount === undefined
      ) {
        const ending: IHumanCustody = select(time, false);
        if (
          ending.active?.end === time &&
          ending.steady?.end === time &&
          Math.abs(ending.active.start - ending.steady.start) <= 1e-6
        )
          return HumanPropHold.fit(hold(ending.active), hold(ending.steady));
      }
      const { offset, hand } = hold(window);
      return {
        position: AutoMovieEngineVector3.add(
          hand.position,
          AutoMovieEngineQuaternion.rotateVector(hand.rotation, offset.position),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(hand.rotation, offset.rotation),
        ),
      };
    };
  }
}

/*
 * A declared prop's state; a subject the performance declares no prop under is
 * refused where it is read.
 */
function prepareDeclared(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): () => IAutoMovieMotionHumanPerformanceState.IPropState {
  const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, subject);
  return (): IAutoMovieMotionHumanPerformanceState.IPropState => {
    if (state === undefined)
      throw refuseHumanMissing("prop", subject, [
        ...self.props.map(({ prop }): string => prop.subject),
      ]);
    return state;
  };
}

/* A fresh reader result cannot change the stored settled frame. */
function prepareCopySharedFrame(
  episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode,
): (t: number) => IAutoMovieRigidTransform {
  return (t: number): IAutoMovieRigidTransform => {
    const { position, rotation } = episode.frame(t);
    if (
      Math.abs(Math.hypot(rotation.x, rotation.y, rotation.z, rotation.w) - 1) >
      1e-8
    )
      refuseHumanSharedCarry(episode, "supply a unit rotation");
    return { position: { ...position }, rotation: { ...rotation } };
  };
}

/*
 * The alternatives of `MountResult`'s site.
 */
type MountResult = "prop" | "point";
