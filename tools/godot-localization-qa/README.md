# Godot Localization QA tests

The addon is tested with the official Godot 4.6.3 binary. Build a temporary project with:

    python3 tools/godot-localization-qa/build_test_project.py /path/to/new-project

Then run:

    godot --headless --path /path/to/new-project --script res://test_checker.gd
    godot --headless --editor --path /path/to/new-project --quit-after 600

The second command enables a test-only editor plugin that presses the sample and check buttons, verifies the findings, and exits. Look for Localization QA editor integration: passed. The test project must not already exist.

The GitHub workflow downloads the official Linux build and verifies its SHA-256. The test harness is never copied into the distributed addon.

For the separate engine-level CSV notes-column experiment, see the [five-case import lab](../godot-csv-import-lab/README.md).
