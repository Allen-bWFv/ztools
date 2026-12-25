@tool
extends EditorPlugin

var frames := 0

func _process(_delta: float) -> void:
	frames += 1
	var base := get_editor_interface().get_base_control()
	var dock := base.find_child("Localization QA", true, false)
	if dock == null or not dock.is_inside_tree():
		if frames >= 300:
			printerr("FAIL: Localization QA dock did not load")
			get_tree().quit(1)
		return
	if frames < 30:
		return
	var buttons := dock.find_children("*", "Button", true, false)
	var example: Button
	var run: Button
	for button in buttons:
		if button.text == "Try example":
			example = button
		elif button.text == "Run check":
			run = button
	if example == null or run == null:
		printerr("FAIL: Localization QA controls missing")
		get_tree().quit(1)
		return
	example.pressed.emit()
	run.pressed.emit()
	var output := dock.find_children("*", "TextEdit", true, false)
	var success: bool = output.size() == 1 and output[0].text.contains("placeholders") and output[0].text.contains("source_changed")
	if success:
		print("Localization QA editor integration: passed")
	else:
		printerr("FAIL: Localization QA editor example did not produce expected findings")
	get_tree().quit(0 if success else 1)
