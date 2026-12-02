# Declaring a row or law

Name a fitted set of an installed action's parameters when several callers share it. Declare a template when installed commands can express an action the available templates leave open.

## Rows

Use a named playing with the installed template and the fitted values in `params`. Keep the template's parameter and refusal checks.

## Reading the authoring surface

Write an `IAutoMovieMotionHumanTemplate` that prepares motion from its context. Combine command outputs with `AutoMovieMotionHumanAuthoring.prepare` from `@automovie/motions`. The commands supply their refusals, events and contact windows.

The installed packages document every authoring item in its JSDoc, and that JSDoc is the specification. Read it in the installed sources:

- `@automovie/motions`, `src/authoring/`: one owner per mechanism.
  - Its `index.ts` lists every owner.
- `@automovie/interface`, `src/motion/`: the props, parts and plan contracts.
  - Start from `IAutoMovieMotionHumanAuthoring`.

Choose each owner by its summary's statement of what it does and when to use it. Where the summary names a nearer alternative for your case, use that owner. Take each props field's units, frame, range and default from the field's JSDoc. A default names its `AutoMovieMotionHumanDefaults` key.

Before calling a command, read its documented refusals for the axis and fix each names. Read what skill and seed change in its output alongside [variation](variation.md).

## Writing the law

1. Design the act from the study.
   - Use [law design](law-design.md), [effector goals](effector-goals.md) and [contacts](contacts.md).
2. Define the template's context parameters and admitted cuts.
3. In the plan, build the phases first with `AutoMovieMotionHumanPhases`.
4. Ask an owner for each part, naming the phases' instants.
5. Pass the phases, base and unchanged parts to `prepare`.

A law holds only data, under [what a law holds](law-design.md#what-a-law-holds). With the installed owners, that means:

- Read a frame from `AutoMovieMotionHumanFrame`, never by forward kinematics.
- Time every change with the phases, never with a local easing or jerk curve.
- Leave grips, leans, clearance and steps to the owner of each.
- Never assemble a part by hand.

`AutoMovieMotionHumanPhases` moves from one instant to the next on the minimum-jerk profile of unconstrained reaches ([Flash and Hogan 1985](https://pubmed.ncbi.nlm.nih.gov/4020415/)). When the depicted act's endpoint conditions differ, time its phases from measurements of that act. For a fast act, take the segments' order and contact speed from its measurements ([Putnam 1993](https://pubmed.ncbi.nlm.nih.gov/8505347/)).

Take each value from a parameter the scene decides, an owner's default or the study. To use another value than a default, override its key with the citation the override asks for. Beside each value the law states, cite the measurement or decision it realizes under [documenting source](../../development/modules.md#documenting-source).

The plan reports every default it consumed. Read that report after the first run, and record each provisional entry it used as an open measurement in the subject record.

## Registering a complete gait

For a custom walk or run, prepare the gait once with `AutoMovieMotionHumanStep.gait`. Derive the phases from its end and use its foot events and contacts. Set `gait.called` to keep the planned step period. A cadence track can still apply its phase correction.

## A missing mechanism

When no owner provides what the beat needs, report a defect to the package owner. Include the beat, the act that needs the mechanism and any refusal or observed failure. Keep the beat pending until the package supplies the mechanism.

A package documentation defect is a summary that does not say which owner a case needs. So is a field that leaves its unit, frame or default unstated. Report it the same way, with the decision you could not make.

## Registration

Place the named playing or template under [source layout](../../development/source-layout.md#laws-interactions-and-consequences). Pass the playing to `AutoMovieMotionHumanChain.play` with its name, template function and parameters.

Test a law under [motion checks](../../development/testing.md#motion-checks), and review its frames under [verification](verification.md#frame-review).
