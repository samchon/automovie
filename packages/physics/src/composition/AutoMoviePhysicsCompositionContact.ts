import type {
  IAutoMovieConstraintError,
  IAutoMovieContactReceipt,
  IAutoMovieMark,
  IAutoMovieMarkContacts,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMovieResult,
} from "@automovie/interface";

/** Draw the solved contacts of one time as inspection marks. */
export namespace AutoMoviePhysicsCompositionContact {
  /**
   * Prepare the solved contacts acting at one time as inspection marks: for
   * each contact, one arrow per collider at the contact point, along the force
   * that collider receives, as long as the mean force times a stated scale.
   *
   * A receipt acts at `t` when the solver measured it: its latest
   * completed step at or before `t`, within that step's duration, has a
   * positive finite impulse and no positive separation. Both arrows start at
   * that step's point and are `metresPerNewton` times the step's mean force,
   * its impulse over its duration, long. The first collider's arrow points
   * against the step's normal and the second collider's along it, because the
   * normal runs from the first toward the second and each is pushed away from
   * the other. Geometric receipts, which assert no impulse, draw nothing.
   *
   * Each mark has kind `contact`, label `contact force`, colour teal `00c2a8`
   * and the path `<body>/<bone>/contact/<receipt id>` of the collider it acts
   * on, first collider first, in world metres and unanchored, so selecting a
   * body selects the force it received whatever order the receipt names the
   * pair in. A collider's mark is flagged when `ownership` shows its segment
   * dynamic at the step, its segment's latest event at or before the step being
   * `dynamic`, and the step states that it received none of the solved impulse,
   * as when an exaggerated mode's response rounds the impulse to zero: the
   * solver measured a force that body never felt. The compliant solver gives a
   * static or kinematic side no impulse by design and states zero for it, so
   * such a side, including a segment without history such as the floor, is
   * never flagged; a step without the statement is a direct native measurement
   * and is not flagged; without `ownership` no mark is flagged, because a
   * stated zero alone cannot tell a rounded dynamic body from a static one.
   *
   * A rigid impact arrests a body within one step, so its mean force can be
   * tens of times its resting weight and no single scale draws both inside a
   * frame. With `maximumLength`, an arrow that would be longer keeps its
   * direction and is drawn at that length under kind `contact/clamped`, colour
   * dark teal `007a6a` and label `contact force clamped at <length> m (at least
   * <length / metresPerNewton> N)`, so a clamped arrow is never read at its
   * drawn length; `marks=contact` still selects it, because the kind lies
   * beneath `contact`. Clamping is not an anomaly and leaves the flag to the
   * transfer rule.
   *
   * It throws for a scale or a maximum length that is not positive and for an
   * acting step without a positive duration.
   *
   * @param props.receipts Contact episodes, as the composition's contact
   *   measurement and the solver record them.
   * @param props.metresPerNewton Arrow length per newton of mean force.
   * @param props.maximumLength Optional longest drawn arrow in metres.
   * @param props.ownership Optional ownership history of the same performance,
   *   which decides which sides are dynamic.
   * @returns The reader of the drawn film time, seconds: two marks per acting
   *   contact, in the receipts' order.
   */
  export function prepareMarkContacts(
    props: Omit<IAutoMovieMarkContacts.IProps, "time">,
  ): (t: number) => IAutoMovieMark[] {
    const prepared = prepareMarkContactsOutcome(props);
    if (!prepared.success) throw new Error(prepared.errors[0]!.reason);
    return (t) => {
      const sampled = prepared.value(t);
      if (!sampled.success) throw new Error(sampled.errors[0]!.reason);
      return sampled.value;
    };
  }

