extends SceneTree

const Chain = preload("res://font_chain.gd")

func _initialize() -> void:
    var plain := Chain.create_font(false)
    var combined := Chain.create_font(true)
    var checks := {
        "latin": plain.has_char(0x41),
        "plain_missing_cjk": not plain.has_char(0x4e2d),
        "fallback_cjk": combined.has_char(0x4e2d),
        "unknown_missing": not combined.has_char(0x3076),
        "system_disabled": not combined.allow_system_fallback
    }
    var passed := true
    for value in checks.values():
        passed = passed and value
    print("FONT_CHECK=" + JSON.stringify(checks))
    quit(0 if passed else 1)
