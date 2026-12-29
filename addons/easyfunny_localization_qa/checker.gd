@tool
extends RefCounted

const MAX_BYTES := 3000000
const MAX_ROWS := 30000
const MAX_COLUMNS := 60
const MAX_FINDINGS := 5000

static func failure(message: String) -> Dictionary:
	return {"ok": false, "error": message}

static func read_table(path: String) -> Dictionary:
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return failure("Cannot open CSV file.")
	if file.get_length() > MAX_BYTES:
		return failure("CSV exceeds the 3 MB limit.")
	var headers: Array[String] = []
	var rows: Array = []
	var seen := {}
	var record := 0
	while not file.eof_reached():
		var cells := file.get_csv_line()
		if cells.size() == 1 and cells[0].is_empty():
			continue
		record += 1
		if headers.is_empty():
			if cells.size() < 2 or cells.size() > MAX_COLUMNS:
				return failure("The header must contain 2–60 columns.")
			for index in cells.size():
				var name := cells[index].trim_prefix("\uFEFF").strip_edges()
				if index == 0 and name.is_empty():
					name = "keys"
				if name.is_empty() or seen.has(name.to_lower()):
					return failure("Column names must be nonempty and unique.")
				seen[name.to_lower()] = true
				headers.append(name)
			if headers[0].begins_with("?"):
				return failure("The first column must contain translation keys.")
			if seen.has("?plural"):
				return failure("Godot ?plural rows are not supported yet.")
			continue
		if cells.size() != headers.size():
			return failure("Column count differs at CSV record %d." % record)
		rows.append({"cells": cells, "row": record})
		if rows.size() > MAX_ROWS:
			return failure("CSV exceeds the 30,000 row limit.")
	if headers.is_empty() or rows.is_empty():
		return failure("CSV needs a header and at least one data row.")
	var context := -1
	for index in headers.size():
		if headers[index].to_lower() == "?context":
			context = index
	return {"ok": true, "headers": headers, "rows": rows, "context": context}

static func language_columns(headers: Array) -> Array[int]:
	var locale := RegEx.new()
	locale.compile("^[A-Za-z]{2,3}(?:[_-][A-Za-z0-9]{2,8})*$")
	var columns: Array[int] = []
	for index in range(1, headers.size()):
		if locale.search(headers[index]) != null:
			columns.append(index)
	return columns

static func identity(cells: PackedStringArray, context: int) -> String:
	return JSON.stringify([cells[0], cells[context] if context >= 0 else ""])

static func display_key(cells: PackedStringArray, context: int) -> String:
	if context >= 0 and not cells[context].is_empty():
		return "%s [%s]" % [cells[0], cells[context]]
	return cells[0]

static func placeholders(value: String, braces: RegEx, percent: RegEx) -> Dictionary:
	var tokens: Array[String] = []
	for found in braces.search_all(value):
		tokens.append("brace:" + found.get_string(1))
	var position := 0
	var explicit := false
	var implicit := false
	for found in percent.search_all(value):
		if found.get_string() == "%%":
			continue
		var argument := found.get_string(1)
		var name := found.get_string(2)
		var type := found.get_string(3)
		if not name.is_empty():
			tokens.append("named:%s:%s" % [name, type])
		elif not argument.is_empty():
			explicit = true
			tokens.append("arg:%s:%s" % [argument, type])
		else:
			implicit = true
			position += 1
			tokens.append("arg:%d:%s" % [position, type])
	tokens.sort()
	return {"tokens": tokens, "mixed": explicit and implicit}

