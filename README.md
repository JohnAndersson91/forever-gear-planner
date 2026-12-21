# Forever Gear Planner

[Open planner](https://forever-gear-lab-60.sunny-crow-6694.chatgpt.site/) · [Daily checks](../../actions/workflows/refresh.yml) · [WoWSims Forever](https://github.com/wowsims/forever)

## Comparisons

Gear, talents, buffs, consumables, duration and baseline are independent. The default compares pre-raid gear with dungeon gear using dungeon talents and shared raid buffs. Match gear opts into automatic talent changes. The burst and pull shortcuts deliberately change conditions. PvP is measured against a training target. Control, movement, actual opponents, healing effectiveness and AoE farming require separate interpretation.

## Daily checks

GitHub Actions [checks WoWSims and 27 Wowhead guides](../../actions/workflows/guides.yml) daily at 06:17 UTC. The importer reads equipment and random bonuses from the linked gear sets. It maps five legacy IDs to Forever equivalents. If a guide loses a variant, a slot fails validation, an item is unavailable, or a simulation fails, the previous release stays available. A manual run requests fresh simulations.

Changes to guide gear, simulator files, the upstream revision or the planner release trigger nine class jobs. They refresh the WoWSims item and enchant database, test the guide loadouts against the existing rankings, then screen gear, talents, rotations and enchants. The search prioritizes guide items and high-scoring alternatives. It is not exhaustive. Finalists use 300 iterations per target. Small differences can be noise.

The pre-raid and raid lists exclude rank-gated gear by default. Some faction-specific items require substitutions. The Holy Paladin pre-raid alternative uses ranked slot recommendations. Hunter tests include an Eaglehorn variant. The simulator lacks a reliable Restoration Druid healing rotation. The verification panel counts source sets with matching equipment and supported suffixes, using planner talents, rotations and legal enchants.

[Guide sources and IDs](guides.json) · [Tested combinations](guide-report.json) · [Ranked results](ranked.json)

Daily [raid parse checks](../../actions/workflows/parses.yml) use public boss medians from [Forever Meta](https://forevermeta.gg/performance/). They run separately from simulations and exclude tanks.

Some upstream changes to talents, rotation definitions or the simulation protocol may require manual adaptation. GitHub may pause scheduled runs after 60 days without repository activity.

Never commit character imports, tokens or local state. WoWSims credits and license are embedded in planner.html.

### Release checks

The daily workflow audits enchant variants by effect, slot, weapon, class and phase. Changes to WoWSims or guide data trigger a fresh comparison. Each eligible enchant is screened separately on shortlisted builds. Combined improvements and unchanged previous builds are tested with 300 iterations per target. This search does not exhaust every possible combination.

The release stops if a previous build is missing, its inputs change, or the winners lose to that build under the same simulation settings and gear limits. Browser checks cover ranked gear, enchant imports, manual overrides and resets. The published scores can change when the simulator changes.
