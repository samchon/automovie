import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieComposition,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanAudit,
  IAutoMovieMotionHumanAuditMeasure,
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

import { describeHumanMotionAudit } from "../../../../packages/motions/src/internal/human-motion-verdict/describeHumanMotionAudit";
import { runHumanMotionAudit } from "../../../../packages/motions/src/internal/human-motion-verdict/runHumanMotionAudit";
import { readHumanAuditSampleTimes } from "../../../../packages/motions/src/internal/motion-audit-timing/readHumanAuditSampleTimes";
import { motionHumanFrame } from "./motionHumanFrame";

/**
 * Shared readers for action-law tests: build a trained performance, remember
 * its displayed frames, locate an event, measure adjacent-frame travel and
 * return complaints from a whole audit or a stated condition. A condition can
 * build its label only on failure. Callers gather these complaints into their
 * own assertions.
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

  /**
   * The farthest a bone's joint centre travels between two neighbouring
   * instants of the grid, over the whole film.
   *
   * @param film The film.
   * @param subject The subject.
   * @param bone The bone.
   * @param rate Grid samples per second.
   * @returns Metres per grid interval, the start of the interval and the bone.
   */
  export function travel(
    film: IFilm,
    subject: string,
    bone: AutoMovieHumanoidBone,
    rate: number = 24,
  ): IAutoMovieMotionHumanAuditMeasure {
    const times: number[] = readHumanAuditSampleTimes(0, film.end, rate);
    const read = film.bones(subject);
    const slot: number = AutoMovieCoreBoneIndex[bone];
    function at(t: number): IAutoMovieVector3 {
      return read(t)[slot]!.worldPosition;
    }
    let worst: IAutoMovieMotionHumanAuditMeasure = {
      value: 0,
      time: 0,
      where: bone,
    };
    for (let i: number = 0; i + 1 < times.length; i++) {
      const a: IAutoMovieVector3 = at(times[i]!);
      const b: IAutoMovieVector3 = at(times[i + 1]!);
      const value: number = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      if (value > worst.value) worst = { value, time: times[i]!, where: bone };
    }
    return worst;
  }

  /**
   * The generic audit of a subject, as complaints.
   *
   * @param film The film.
   * @param label What the complaints are prefixed with.
   * @param subject The subject.
   * @param body Their body.
   * @param options The audit's options.
   * @returns Empty when clean, otherwise one prefixed summary with at most four
   *   deepest pair examples.
   */
  export function audit(
    film: IAutoMovieMotionHumanAuditMotionType,
    label: string,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    options: IAutoMovieMotionHumanAudit.IOptions = {},
  ): string[] {
    const report: IAutoMovieMotionHumanAudit.IReport =
      runHumanMotionAudit(film, subject, body, options);
    return report.findings.length === 0
      ? []
      : [
          `${label}: ${describeHumanMotionAudit(report)}${
            report.pairs.length === 0
              ? ""
              : ` [${report.pairs
                  .slice(0, 4)
                  .map(
                    (
                      p: IAutoMovieMotionHumanAudit.IReport["pairs"][number],
                    ): string =>
                      `${p.a} in ${p.b} ${(p.depth * 1000).toFixed(1)} mm at ${p.time.toFixed(2)} s`,
                  )
                  .join(", ")}]`
          }`,
        ];
  }

  /**
   * A complaint when a condition does not hold. The label may be given as a
   * function, so a label that resolves poses or formats numbers only to
   * describe a failure is built only when the condition fails.
   *
   * @param label What is expected, with its measured numbers, or what builds
   *   it.
   * @param holds Whether it holds.
   * @returns The label when it does not hold; empty when it does.
   */
  export function expect(
    label: string | (() => string),
    holds: boolean,
  ): string[] {
    return holds ? [] : [typeof label === "string" ? label : label()];
  }
}
