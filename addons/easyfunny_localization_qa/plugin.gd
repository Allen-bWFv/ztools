@tool
extends EditorPlugin

const Checker := preload("res://addons/easyfunny_localization_qa/checker.gd")
const EXAMPLES := "res://addons/easyfunny_localization_qa/examples/"

var dock: VBoxContainer
var dialog: EditorFileDialog
var source_select: OptionButton
var current_label: Label
var previous_label: Label
var status_label: Label
var output: TextEdit
var run_button: Button
var export_button: Button
var current_table: Dictionary = {}
var report: Dictionary = {}
var current_path := ""
var previous_path := ""
var file_action := ""

func _enter_tree() -> void:
	dock = VBoxContainer.new()
	dock.name = "Localization QA"
	dock.custom_minimum_size.x = 240
	var title := Label.new()
	title.text = "Localization QA"
	dock.add_child(title)
	var help := Label.new()
	help.text = "Review CSV translations locally."
	help.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	dock.add_child(help)
	_add_button("Choose current CSV", _open_file.bind("current"))
	current_label = _add_label("No current file")
	_add_button("Choose previous CSV (optional)", _open_file.bind("previous"))
	previous_label = _add_label("No previous file")
	_add_button("Clear previous", _clear_previous)
	_add_label("Source column")
	source_select = OptionButton.new()
	source_select.item_selected.connect(_source_changed)
	dock.add_child(source_select)
	_add_button("Try example", _load_example)
	run_button = _add_button("Run check", _run_check)
	export_button = _add_button("Export CSV report", _open_file.bind("export"))
	status_label = _add_label("Files stay in this project.")
	output = TextEdit.new()
	output.editable = false
	output.size_flags_vertical = Control.SIZE_EXPAND_FILL
	output.custom_minimum_size.y = 140
	dock.add_child(output)
	dialog = EditorFileDialog.new()
	dialog.access = EditorFileDialog.ACCESS_RESOURCES
	dialog.filters = PackedStringArray(["*.csv ; CSV tables"])
	dialog.file_selected.connect(_file_selected)
	add_child(dialog)
	_refresh_buttons()
	add_control_to_dock(DOCK_SLOT_RIGHT_UL, dock)

func _exit_tree() -> void:
	if is_instance_valid(dock):
		remove_control_from_docks(dock)
		dock.queue_free()
	if is_instance_valid(dialog):
		dialog.queue_free()

func _add_button(caption: String, action: Callable) -> Button:
	var button := Button.new()
	button.text = caption
	button.pressed.connect(action)
	dock.add_child(button)
	return button

func _add_label(caption: String) -> Label:
	var label := Label.new()
	label.text = caption
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	dock.add_child(label)
	return label

func _open_file(kind: String) -> void:
	file_action = kind
	if kind == "export":
		dialog.file_mode = EditorFileDialog.FILE_MODE_SAVE_FILE
		dialog.title = "Export localization report"
		dialog.current_file = "localization-qa-report.csv"
	else:
		dialog.file_mode = EditorFileDialog.FILE_MODE_OPEN_FILE
		dialog.title = "Choose " + kind + " CSV"
	dialog.popup_centered_ratio(0.65)

func _file_selected(path: String) -> void:
	match file_action:
		"current":
			_load_current(path)
		"previous":
			_clear_previous()
			var table := Checker.read_table(path)
			if not table.ok:
				status_label.text = table.error
				return
			previous_path = path
			previous_label.text = path
			_invalidate()
			status_label.text = "Previous CSV loaded."
		"export":
			var error := Checker.export_report(path, report)
			status_label.text = "Report exported." if error == OK else "Export failed: " + error_string(error)
	file_action = ""

func _load_current(path: String) -> void:
	_invalidate()
	current_table = Checker.read_table(path)
	source_select.clear()
	if not current_table.ok:
		current_path = ""
		current_label.text = "No current file"
		status_label.text = current_table.error
		_refresh_buttons()
		return
	current_label.text = path
	current_path = path
	var headers: Array = current_table.headers
	var columns: Array[int] = [0]
	columns.append_array(Checker.language_columns(headers))
	var default_index := 0
	for index in columns:
		var item := source_select.item_count
		source_select.add_item(headers[index])
		source_select.set_item_metadata(item, index)
		if headers[index].to_lower() == "en":
			default_index = item
	source_select.select(default_index)
	status_label.text = "Current CSV loaded."
	_refresh_buttons()

func _clear_previous() -> void:
	previous_path = ""
	previous_label.text = "No previous file"
	_invalidate()
	status_label.text = "Previous CSV cleared."

func _load_example() -> void:
	_clear_previous()
	_load_current(EXAMPLES + "current.csv")
	if current_table.get("ok", false):
		previous_path = EXAMPLES + "previous.csv"
		previous_label.text = previous_path
		status_label.text = "Example ready. Run check to see the findings."

func _source_changed(_index: int) -> void:
	_invalidate()
	status_label.text = "Source column changed."

func _invalidate() -> void:
	report = {}
	output.text = ""
	_refresh_buttons()

func _refresh_buttons() -> void:
	if is_instance_valid(run_button):
		run_button.disabled = not current_table.get("ok", false) or source_select.item_count == 0
	if is_instance_valid(export_button):
		export_button.disabled = not report.get("ok", false)

func _run_check() -> void:
	_invalidate()
	var fresh := Checker.read_table(current_path)
	if not fresh.ok:
		status_label.text = fresh.error
		return
	if fresh.headers != current_table.headers:
		status_label.text = "Current CSV columns changed. Choose the file again."
		return
	current_table = fresh
	var old: Dictionary = {}
	if not previous_path.is_empty():
		old = Checker.read_table(previous_path)
		if not old.ok:
			status_label.text = old.error
			return
	var source: int = source_select.get_item_metadata(source_select.selected)
	report = Checker.analyze(current_table, source, old)
	if not report.ok:
		status_label.text = report.error
		_refresh_buttons()
		return
	status_label.text = "%d errors · %d warnings · %d rows" % [report.errors, report.warnings, report.rows]
	if report.truncated:
		status_label.text += " · Report limited to 5,000 findings."
	var lines := PackedStringArray()
	for finding in report.findings:
		if lines.size() >= 500:
			lines.append("Display limited to 500 findings. Export for the full available report.")
			break
		lines.append("%s · row %d · %s · %s · %s\n%s" % [
			finding.severity.to_upper(), finding.row, finding.code, finding.key, finding.locale, finding.detail])
	output.text = "\n\n".join(lines) if not lines.is_empty() else "No findings."
	_refresh_buttons()
