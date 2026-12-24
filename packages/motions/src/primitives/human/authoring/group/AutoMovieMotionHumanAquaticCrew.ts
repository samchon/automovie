import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanAquaticCrew,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanBase } from "../locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../pose/AutoMovieMotionHumanTrunk";

/** Contacts for the bow and stroke rowers of a double scull. */
export namespace AutoMovieMotionHumanAquaticCrew {
  /** Authored trunk angles relative to upright, in degrees. */
  export interface IProps<
    Instant extends string,
  > extends IAutoMovieMotionHumanAquaticCrew.IProps<Instant> {
    readonly lean: { readonly catch: number; readonly finish: number };
  }

  /**
   * Keep both rowers on their seats, stretchers and handles while the hull's
   * drive moves them.
   *
   * @param props The oared hull, both rowers' sites and the rowed interval.
   * @returns For each station, the seated base, the trunk's leans and the two grips.
   * @todo Waits for one lean that goes through several angles at named instants.
   *   Three leans that overlap in time make one swing here. Waits also for a
   *   seated pelvis that tilts on its seat: the measured stroke swings the trunk
   *   from the hips, the spine alone cannot follow it, and the compiler refuses it.
   */
  export function prepareScull<Instant extends string>(
    props: IProps<Instant>,
  ): IAutoMovieMotionHumanAquaticCrew.IStations<
    IAutoMovieMotionHumanAquaticCrew.IRower<Instant>
  > {
    return {
      bow: rower(props.crew.bow),
      stroke: rower(props.crew.stroke),
    };

    function rower(
      station: IAutoMovieMotionHumanAquaticCrew.IStation,
    ): IAutoMovieMotionHumanAquaticCrew.IRower<Instant> {
      const { hull, start, extraction, end, lean } = props;
      const site = (id: string): IAutoMovieMotionFrameTargetSite => ({
        type: "site",
        entity: hull,
        site: id,
      });
      const drive = { start, end: extraction };
      const recovery = { start: extraction, end };
      return {
        performer: station.performer,
        base: AutoMovieMotionHumanBase.ride<Instant>({
          site: site(station.seat),
          posture: "seat",
          share: 0,
          feet: { left: site(station.leftFoot), right: site(station.rightFoot) },
        }),
        trunk: [
          AutoMovieMotionHumanTrunk.lean<Instant>({
            share: "spine",
            toward: { type: "heading", azimuth: 0 },
            angle: lean.catch,
            ...drive,
            rise: 0,
            fall: drive,
          }),
          AutoMovieMotionHumanTrunk.lean<Instant>({
            share: "spine",
            toward: { type: "heading", azimuth: 180 },
            angle: lean.finish,
            start,
            end,
            rise: drive,
            fall: recovery,
          }),
          AutoMovieMotionHumanTrunk.lean<Instant>({
            share: "spine",
            toward: { type: "heading", azimuth: 0 },
            angle: lean.catch,
            ...recovery,
            rise: recovery,
            fall: 0,
          }),
        ],
        grips: [
          AutoMovieMotionHumanGrip.on<Instant>({
            side: "left",
            time: start,
            target: site(station.leftGrip),
          }),
          AutoMovieMotionHumanGrip.on<Instant>({
            side: "right",
            time: start,
            target: site(station.rightGrip),
          }),
        ],
      };
    }
  }
}