  /** Prepare inspection marks with located findings and independently sampled marks. */
  export function prepareMarkContactsOutcome(
    props: Omit<IAutoMovieMarkContacts.IProps, "time">,
  ): IAutoMovieResult<SampleMarks, IAutoMovieConstraintError, null> {
    const errors: IAutoMovieConstraintError[] = [];
    if (props.metresPerNewton <= 0)
      errors.push(markRange(
        "$input.metresPerNewton",
        props.metresPerNewton,
        `markAutoMovieContacts: metres per newton ${props.metresPerNewton} is not positive`,
        "Use a positive length in metres per newton",
      ));
    const maximum: number | undefined = props.maximumLength;
    if (maximum !== undefined && maximum <= 0)
      errors.push(markRange(
        "$input.maximumLength",
        maximum,
        `markAutoMovieContacts: maximum length ${maximum} is not positive`,
        "Use a positive maximum arrow length in metres",
      ));
    if (errors.length !== 0) return { success: false, value: null, errors };
    const clamped: string =
      maximum === undefined
        ? ""
        : `contact force clamped at ${maximum} m (at least ${Number((maximum / props.metresPerNewton).toPrecision(3))} N)`;

    const episodes: readonly IContactEpisode[] = props.receipts.flatMap(
      (receipt: IAutoMovieContactReceipt, index: number): IContactEpisode[] =>
        receipt.source !== "solver"
          ? []
          : [
              {
                receipt,
                index,
                steps: receipt.samples ?? [],
                sides: (["a", "b"] as const).map(
                  (side: "a" | "b"): IContactSide => ({
                    side,
                    path: `${receipt[side].body}/${receipt[side].bone}/contact/${receipt.id}`,
                    dynamic: prepareDynamic(
                      props.ownership,
                      receipt[side].body,
                      receipt[side].bone,
                    ),
                  }),
                ),
              },
            ],
    );
    const sample: SampleMarks = (t) => {
      const marks: IAutoMovieMark[] = [];
      const errors: IAutoMovieConstraintError[] = [];
      for (const { receipt, index, steps, sides } of episodes) {
        let stepIndex = steps.length - 1;
        while (stepIndex >= 0 && steps[stepIndex]!.start > t + 1e-9)
          --stepIndex;
        const step = steps[stepIndex];
        if (step === undefined || step.impulse <= 0 || step.separation > 0)
          continue;
        if (step.end <= step.start) {
          errors.push(markRange(
            `$input.receipts[${index}].samples[${stepIndex}].end`,
            step.end,
            `markAutoMovieContacts: contact ${receipt.id} has a step without a positive duration`,
            `Use a step end later than its start at ${step.start} seconds`,
          ));
          continue;
        }
        if (t >= step.end) continue;
        const scaled: number =
        (step.impulse / (step.end - step.start)) * props.metresPerNewton;

      // Past the stated maximum the arrow keeps its direction and declares its clamp in its kind.
        const clamp: boolean = maximum !== undefined && scaled > maximum;
        const length: number = clamp ? maximum! : scaled;

      // The normal runs from a toward b, so a is pushed against it and b along it.
        for (const { side, path, dynamic } of sides) {
          const sign: number = side === "a" ? -length : length;
          marks.push({
          path,
          kind: clamp ? "contact/clamped" : "contact",
          label: clamp ? clamped : "contact force",
          color: clamp ? 0x007a6a : 0x00c2a8,
          shape: {
            type: "arrows",
            origins: [step.point.x, step.point.y, step.point.z],
            vectors: [
              step.normal.x * sign,
              step.normal.y * sign,
              step.normal.z * sign,
            ],
          },
          // A stated zero is an anomaly only for a side that was dynamic and so was owed the impulse.
          flagged:
            step.appliedImpulse?.[side] === 0 && dynamic(step.start),
          anchor: null,
        });
        }
      }
      return errors.length === 0
        ? { success: true, value: marks }
        : { success: false, value: marks.length === 0 ? null : marks, errors };
    };
    return { success: true, value: sample };
  }

  type SampleMarks = (t: number) => IAutoMovieResult<
    IAutoMovieMark[],
    IAutoMovieConstraintError,
    IAutoMovieMark[] | null
  >;

  function markRange(
    path: string,
    value: number,
    reason: string,
    fix: string,
  ): IAutoMovieConstraintError {
    return {
      domain: "constraint",
      kind: "range",
      severity: "error",
      path,
      value,
      expected: fix,
      reason,
      fix,
    };
  }

  /*
   * One solved contact's steps and its two sides.
   */
  interface IContactEpisode {
    receipt: IAutoMovieContactReceipt;
    index: number;
    steps: NonNullable<IAutoMovieContactReceipt["samples"]>;
    sides: readonly IContactSide[];
  }

  /*
   * One side of a contact: its mark's path and whether it is dynamic at a time.
   */
  interface IContactSide {
    side: "a" | "b";
    path: string;
    dynamic: (t: number) => boolean;
  }

  /*
   * Prepare whether a segment's latest ownership event at or before a time is
   * dynamic; no history means static.
   */
  function prepareDynamic(
    ownership: IAutoMovieMarkContacts.IProps["ownership"],
    body: string,
    bone: string,
  ): (t: number) => boolean {
    const history: readonly IAutoMoviePhysicalOwnershipEvent[] = (
      ownership ?? []
    ).filter(
      (event: IAutoMoviePhysicalOwnershipEvent): boolean =>
        event.body === body && event.bone === bone,
    );
    return (t: number): boolean => {
      let kind: IAutoMoviePhysicalOwnershipEvent["kind"] | undefined;
      for (const event of history)
        if (event.time <= t + 1e-9) kind = event.kind;
      return kind === "dynamic";
    };
  }
}
