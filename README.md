# Forever Gear Planner

[Open planner](https://forever-gear-lab-60.sunny-crow-6694.chatgpt.site/) · [Daily checks](../../actions/workflows/refresh.yml) · [WoWSims Forever](https://github.com/wowsims/forever)

GitHub Actions checks the deployed simulator and source at 06:17 UTC. Run workflow requests a full retest. GitHub may pause scheduled runs after 60 days without repository activity. Select Enable workflow in Actions to resume.

## Comparisons

Gear, talents, buffs, consumables, duration and baseline are independent. The default compares pre-raid gear with dungeon gear using dungeon talents and shared raid buffs. Match gear opts into automatic talent changes. The burst and pull shortcuts deliberately change conditions. PvP is measured against a training target. Control, movement, actual opponents, healing effectiveness and AoE farming require separate interpretation.

## How rankings work

The nine class jobs screen candidate combinations against level 60 and level 63 targets. They consider curated sets, compatible WoWSims reference profiles from references.json, weapon and scope alternatives, stats, sets, trinkets, enchant combinations, talents and available rotations. pool.json contains a Phase 1 shortlist. The search uses item level 50+ rare and epic candidates plus existing presets. It is not exhaustive. Screening uses 12 and 35 iterations, followed by 300 per target for finalists. Test counts include repeat evaluations at different stages. Rankings keep damage, threat and raw healing separate. Restoration Druid has no reliable healing rotation in the bundled engine.

The collector checks every class, re-simulates activity presets and alternatives, verifies the rankings UI and publishes a matching HTML and release hash. The rail at the bottom of the comparison shows a separate raid benchmark. Published parses are external cross-checks and never mixed into simulator DPS.

Database and worker changes block publication until the embedded mappings and protocol are reviewed. New talent and rotation definitions may require manual updates. If validation fails, the last published planner stays available. This workflow uses standard Ubuntu runners without stored Actions artifacts.

Never commit character imports, tokens or local state. WoWSims credits and license are embedded in planner.html.
## Wowhead gear checks

[Compare Wowhead Forever gear](../../actions/workflows/guides.yml) checks 27 guides daily at 10:47 UTC. The schedule runs on GitHub. Updates to the decoded gear sets or planner version trigger nine class jobs. Manual runs force a comparison. The last published HTML stays available if checks fail.

Each test uses the planner's existing level 63 winner for that gear pool as the starting point. The simulator tests both level 60 and level 63 with the same talents, rotation and compatible planner enchants. The planner retains the highest mean for each target and role. A small gain can be noise. The test compares gear choices, so it does not reproduce the guide author's DPS conditions.

[Guide sources and item IDs](guides.json) cover Phase 1. [Comparison results](guide-report.json) list the actual items tested, matched slot counts, previous level 63 score and change. A partial match uses the planner's gear in slots the simulator cannot use or resolve. The Holy Paladin pre-raid alternative uses ranked slot recommendations. Hunter tests include an Eaglehorn variant. Rank-gated items are tested separately. Restoration Druid guides are tracked but the bundled simulator cannot evaluate their HPS.

Daily [raid parse checks](../../actions/workflows/parses.yml) use public boss medians from [Forever Meta](https://forevermeta.gg/performance/). They run separately from simulations and exclude tanks.
