# Design a physical solver

Give sheets, cords, volumes and rigid bodies one solver each. Use the same solver for a body's free-flight impacts and coupled motion.

Use the general sheet solver for carried and worn sheets in place of any separate carry solver. Take friction from the declared fabric properties.

## Parameters

- Take shapes, masses, joints, materials, contacts, loads and gravity from the caller.
- Derive other parameters from masses, lengths and time steps.
- Replace fixed margins in metres with derived values unless the caller specifies the margin or a [contact default](../dynamics/contact.md) applies.
- Preserve conservation laws and requested tolerances.

## Correct a law

Correct misread inputs or missing couplings for all matter of the same kind. Never tune a branch, option or value to one subject.

Add a term only for an effect missing from the required picture, physical result or check.

## Choose the response

Honor [declared loose-part simulation](../dynamics/loose-parts.md#simulate) even when a path prescribes the carrier's motion. Supply that motion to the solver as a known input. Never solve for the lift or thrust carrying a body.

For other responses, [simulate](../../../../../.agents/skills/optimization/work.md#method) only what no declared path, cycle, lag, constraint or channel supplies.

Treat wind and water as loads. For declared lag, allow them to drive a damped mode or pendulum in closed form.
