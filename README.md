<a href="https://avioweave.github.io/"><img src="https://avioweave.github.io/brand/avioweave-icon-rounded.svg" width="32" height="32" alt="AvioWeave" align="left"></a>

# AvioWeave Watercraft

<img src="icon.svg" width="72" height="72" alt="icon" align="right">


Canoes, kayaks and small boats for browser flight sims and the county sim. Part of the
[AvioWeave](https://github.com/avioweave) family. All AvioWeave libraries:
https://github.com/avioweave and https://avioweave.github.io/

**See the family together:** [AvioWeave Sim](https://github.com/avioweave/sim) drives and flies a real
county (Warren County, Virginia), which has real rivers (the Shenandoah's North and South Forks) that
this repo's small craft are meant to populate.

**Scope boundary:** this repo is the boat MODELS only (3D geometry/scenes). Boating-exam/training content
(navigation rules, buoyage, licensing material) lives in a separate repo,
[avioweave/boating-school](https://github.com/avioweave/boating-school), which reuses this repo's boats
as props but owns none of the course logic. If it floats and needs a 3D model, it belongs here; if it
teaches a skill or rule, it belongs there.

## First working slice: canoe hull

`src/canoe.mjs` exports a dependency-free mesh generator. It returns vertex triples
`[x, y, z]`, triangle index triples, and ordered port/starboard gunwale indices.
X runs bow-to-stern, Y spans the beam, and Z is positive upward from the waterline.
The five-point cross sections form an **open-top** hull; dimensions are in metres.

```js
import { createCanoeHull } from './src/canoe.mjs';
const { vertices, triangles, gunwales } = createCanoeHull({
  length: 4.8, beam: 0.9, draft: 0.3, stations: 12,
});
```

[Try the live canoe workbench](https://avioweave.github.io/watercraft/) to adjust
length, beam, and draft or drag to rotate. The `docs/` demo uses a checked-in mirror
of the source module because Pages publishes only that directory. Run `npm run build`
after source/icon changes, then `npm test` (Node's built-in test runner) before
committing. Run `npm ci` first to install the pinned Three.js dev dependency for
build/test; the Pages output vendors its browser module, controls and license.

This is visual geometry, **not** a buoyancy, water-current, or paddling simulation.
Equipment and behavior from the vision below remain future work.

## Working hulls

- **Canoe** — `createCanoeHull` from `src/canoe.mjs`: open-top, five-point cross sections.
- **Sit-in kayak** — `createKayakHull` from `src/kayak.mjs`: narrower hull with a raised two-panel deck and an open elliptical cockpit. Defaults: 3.6 m length, 0.62 m beam, 0.18 m draft, 16 stations; `cockpitLength` and `cockpitBeam` are adjustable API parameters.
- **Rowboat** — `createRowboatHull` from `src/rowboat.mjs`: open, broad hull with a pointed bow, closed stern transom and two transverse seats. Defaults: 4.2 m length, 1.4 m beam, 0.32 m draft, 12 stations.
- **Jonboat** — `createJonboatHull` from `src/jonboat.mjs`: shallow open hull with flat floor and squared ends. Defaults: 4 m length, 1.5 m beam, 0.25 m draft, 10 stations.

The parallel catalog API (`src/index.js`) also offers five baseline scene labels: Canoe, Kayak (sit-in), Kayak (sit-on-top), Johnboat, and Rowboat. These are separate from the detailed motorboat, jet ski and sailboat scene builders below.

All return `vertices`, `triangles`, and port/starboard `gunwales`; the kayak also returns `cockpit` edge indices, and the rowboat returns `seats` index pairs. The demo lets you switch types and adjust hull dimensions. This remains visual geometry, not water physics. Equipment and behavior remain future work.

## Unified Three.js scene and LOD API

```js
import { generateWatercraft, generateDetailedWatercraft, generateWatercraftLOD, updateYachtInteriorVisibility, MARINE_PALETTES } from './src/index.js';
const boat = generateDetailedWatercraft({ type: 'tourboat', palette: 'harbor' });
const lod = generateWatercraftLOD({ type: 'jetski', palette: 'sunset' });
scene.add(lod); // THREE.LOD: near 0 m, mid 15 m, far 45 m
const cabin = generateDetailedWatercraft({ type: 'yacht', interior: 'auto', cameraPosition: [4.2, .45, 0] });
// Update when the camera moves: position is yacht-local Three coordinates (X bow, Y up, Z starboard).
updateYachtInteriorVisibility(cabin, [4.2, 2.1, 0]); // deck: furniture culled; stairs and hull remain
const yachtLOD = generateWatercraftLOD({ type: 'yacht', inside: true });
```

`generateDetailedWatercraft` renders all twelve workbench types with their complete source scenes. `generateWatercraft` accepts all eight detailed `SCENE_CATALOG` keys plus the four displayed small-craft keys (`canoe`, `kayak`, `rowboat`, `jonboat`). The original five `CATALOG` keys and accessory/animation behavior remain available; `canoe` and `rowboat` retain their legacy direct-builder behavior, while `generateDetailedWatercraft` and the LOD API render their fitted scene versions. `kayak_sitin`, `kayak_sitontop`, and `johnboat` remain legacy aliases/keys. An explicit unknown type throws `RangeError` instead of silently becoming a canoe; omitting type still defaults to canoe.

Every displayed craft's LOD levels are recognizable `THREE.Group` scenes, not a distant box. Station counts decrease from near to far; mid and far omit progressively smaller fittings. `classic`, `harbor`, and `sunset` tint the sampled gelcoat/deck/upholstery color maps while retaining generated normal and roughness maps. The source-space scene factory and `toThreeWatercraft(scene,{palette})` remain independently usable. The Pages workbench supports `?craft=tourboat&view=entry&palette=harbor` for an aft eye-height review; the camera is a review position, not a collision-enabled first-person controller. Models have no buoyancy, locomotion, collision response or equipment-compliance certification.

## Working scenes and requested craft

The new `createMotorboat` scene returns the existing `vertices`, `triangles`, and `gunwales` plus `faceMaterials`, named `materials` (color, roughness, finish, optional opacity), and `components` mapping semantic fittings to face indices. Coordinates are metres; +X is bow, +Y starboard, +Z up. The pilothouse motorboat has a station-lofted chine, inset deck, attached seats and helm, glazing connected to a cabin and roof, rails and a stylized outboard.

The `src/three.mjs` adapter turns these component scenes into a real `THREE.Group` containing `THREE.BufferGeometry` and lit `THREE.MeshStandardMaterial` meshes. It maps source +Z up to Three.js +Y up. Install `three` in a consuming sim (peer dependency) and call `toThreeWatercraft(createMotorboat(options))`, `toThreeWatercraft(createJetSki(options))`, or `toThreeWatercraft(createSailboat(options))`. Components are named Mesh children (`windshield`, `roof`, `port-seat`, etc.); a component with multiple materials also has `component:material` children and all pieces carry `userData.component`. Materials are shared within a group. Dispose geometries, material maps, and materials when replacing a group. The Pages preview is lit WebGL with orbit and zoom; `docs/vendor` mirrors the pinned Three.js package and its MIT license. `src/textures.mjs` generates original deterministic color, normal and roughness maps for gelcoat, long-plank deck and marine upholstery; UVs drive these maps in the WebGL renderer, not just metadata. The motorboat's glazing is divided into framed panes, with a roof seam, contoured cushion/seam geometry, seat armrests, and a steering wheel. Reproducible review URLs: `?craft=motorboat&view=quarter`, `?craft=motorboat&view=side`, and `?craft=motorboat&view=detail`. The scene geometry remains stylized; there are no photographic PBR maps, realistic water or propulsion forces.

The speedboat is a distinct low, hard-chine planing V-hull with an open aft cockpit rather than a cabin preset. `createSpeedboat` in `src/speedboat.mjs` returns the same scene contract; `toThreeWatercraft(createSpeedboat(options))` produces textured gelcoat, deck and upholstery meshes, framed curved windscreen, pedestal buckets, a low aft bench, coaming grab rails and sterndrive. It is a visual asset, not a hydrodynamic planing model.

The pontoon's `createPontoon` scene uses two independently lofted tapered flotation tubes with a real open center channel and crossmembers below a textured raised deck. Lounge seating, a deck-rooted helm, perimeter rails, four canopy posts with a curved fabric bimini, and an aft outboard remain separate named components. It shares the same `toThreeWatercraft` adapter and remains a visual asset without buoyancy/stability simulation.

The tour boat's `createTourBoat` scene is a larger broad displacement launch rather than a scaled motorboat or twin-float platform. Eight individually padded passenger seats sit in two banks around an aisle beneath an arched shade; the forward wheelhouse has separate framed panes, helm and roof fittings. Port rail segments leave an opening for a deck-hinged boarding gangway; side rails, navigation lenses and aft drive are named geometry. `SCENE_CATALOG` in `src/scene-catalog.mjs` registers all appearance-complete scene factories and their default dimensions; the WebGL workbench consumes it and `src/index.js` exports it alongside the separate legacy small-craft `CATALOG` (which remains hull-only). `toThreeWatercraft(createTourBoat(options))` yields the same textured Three.js group contract. These are visual fittings, not passenger-capacity or stability simulations.

The tugboat's `createTugboat` scene is a compact heavy-displacement workboat, not a passenger variant. Its deep red hull carries a high glazed wheelhouse and aft working deck with radial winch drum, planted bitts, stowed hawser, fairlead, rubber belting and tire fenders. An exhaust stack, side rails, helm chair, searchlight and navigation lenses are separate named fittings. Original deterministic color/normal/roughness samples cover painted hull, rubber, rope, gelcoat, teak-tone deck and upholstery; the adapter consumes the maps. `SCENE_CATALOG.tugboat` supplies the browser demo and `src/index.js` exports the factory. Towing force, exhaust and navigation behavior are not simulated.

`createYacht` makes a 14.4 m visual motor yacht, adjustable from 12 m: a lofted and closed hull, aft boarding platform, pilothouse with two full-height door openings, an open foredeck companionway, seven stepped treads and a lower sole. `interior:'hidden'` omits the optional berth and galley; `interior:'auto'` builds their separate `below-deck-interior` group at near LOD and culls it until `cameraPosition` is inside the yacht-local lower-room/stair envelope. `updateYachtInteriorVisibility(group, cameraPosition, {inside:false})` updates a built group as the camera moves; `inside:true` explicitly overrides the envelope. Pass a Three.js local vector/array, not a world position or radial distance. Mid/far LOD omits room furnishing entirely. The demo offers `?craft=yacht&view=cabin` and recalculates visibility every frame while orbiting or moving the camera, with `?inside=1` for an explicit review override. Boarding, stairs, lights, fire gear and transom marks are illustrative geometry, not collision, mobility, stability or equipment-compliance systems.

`createTrawler` is a distinct 19 m stern fishing trawler scene, adjustable over 15–25 m: a closed lofted deep hull, inner bulwarks, stern ramp and open working sole, paired aft trawl gallows, radial net reel and stowed warps, plus a forward glazed wheelhouse with a real aft entry, reachable helm and upholstered chair. The public detailed/ordinary/LOD builders and the Pages workbench all accept `type:'trawler'`; near/mid/far preserve the gear silhouette. Reproducible reviews: `?craft=trawler&view=quarter`, `side`, `aft`, `deck`, or `entry`, and `&lighting=night` for illustrative emissive lenses. The gear is stowed visual geometry, not fishing, propulsion, load or navigation-compliance simulation. The green-over-white mast lenses reference USCG Rule 26 for trawling; no claimed visibility angles or certified dimensions: https://navcen.uscg.gov/navigation-rules-amalgamated .

`createHouseboat` is a locally implemented 10 m shallow-draft single-level houseboat (adjustable 8–13 m): shaped displacement hull with a cut stern boarding gate and open deck, framed glazed house with a real 1.16 m aft doorway, crowned closed roof, helm, reusable illustrative lenses and optional removable single outboard. `interior:'near'` builds a separate `houseboat-room` with berth, galley, bench and table; `updateHouseboatInteriorVisibility(group, houseboatLocalCamera)` culls furnishings on deck/dock and restores them inside. Mid/far keep the full exterior without furnishings. `?craft=houseboat&view=quarter|side|aft|deck|cabin` and a narrow viewport remain **pending WebGL visual review before publication**. No below-deck room or stairs are implied on this compact hull; illustration only, not collision, driveable dynamics, buoyancy or navigation compliance.

Lewis's deduplicated request (implemented types checked; others remain planned):
- [x] Canoe, kayak, rowboat, jonboat (earlier hull studies)
- [x] Motorboat / motor boat (pilothouse scene)
- [x] Jet ski / personal watercraft (closed foredeck, footwells, saddle, handlebars, jet outlet)
- [x] Sailboat (cockpit, keel, mast, boom, main and jib sailcloth, stays)
- [x] Speedboat (low planing V, open cockpit, curved framed windscreen, bucket seats, aft bench, grab rails, sterndrive)
- [x] Tour boat (broad displacement launch, eight passenger seats, walkable deck, glazed wheelhouse, canopy, boarding gangway, rails and navigation lights)
- [ ] Surfboard
- [ ] Paddleboat
- [ ] Raft
- [x] Pontoon boat (two tapered buoyancy tubes, crossmembers, raised deck, upholstered lounge, rails, helm, bimini canopy and outboard)
- [x] Tugboat (compact deep hull, high wheelhouse, towing winch/bitts/hawser, fenders, stack, rails and nav lights)
- [ ] Ship
- [ ] Freight ship ("freit ship")
- [x] Yacht (fitted visual motor yacht with conditional berth/galley and a cut companionway)
- [x] Fishing trawler (stern work deck, net reel, paired gallows and walk-in wheelhouse)
- [ ] Steamboat — note: Lewis has a real precedent already ported into the county sim, **Calliope Run**
  (`kognabo/calliope-run`, a stern-wheel Mississippi steamboat built entirely from code: turning stern
  wheel, lowering landing stage, calliope with steam, passengers/deckhands, smoke/wake/steam). Check
  whether a reusable version of that belongs here before building a steamboat from scratch.
- [ ] Houseboat (local geometry/tests complete; visual acceptance and publication pending)
- [ ] Research submarine and tour submarine
- [ ] Tall ship
- [ ] Water-skiing: tow activity, skis and tow gear, **not** a separate boat hull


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
