# Godot CSV plural and context lab

Four isolated projects test separate keys, built-in plural rules, explicit rules
and context lookup in Godot 4.6.3. The synthetic fixtures and observed results
are included. The script loads generated translations and checks runtime values.

From this directory, with Python 3 and Godot installed:

    python3 reproduce_plural.py --godot godot --output plural-run
    python3 verify_plural.py plural-run/results.json

The output directory must be new. Verification is pinned to Godot 4.6.3.
Other versions can be explored with the reproduction script. No network access
is required by either script.

[Bilingual walkthrough](https://easyfunny.fun/godot-csv-import-notes/#plural-forms)
