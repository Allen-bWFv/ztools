# Signal Harbor Briefing Starter

A small, offline Godot 4.6 briefing desk with three original assignments, keyboard focus, a responsive layout and a JSON catalog. The chart and scripts are included. No account, plugin or network access is needed.

## Run

Open `project.godot` in Godot 4.6 and run the project. Select an assignment to view it, then use Back or the `ui_cancel` action to return. Use Tab and Enter to navigate with a keyboard.

## Customize

Edit `briefings.json`. Each entry needs a unique `id` and nonempty `title`, `description`, `sector` and `duration` strings. The script validates the catalog at startup. Change colors in `palette.gd` and replace `harbor_chart.svg` with your own art as needed.

## Test

Run `godot --headless --editor --path . --import`, then `godot --headless --path . --script res://tests/smoke.gd`. The smoke test checks catalog validation, navigation and invalid selection.

## Interactive browser preview

[Try the Signal Harbor preview](https://easyfunny.fun/signal-harbor-ui-kit/preview/) to explore the briefing flow without installing Godot. The preview is an HTML/JavaScript simulation; the downloadable starter runs in Godot.

## License and scope

This starter, including the chart and its generator, is MIT licensed. The separate [Signal Harbor UI Kit](https://easyfunny.fun/signal-harbor-ui-kit/?utm_source=signal_harbor_starter) offers a fuller reusable menu, mission board, preferences and integration documentation under separate terms. The starter remains free under MIT regardless of any purchase.