static func analyze(table: Dictionary, source: int, previous: Dictionary = {}) -> Dictionary:
	if not table.get("ok", false):
		return failure("Invalid current CSV.")
	var headers: Array = table.headers
	var languages := language_columns(headers)
	if source != 0 and not languages.has(source):
		return failure("Select a key or language column as the source.")
	var targets: Array[int] = []
	for index in languages:
		if index != source:
			targets.append(index)
	if targets.is_empty():
		return failure("No target language columns were found.")
	if targets.size() > 16:
		return failure("Use at most 16 target languages per check.")
	var old_rows := {}
	var old_columns := {}
	var context: int = table.context
	if not previous.is_empty():
		if not previous.get("ok", false):
			return failure("Invalid previous CSV.")
		if (previous.context >= 0) != (context >= 0) or previous.headers[0] != headers[0]:
			return failure("Both releases must use the same key and ?context format.")
		for index in [source] + targets:
			var old_index: int = previous.headers.find(headers[index])
			if old_index < 0:
				return failure("Previous CSV lacks column: %s" % headers[index])
			old_columns[index] = old_index
		for row in previous.rows:
			var cells: PackedStringArray = row.cells
			var id := identity(cells, previous.context)
			if cells[0].strip_edges().is_empty() or old_rows.has(id):
				return failure("Previous CSV contains blank or duplicate keys.")
			old_rows[id] = cells
	var braces := RegEx.new()
	braces.compile("(?<!\\{)\\{\\s*([A-Za-z_][A-Za-z0-9_.]*|[0-9]+)(?:\\s*,\\s*-?[0-9]+)?(?:\\s*:[^{}]*)?\\s*\\}(?!\\})")
	var percent := RegEx.new()
	percent.compile("%%|%(?:(\\d+)\\$|\\(([A-Za-z_][A-Za-z0-9_]*)\\))?[-+0#]*[0-9]*(?:\\.[0-9]+)?([diouxXeEfFgGcrsav])")
	var error_rows: Array = []
	var warning_rows: Array = []
	var errors := 0
	var warnings := 0
	var add := func(severity: String, code: String, key: String, locale: String, row: int, detail: String) -> void:
		var bucket: Array = error_rows if severity == "error" else warning_rows
		if bucket.size() < MAX_FINDINGS:
			bucket.append({"severity": severity, "code": code, "key": key, "locale": locale, "row": row, "detail": detail})
	for index in range(1, headers.size()):
		var header: String = headers[index]
		if index == context or languages.has(index) or header.begins_with("_"):
			continue
		warnings += 1
		add.call("warning", "unrecognized_header", "", "", 1,
			"Use a locale code for '%s', or prefix it with '_' if it contains comments." % header)
	var counts := {}
	for row in table.rows:
		var cells: PackedStringArray = row.cells
		var id := identity(cells, context)
		counts[id] = counts.get(id, 0) + 1
	for row in table.rows:
		var cells: PackedStringArray = row.cells
		var id := identity(cells, context)
		var key := display_key(cells, context)
		if cells[0].strip_edges().is_empty():
			errors += 1
			add.call("error", "blank_key", key, "", row.row, "Key is empty.")
			continue
		if counts[id] > 1:
			errors += 1
			add.call("error", "duplicate_key", key, "", row.row, "Key and context occur more than once.")
			continue
		var original := cells[source]
		if original.strip_edges().is_empty():
			errors += 1
			add.call("error", "blank_source", key, headers[source], row.row, "Source text is empty.")
			continue
		var original_tokens := placeholders(original, braces, percent)
		for target in targets:
			var translated := cells[target]
			if translated.strip_edges().is_empty():
				errors += 1
				add.call("error", "missing_translation", key, headers[target], row.row, "Translation is empty.")
				continue
			var target_tokens := placeholders(translated, braces, percent)
			if original_tokens.mixed or target_tokens.mixed:
				warnings += 1
				add.call("warning", "mixed_format", key, headers[target], row.row, "Review mixed positional formatting.")
			elif original_tokens.tokens != target_tokens.tokens:
				errors += 1
				add.call("error", "placeholders", key, headers[target], row.row, "Source: %s | Translation: %s" % [str(original_tokens.tokens), str(target_tokens.tokens)])
			if not previous.is_empty() and source != 0 and old_rows.has(id):
				var old: PackedStringArray = old_rows[id]
				if original != old[old_columns[source]] and translated == old[old_columns[target]]:
					warnings += 1
					add.call("warning", "source_changed", key, headers[target], row.row, "Source changed while translation stayed the same. Review manually.")
	var findings := error_rows.duplicate()
	findings.append_array(warning_rows.slice(0, MAX_FINDINGS - findings.size()))
	return {"ok": true, "errors": errors, "warnings": warnings, "findings": findings,
		"truncated": errors + warnings > findings.size(), "rows": table.rows.size()}

static func csv_safe(value: String) -> String:
	var stripped := value.strip_edges()
	if not stripped.is_empty() and "=+-@".contains(stripped[0]):
		return "'" + value
	if value.begins_with("\t") or value.begins_with("\r"):
		return "'" + value
	return value

static func export_report(path: String, report: Dictionary) -> Error:
	var file := FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		return FileAccess.get_open_error()
	file.store_csv_line(PackedStringArray(["severity", "code", "key", "locale", "row", "detail"]))
	for finding in report.findings:
		var fields := PackedStringArray()
		for name in ["severity", "code", "key", "locale", "row", "detail"]:
			fields.append(csv_safe(str(finding[name])))
		file.store_csv_line(fields)
	file.flush()
	return file.get_error()
