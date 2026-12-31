# Design a physical solver

Give sheets, cords, volumes and rigid bodies one solver each. Use the same solver for a body's free-flight impacts and coupled motion.

When simulating carried or worn sheets, use the general sheet solver instead of a separate carry solver. Take friction from the declared fabric properties.

## Parameters

- Take shapes, masses, joints, materials, contacts, loads and gravity from the caller.
- Derive other parameters from masses, lengths and time steps.
- Replace fixed margins in metres with derived values unless the caller specifies the margin or a [contact default](../dynamics/contact.md) applies.
- Preserve conservation laws and requested tolerances.

## Correct a law

Correct misread inputs or missing couplings for all matter of the same kind. Never tune a branch, option or value to one subject.

Add a term only for an effect missing from the required picture, physical result or check.

## Choose the response

Follow [minimum-work selection](../../../../../.agents/skills/optimization/work.md#method) and [loose-part selection](../dynamics/loose-parts.md).

Supply prescribed carrier motion to a solver as a known input. Never solve for the lift or thrust carrying a prescribed body.

Treat wind and water as loads. Use a closed-form damped mode or pendulum lag when that supplies the required response.
