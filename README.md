# Forever Gear Planner

[Open planner](https://forever-gear-lab-60.sunny-crow-6694.chatgpt.site/) · [Daily checks](../../actions/workflows/refresh.yml)

Runs at 06:17 UTC using a standard GitHub-hosted Linux runner. The Actions tab also offers Run workflow and an optional full retest. If GitHub disables the schedule after 60 days of inactivity, select Enable workflow there.

Checks the deployed [WoWSims Forever](https://github.com/wowsims/forever) engine, database, worker, interface and source revision. Changed releases trigger offline browser simulations of the configured gear pools, presets and enchant variants at levels 60 and 63. Rankings represent tested combinations. The planner uses curated talents and rotations. Changes to those profiles require review. Changed database or worker formats, errors and implausible scores block publication until reviewed. A failed check leaves the previous version intact.

The hosted version uses planner.html. Use Save HTML in the planner for a personal copy. Never commit character imports, tokens or local state. WoWSims credits and license are embedded in the planner.
