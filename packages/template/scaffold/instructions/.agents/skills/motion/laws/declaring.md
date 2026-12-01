# Declaring a law

Write a production law for a person with `AutoMovieMotionHumanAuthoring.law` from `@automovie/motions`, the entry the shipped laws use. The law states choices; the authoring owners compute the motion, and the vocabulary composes their parts, so the law inherits their refusals, events, contact windows and defaults report.

## Reading the authoring surface

The installed packages document every authoring item in its JSDoc, and that JSDoc is the specification. Read it in the installed sources:

- `@automovie/motions`, `src/authoring/`: one owner per mechanism.
  - Its `index.ts` lists every owner.
- `@automovie/interface`, `src/motion/`: the props, parts and plan contracts.
  - Start from `IAutoMovieMotionHumanAuthoring`.

Choose each owner by its summary's statement of what it does and when to use it. Where the summary names a nearer alternative for your case, use that owner. Take each props field's units, frame, range and default from the field's JSDoc. A default names its `AutoMovieMotionHumanDefaults` key.

Before calling a command, read the refusals it lists. Each one names its axis and the fix to apply under [refusals](../compose/refusals.md). Read what skill and seed change in its output alongside [variation](variation.md).

## Writing the law

1. Design the act from the study.
   - Use [law design](law-design.md), [effector goals](effector-goals.md) and [contacts](contacts.md).
2. Declare the law with its name, declared cuts and `plan(context)`.
3. In the plan, build the phases first with `AutoMovieMotionHumanPhases`.
4. Ask an owner for each part, naming the phases' instants.
5. Return the phases, base and parts as the act, with every part unchanged.

A law holds only data, under [what a law holds](law-design.md#what-a-law-holds). With the installed owners, that means:

- Read a frame from `AutoMovieMotionHumanFrame`, never by forward kinematics.
- Time every change with the phases, never with a local easing or jerk curve.
- Leave grips, leans, clearance and steps to the owner of each.
- Never assemble a part by hand.

Take each value from a parameter the scene decides, an owner's default or the study. To use another value than a default, override its key with the citation the override asks for. Beside each value the law states, cite the measurement or decision it realizes under [documenting source](../../development/modules.md#documenting-source).

The plan reports every default it consumed. Read that report after the first run, and record each provisional entry it used as an open measurement in the subject record.

## Registering a complete gait

When the act is a walk or run with its own gait, return `AutoMovieMotionHumanStep.gait(context, props)` directly from a typed `IAutoMovieMotionHumanActionLaw.plan`. This command supplies the complete plan, including its foot events and contacts. Set `gait.called` to keep the planned step period. A cadence track can still apply its own phase correction. Register and call the gait as described under [placement and checks](#placement-and-checks).

## A missing mechanism

When no owner provides what the beat needs, the gap belongs to the installed packages. Report it as a package defect under [refusals](../compose/refusals.md#when-no-repair-holds), with the beat and the act that needs it. Keep the beat pending rather than writing the mechanism in the production.

A summary that does not say which owner a case needs, or a field that leaves its unit, frame or default unstated, is a package documentation defect. Report it the same way, with the decision you could not make.

## Placement and checks

Place the law under [source layout](../../development/source-layout.md#laws-interactions-and-consequences). Pass it in the `laws` input to `AutoMovieMotionHumanPerformance`, and call it under its own name through `AutoMovieMotionHumanChain.extend`. Test it under [motion checks](../../development/testing.md#motion-checks), and review its frames under [verification](verification.md#frame-review).
