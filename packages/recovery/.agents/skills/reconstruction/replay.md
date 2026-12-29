# Replay saved curves

Keep saved inputs immutable. Before applying replacements, verify the hashes of both the original curve bundle and its continuation data. Reject the entire publication if either hash differs.

For a replacement that conflicts with its original, retain the original curve. Name the omitted replacement and report the reason.
