# Godot UI text audit 1.0.0

An offline Python tool for reviewing likely hardcoded UI strings in Godot scenes and scripts.

Download the ZIP and its SHA-256 file. Extract the ZIP, open a terminal in the extracted directory, and run:

~~~sh
python audit.py /path/to/godot-project --output review.json
~~~

Python 3.10 or later is required. The package includes English and Chinese instructions, an example project, and tests. The tool does not upload or modify project files. Review candidates manually, since dynamic expressions and custom nodes may be missed.

MIT licensed. Source and limitations are documented in the included README.
