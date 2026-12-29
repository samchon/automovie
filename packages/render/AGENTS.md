# Render

`@automovie/render` draws compiled scenes and guide passes. It owns the draw-only page, inspection, capture requests and records, and encoding instructions.

Render plans GPU passes, manages GPU resources, handles irradiance probe shading, lays out morphs and surface detail, and draws semantic masks.

Check [who computes scene state](.agents/skills/mission/ownership.md) and [who judges physical contact](.agents/skills/mission/ownership.md#physical-verdicts).

| Task | Skill |
| --- | --- |
| Check imports, distinguish drawing observations from physical verdicts, change inspection requests or handle faults | [Mission](.agents/skills/mission/SKILL.md) |
| Place frames or poses, draw or export surfaces, manage GPU resources or verify output and operation counts | [Drawing](.agents/skills/drawing/SKILL.md) |
