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
