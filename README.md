<a href="https://avioweave.github.io/"><img src="https://avioweave.github.io/brand/avioweave-icon-rounded.svg" width="32" height="32" alt="AvioWeave" align="left"></a>

# AvioWeave Watercraft

<img src="icon.svg" width="72" height="72" alt="icon" align="right">


Canoes, kayaks and small boats for browser flight sims and the county sim. Part of the
[AvioWeave](https://github.com/avioweave) family. All AvioWeave libraries:
https://github.com/avioweave and https://avioweave.github.io/

**See the family together:** [AvioWeave Sim](https://github.com/avioweave/sim) drives and flies a real
county (Warren County, Virginia), which has real rivers (the Shenandoah's North and South Forks) that
this repo's small craft are meant to populate.

## Vision

Lewis's own wishlist (Dec 2026): *"We are also going to need a repo for watercraft, automobiles, parks
& rec..."* — this repo is the watercraft piece, split out as its own repo because small boats are a
genuinely distinct vehicle domain from aircraft ([avioweave/hangar](https://github.com/avioweave/hangar))
and rail ([avioweave/railroad](https://github.com/avioweave/railroad)), not a sub-feature of either.

- Canoes, kayaks (sit-in and sit-on-top), and small motorized/row boats (johnboats, rowboats)
- Paddles, life jackets and other small on-water equipment as attachable detail
- Simple on-water behavior (drift, paddling animation hooks) to feed Sim's river scenes

## Checked before creating this repo
- **avioweave/railroad** covers rail bridges/trestles only — no boat-related content.
- **avioweave/water** covers hydrology (rivers, lakes, ponds, currents, flooding, ice, drought) — no
  vehicle content; it's the water *environment* this repo's boats would float on, not a boats repo.
- No other AvioWeave repo has existing boat/watercraft work.
- **kognabo/calliope-run**, flagged earlier this session as a possible empty/stub repo to reuse, was
  confirmed genuinely not reusable: the repository does not resolve via the GitHub API (404 Not Found)
  — it isn't accessible/doesn't exist under that name, so there is nothing to port from it.

Conclusion: watercraft has no home anywhere in the org yet. This repo is new, not a duplicate.

## Not in scope here
- Rivers/lakes/ponds/hydrology — [avioweave/water](https://github.com/avioweave/water)
- Rail bridges — [avioweave/railroad](https://github.com/avioweave/railroad)
- Park/rec land-side facilities — [avioweave/parks](https://github.com/avioweave/parks)

## License
MIT — see [LICENSE](LICENSE).
