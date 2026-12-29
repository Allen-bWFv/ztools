extends SceneTree

const Checker := preload("res://addons/easyfunny_localization_qa/checker.gd")
var failures := 0
var checks := 0

func check(condition: bool, description: String) -> void:
	checks += 1
	if not condition:
		failures += 1
		printerr("FAIL: " + description)

func fixture(name: String, content: String) -> String:
	var path := "user://" + name + ".csv"
	var file := FileAccess.open(path, FileAccess.WRITE)
	file.store_string(content)
	file.close()
	return path

func _initialize() -> void:
	var examples := "res://addons/easyfunny_localization_qa/examples/"
	var current := Checker.read_table(examples + "current.csv")
	var previous := Checker.read_table(examples + "previous.csv")
	check(current.ok and previous.ok, "example CSV files load")
	var result := Checker.analyze(current, 2, previous)
	check(result.ok and result.errors == 2 and result.warnings == 1, "example identifies two errors and one source change")
	check(result.rows == 5, "example includes context-distinct rows")
	var codes := []
	for finding in result.findings:
		codes.append(finding.code)
	check(codes.count("placeholders") == 2 and codes.count("source_changed") == 1, "example finding codes")

	var duplicate := Checker.read_table(fixture("duplicates", "keys,?context,en,fr\na,one,Hello,Bonjour\na,one,Hi,Salut\na,two,Hello,Bonjour\n,one,Empty,Vide\n"))
	result = Checker.analyze(duplicate, 2)
	check(result.ok and result.errors == 3, "duplicate identities and blank keys are errors")
	var quoted := Checker.read_table(fixture("quoted", 'keys,en,fr\none,"Hello, ""friend""","Bonjour, ami"\ntwo,"First\nsecond","Premier\nsecond"\n'))
	check(quoted.ok and quoted.rows.size() == 2, "quoted commas, quotes and multiline fields parse")
	if quoted.ok:
		check(quoted.rows[0].cells[1] == 'Hello, "friend"', "escaped quotes are preserved")
	var formats := Checker.read_table(fixture("formats", "keys,en,fr\na,%1$s %2$d,%2$d %1$s\nb,100%% {name},100%% {name}\nc,Value: %d,Value: %s\n"))
	result = Checker.analyze(formats, 1)
	check(result.ok and result.errors == 1 and result.warnings == 0, "positional reordering and escaped percent")
	var mixed := Checker.read_table(fixture("mixed", "keys,en,fr\na,%1$s %d,%1$s %d\n"))
	result = Checker.analyze(mixed, 1)
	check(result.ok and result.warnings == 1, "mixed positional formats require review")
	var plural := Checker.read_table(fixture("plural", "keys,?plural,en,fr\na,one,One,Un\n"))
	check(not plural.ok, "unsupported plurals are rejected")
	var malformed := Checker.read_table(fixture("malformed", "keys,en,fr\na,Hello\n"))
	check(not malformed.ok, "ragged CSV is rejected")
	var repeated_header := Checker.read_table(fixture("header", "keys,en,EN\na,Hello,Bonjour\n"))
	check(not repeated_header.ok, "duplicate headers are rejected")
	var notes := Checker.read_table(fixture("notes", "keys,en,fr,notes\nshop,Item shop,Boutique,Menu heading\n"))
	result = Checker.analyze(notes, 1)
	check(result.ok and result.errors == 0 and result.warnings == 1
		and result.findings[0].code == "unrecognized_header" and result.findings[0].row == 1
		and result.findings[0].detail.contains("'notes'"), "unrecognized translator notes header is reported")
	var comments := Checker.read_table(fixture("comments", "keys,?context,en,fr,_notes\nshop,menu,Item shop,Boutique,Menu heading\n"))
	result = Checker.analyze(comments, 2)
	check(result.ok and result.errors == 0 and result.warnings == 0, "comment and context headers are accepted")
	var old_duplicate := Checker.read_table(fixture("old_duplicate", "keys,?context,en,fr\na,one,Hello,Bonjour\na,one,Hi,Salut\n"))
	check(not Checker.analyze(current, 2, old_duplicate).ok, "ambiguous previous keys are rejected")
	var old_missing := Checker.read_table(fixture("old_missing", "keys,?context,en,de\na,one,Hello,Hallo\n"))
	check(not Checker.analyze(current, 2, old_missing).ok, "missing previous language is rejected")
	var key_source := Checker.read_table(fixture("key_source", 'keys,fr\n"Hello {name}","Bonjour {name}"\n'))
	result = Checker.analyze(key_source, 0)
	check(result.ok and result.errors == 0, "keys can be the source language")
	var big := FileAccess.open("user://oversize.csv", FileAccess.WRITE)
	big.store_string("x".repeat(3000001))
	big.close()
	check(not Checker.read_table("user://oversize.csv").ok, "oversize files are rejected")
	check(Checker.csv_safe(" =SUM(A1)") == "' =SUM(A1)", "CSV formulas are neutralized")
	var many_current := "keys,en,fr\n"
	var many_previous := "keys,en,fr\n"
	for index in 5001:
		many_current += "key%d,New,Same\n" % index
		many_previous += "key%d,Old,Same\n" % index
	many_current += "missing,Source,\n"
	var large_current := Checker.read_table(fixture("many_current", many_current))
	var large_previous := Checker.read_table(fixture("many_previous", many_previous))
	result = Checker.analyze(large_current, 1, large_previous)
	check(result.errors == 1 and result.warnings == 5001 and result.truncated, "large reports retain accurate totals")
	check(result.findings[0].code == "missing_translation", "errors precede truncated warnings")
	var report_path := "user://report.csv"
	check(Checker.export_report(report_path, Checker.analyze(current, 2, previous)) == OK, "report exports successfully")
	var report_file := FileAccess.open(report_path, FileAccess.READ)
	check(report_file.get_csv_line().size() == 6, "report has expected columns")
	print("Localization QA: %d checks, %d failures" % [checks, failures])
	quit(1 if failures else 0)
