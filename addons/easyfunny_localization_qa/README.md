# EasyFunny Localization QA

An offline Godot editor dock for checking translation CSV files. Tested with Godot 4.6.3. The plugin reads files inside the project and makes no network requests.

## Install

Copy the `easyfunny_localization_qa` folder into your project's `addons/` directory. Enable **EasyFunny Localization QA** in **Project → Project Settings → Plugins**. The **Localization QA** dock appears in the editor.

Choose a current CSV, optionally choose a previous CSV, select the source column, and run the check. **Try example** loads two included files. The report can be exported to a CSV file inside the project.

## Supported format

The first column contains stable keys. Language columns use locale codes such as `en`, `fr`, and `zh_CN`. An optional `?context` column distinguishes repeated keys. The key column can also serve as the source language. The checker flags unrecognized column headers. Use names such as `_notes` for translator comments so Godot skips those columns during import. [Godot CSV format](https://docs.godotengine.org/en/stable/tutorials/i18n/localization_using_spreadsheets.html)

```csv
keys,?context,en,fr
menu.shop,Menu,Item shop,Boutique
task.reward,Task,Found {count} tokens.,Jetons trouvés.
```

The checker reports duplicate or blank keys, empty translations, and differences in common brace and printf placeholders. With a previous release, it flags changed source text whose translation is unchanged. Review these warnings manually.

CSV files are limited to 3 MB, 30,000 data rows, 60 columns, and 16 target languages. The report retains up to 5,000 findings, prioritizing errors. Godot `?plural` rows are rejected. Rich text, language quality, UI fit, and runtime behavior require separate review.

For JSON, rich-text checks, and a CI regression gate, see the repository's `tools/game-localization-checker/` directory. For optional project-specific review, visit https://easyfunny.fun/game-localization-checker/review/ .

The plugin is distributed under the MIT license in this folder.
