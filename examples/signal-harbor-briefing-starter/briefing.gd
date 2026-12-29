extends Control
## Standalone, data-driven Godot briefing screen. No dependencies or network access.

const P = preload("res://palette.gd")
const CATALOG = preload("res://briefings.json")
const CHART = preload("res://harbor_chart.svg")
var selected := 0
var detail := false
var focus_target: Button

func _ready() -> void:
	theme = P.make_theme()
	if not valid_catalog(CATALOG.data):
		push_error("Invalid briefing catalog")
		return
	show_screen()

static func valid_catalog(entries: Variant) -> bool:
	if not entries is Array or entries.is_empty():
		return false
	var ids := {}
	for entry in entries:
		if not entry is Dictionary:
			return false
		for key in ["id", "title", "description", "sector", "duration"]:
			if not entry.get(key) is String or entry[key].strip_edges().is_empty():
				return false
		if ids.has(entry.id):
			return false
		ids[entry.id] = true
	return true

func _unhandled_input(event: InputEvent) -> void:
	if detail and event.is_action_pressed("ui_cancel"):
		open_list()
		get_viewport().set_input_as_handled()

func open_briefing(index: int) -> void:
	if index < 0 or index >= CATALOG.data.size():
		return
	selected = index
	detail = true
	show_screen()

func open_list() -> void:
	detail = false
	show_screen()

func label_for(value: String, points: int, color: Color) -> Label:
	var label := Label.new()
	label.text = value
	label.add_theme_font_size_override("font_size", points)
	label.add_theme_color_override("font_color", color)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return label

func action(value: String, callback: Callable) -> Button:
	var button := Button.new()
	button.text = value
	button.custom_minimum_size.y = 46
	button.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	button.pressed.connect(callback)
	return button

func show_screen() -> void:
	for child in get_children():
		remove_child(child)
		child.queue_free()
	var bg := ColorRect.new()
	bg.color = P.INK
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(bg)
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var margin := MarginContainer.new()
	for side in ["left", "right", "top", "bottom"]:
		margin.add_theme_constant_override("margin_" + side, 24 if size.x >= 740 else 12)
	add_child(margin)
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var shell := VBoxContainer.new()
	shell.add_theme_constant_override("separation", 14)
	margin.add_child(shell)
	shell.add_child(label_for("SIGNAL HARBOR  /  BRIEFING DESK", 18, P.TEAL))
	shell.add_child(HSeparator.new())
	var scroll := ScrollContainer.new()
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	shell.add_child(scroll)
	var body := VBoxContainer.new()
	body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation", 16)
	scroll.add_child(body)
	if detail:
		var entry: Dictionary = CATALOG.data[selected]
		body.add_child(label_for(entry.id + "  /  " + entry.sector, 14, P.TEAL))
		body.add_child(label_for(entry.title, 32, P.TEXT))
		body.add_child(label_for(entry.description, 18, P.MUTED))
		body.add_child(label_for("Estimated duration  ·  " + entry.duration, 16, P.AMBER))
		focus_target = action("←  Back to briefings", open_list)
		body.add_child(focus_target)
	else:
		body.add_child(label_for("Field briefings", 32, P.TEXT))
		body.add_child(label_for("Select an assignment to review its details.", 17, P.MUTED))
		var chart := TextureRect.new()
		chart.texture = CHART
		chart.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		chart.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		chart.custom_minimum_size.y = 150 if size.x < 740 else 210
		body.add_child(chart)
		for i in range(CATALOG.data.size()):
			var entry: Dictionary = CATALOG.data[i]
			var button := action(entry.id + "  ·  " + entry.title, open_briefing.bind(i))
			body.add_child(button)
			if i == selected:
				focus_target = button
	if is_instance_valid(focus_target):
		focus_target.grab_focus.call_deferred()
