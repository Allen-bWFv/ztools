# Game Font Coverage Checker

Compare game translation text with an ordered chain of TTF or OTF fonts. The browser reads Unicode character maps locally and reports the first font that maps each character. Files are never uploaded.

## Use

Open the [hosted checker](https://easyfunny.fun/game-font-coverage/) or serve this directory with a local static web server. Choose the primary font and up to three fallbacks in their actual game order. Paste plain text or select a UTF-8 CSV or TSV file. For a table, select the key and text columns. The report can be filtered and downloaded as CSV.

Load the working example to see both a missing character and a fallback. The included fonts are original synthetic fixtures with deliberately simple outlines. They are not intended for game art.

## Scope

The checker reads Unicode cmap formats 4, 12 and 13 in individual TTF and OTF files. It skips whitespace, control and formatting characters and variation selectors. It does not verify glyph appearance, shaping, ligatures, variation sequences, line breaking, text fit or runtime font selection. Format 13 can map many characters to a single last-resort glyph. Test representative screens in the game engine.

Font files are limited to 64 MB each. Text files are limited to 2 MiB, tables to 30,000 data rows and 60 columns, and reports to 50,000 character and language pairs. Font collections, WOFF and WOFF2 are outside the current scope.

## Development

Run the dependency-free core tests with the following command.

    node --test coverage.test.cjs

The fixture generator and independent reference check use Python fontTools. The browser test uses Python Playwright with Chromium and WebKit.

    python generate-fixtures.py
    python verify-fonts.py path/to/font.ttf
    python ui-test.py

The mapping logic follows the [OpenType cmap specification](https://learn.microsoft.com/en-us/typography/opentype/spec/cmap). See [Godot font documentation](https://docs.godotengine.org/en/stable/tutorials/ui/gui_using_fonts.html) for runtime fallback setup.

The code and original fixtures are distributed under the MIT license in LICENSE.
