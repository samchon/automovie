# Render

AutoMovie is an animator. Use `@automovie/render` to [draw the sampled pose](.agents/skills/drawing/frame.md#pose) at any requested time, including the first seek into an attachment.

Keep scene drawing, guide passes, the draw-only page, inspection, capture requests and records, and guidance for encoding here.

Plan GPU passes, manage GPU resources, apply irradiance probe shading, lay out morphs and surface detail, and draw semantic masks in Render.

Leave scene calculations, media encoding, interactive UI and host processes to [their owners](.agents/skills/mission/ownership.md). Keep [drawing observations separate from physical verdicts](.agents/skills/mission/ownership.md#physical-verdicts) and follow the [import and host limits](.agents/skills/mission/imports.md).

| Task | Skill |
| --- | --- |
| Check imports, separate drawing observations from physical verdicts, change inspection requests or handle faults | [Mission](.agents/skills/mission/SKILL.md) |
| Place frames or poses, draw or export surfaces, manage GPU resources or verify output and operation counts | [Drawing](.agents/skills/drawing/SKILL.md) |
