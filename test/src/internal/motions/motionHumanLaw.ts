import type {
  IAutoMovieComposition,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanAuditMotion as IAutoMovieMotionHumanAuditMotionType,
  IAutoMovieMotionHumanAuditTiming,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPerformance,
  type AutoMovieMotionHumanChain,
} from "@automovie/motions";

import { motionHumanFrame } from "./motionHumanFrame";

/**
 * Build a trained performance, cache its displayed frames and locate events
 * for physical support measurements.
 *
 * Measures of one film share its actual FK frames, checked on first read for
 * nonempty bones, finite world positions and finite unit local and world
 * rotations. The film owns this memory; it does not replace the performance or
 * decide whether an action met its intent.
 */
export namespace motionHumanLaw {
  /**
   * An actual performance with per-film remembered displayed frames.
   */
  export interface IFilm extends IAutoMovieMotionHumanAuditMotionType {
    /** The performance itself. */
    performance: IAutoMovieMotionHumanPerformance.IView;

    /**
     * Placed actions with their motion and timing declarations.
     */
    segments(subject: string): readonly (
      IAutoMovieMotionHumanAuditMotionType.ISpan & IAutoMovieMotionHumanAuditTiming.ISpan
    )[];
  }

  /**
   * A performance of people standing at their places, trained.
   *
   * @param seed The seed.
   * @param performers Each subject's body, floor point (the origin when absent)
   *   and heading (+Z when absent).
   * @param composition What they do.
   * @param props The props, none when absent.
   * @returns The film of the performance.
   * @throws {Error} When the public performance refuses its input or its film
   *   duration is invalid.
   */
  export function perform(
    seed: string,
    performers: readonly {
      subject: string;
      body: IAutoMovieMotionHumanBody;
      at?: IAutoMovieVector3;
      yaw?: number;
    }[],
    composition: IAutoMovieComposition | AutoMovieMotionHumanChain,
    props: readonly IAutoMovieMotionHumanProp[] = [],
  ): IFilm {
    return film(
      new AutoMovieMotionHumanPerformance({
        seed,
        performers: performers.map(
          (p: (typeof performers)[number]): IAutoMovieMotionHumanPerformer => ({
            subject: p.subject,
            body: p.body,
            at: p.at ?? { x: 0, y: 0, z: 0 },
            yaw: p.yaw ?? 0,
            proficiency: { type: "level", level: "trained" as const },
          }),
        ),
        props: [...props],
        composition: "node" in composition ? composition.node : composition,
      }),
    );
  }

  /**
   * A performance as a film whose bones reader validates each actual displayed
   * frame before returning it and remembers successful reads.
   *
   * @param performance The performance.
   * @returns The film.
   * @throws {Error} When duration is nonfinite or negative, a queried second is
   *   nonfinite, or the displayed frame fails motionHumanFrame.
   */
  export function film(
    performance: IAutoMovieMotionHumanPerformance.IView,
  ): IFilm {
    const end: number = performance.end;
    if (!Number.isFinite(end) || end < 0)
      throw new Error(`invalid film duration ${end}`);
    const readers = new Map<string, (t: number) => IAutoMovieResolvedBones>();
    const spans = new Map<string, ReturnType<IFilm["segments"]>>();
    return {
      performance,
      end,
      segments: (subject: string): ReturnType<IFilm["segments"]> => {
        const known = spans.get(subject);
        if (known !== undefined) return known;
        const placed: ReturnType<IFilm["segments"]> = performance
          .segments(subject)
          .map(({ name, offset, entryTime, end, motion }) => ({
            name,
            offset,
            entryTime,
            end,
            plan: {
              end: motion.end,
              events: motion.events,
              contacts: motion.contacts,
              ...(motion.decisive === undefined ? {} : { contact: motion.decisive }),
              ...(motion.physical === undefined ? {} : { physical: motion.physical }),
              ...(motion.physicalWindow === undefined
                ? {}
                : { physicalWindow: motion.physicalWindow }),
              ...(motion.balanceWindow === undefined
                ? {}
                : { balanceWindow: motion.balanceWindow }),
            },
          }));
        spans.set(subject, placed);
        return placed;
      },
      bones: (subject: string): ((t: number) => IAutoMovieResolvedBones) => {
        const existing = readers.get(subject);
        if (existing !== undefined) return existing;
        const read = performance.bones(subject);
        const frames = new Map<number, IAutoMovieResolvedBones>();
        const checked = (seconds: number): IAutoMovieResolvedBones => {
          if (!Number.isFinite(seconds))
            throw new Error(`${subject} has nonfinite film second ${seconds}`);
          const known = frames.get(seconds);
          if (known !== undefined) return known;
          const bones = read(seconds);
          motionHumanFrame(bones, `${subject} at ${seconds} s`);
          frames.set(seconds, bones);
          return bones;
        };
        readers.set(subject, checked);
        return checked;
      },
    };
  }

  /**
   * The film second of a named event of a subject's first action that has it.
   *
   * @param film The film.
   * @param name The event.
   * @param subject The subject.
   * @returns Film seconds.
   * @throws {Error} When no action of the subject has the event.
   */
  export function event(
    film: IFilm,
    name: string,
    subject: string = "a",
  ): number {
    for (const segment of film.performance.segments(subject)) {
      const found: IAutoMovieMotionEvent | undefined = segment.motion.events.find(
        (e: IAutoMovieMotionEvent): boolean => e.name === name,
      );
      if (found !== undefined) return segment.offset + found.time;
    }
    throw new Error(`${subject} has no event ${name}`);
  }
}
