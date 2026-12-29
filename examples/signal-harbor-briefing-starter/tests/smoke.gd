extends SceneTree

func _initialize() -> void:
	call_deferred("run")

func run() -> void:
	var script = load("res://briefing.gd")
	if not script.valid_catalog(JSON.parse_string(FileAccess.get_file_as_string("res://briefings.json"))):
		quit(1)
		return
	if script.valid_catalog([]) or script.valid_catalog([{"id":"x"}]):
		quit(1)
		return
	var entry = {"id":"x", "title":"t", "description":"d", "sector":"s", "duration":"1"}
	if script.valid_catalog([entry, entry]):
		quit(1)
		return
	var desk = load("res://briefing.tscn").instantiate()
	root.add_child(desk)
	await process_frame
	desk.open_briefing(1)
	await process_frame
	if not desk.detail or desk.selected != 1:
		quit(1)
		return
	desk.open_briefing(999)
	if desk.selected != 1:
		quit(1)
		return
	desk.open_list()
	await process_frame
	if desk.detail:
		quit(1)
		return
	print("Signal Harbor starter smoke: PASS")
	quit(0)
