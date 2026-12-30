# Inspection and faults

Define views, passes, marks and request keys in Render for both the viewer and the capture host. Keep `AutoMovieRenderInspectionRequest.parseRequest` for inspection and `AutoMovieRenderCapture.parsePlanRequest` for the full plan consistent with the [instrument](../../../docs/instrument.md) and [request keys](../../../docs/capture-requests.md).

Limit inspection by comparison count. Report unchecked pairs.

## Drawing faults

Enforce the applicable [age and coverage safeguards](../../../../../.agents/skills/visual-debugging/capture.md#human-subjects) before drawing a view or fallback. Omit a view when its safeguards cannot be established.

Before drawing capture cells, [validate the plan](../../../docs/instrument.md#plan) and apply the [capture folder rules](../../../docs/instrument.md#record). Refuse folders with unlisted files even if no names collide. Use a distinct round unless replacement is authorized.

For an admitted request that cannot be drawn exactly, return the closest safe picture with a drawing fault. Report omissions, defaults and stale images. Leave the requested cell unverified. Never use a substitute to judge the requested view.

Stop when the request is invalid, the required rendering backend is unavailable or an input is damaged.
