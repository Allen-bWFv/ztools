# Godot web font fallback example

Open project.godot in Godot 4.6 and run the main scene. The two rows use the same text with system fallback disabled. The second row adds a bundled fallback font explicitly.

The included fonts are tiny synthetic fixtures for demonstrating glyph coverage. Their shapes are not suitable for game art. Replace both with fonts you have permission to distribute. Then inspect your actual game screens and web export for shaping and layout.

For a headless coverage check after importing the project, run

    godot --headless --editor --path . --import
    godot --headless --path . --script res://check.gd

The check verifies character availability through the configured chain. It does not verify visual rendering, browser behavior or export packaging.

[Hosted bilingual guide](https://easyfunny.fun/game-font-coverage/?utm_source=ztools_font_fallback#web-font-title)
