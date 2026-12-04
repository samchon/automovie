import type { IHumanQuinticSegmentSegment } from "../../posture/internal/IHumanQuinticSegmentSegment";

/*
 * A timed rest-to-rest piece, its time from zero at its start
 * (`parametrizeHumanKnots`).
 */
export interface IHumanKnotTimingTimed {
  /*
   * Each knot's path parameter, from zero.
   */
  stations: number[];

  /*
   * The geometric path over each knot interval, with endpoints on its local
   * path coordinate.
   */
  segments: IHumanQuinticSegmentSegment[];

  /*
   * The TOPP-RA gridpoints in s, the stations among them.
   */
  gridpoints: number[];

  /*
   * The instant each gridpoint is reached, seconds (`ConstAccel::m_ts`).
   */
  times: number[];

  /*
   * The path velocity ṡ at each gridpoint (`m_vs`).
   */
  velocities: number[];

  /*
   * The path acceleration over each grid interval (`m_us`).
   */
  accelerations: number[];

  /*
   * The piece's end, seconds from its start.
   */
  end: number;
}
