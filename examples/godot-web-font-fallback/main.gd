extends Control

const Chain = preload("res://font_chain.gd")

func _ready() -> void:
    var box := VBoxContainer.new()
    add_child(box)
    box.position = Vector2(24, 24)
    box.add_theme_constant_override("separation", 14)
    for enabled in [false, true]:
        var caption := Label.new()
        caption.text = "Explicit fallback: " + ("ON" if enabled else "OFF")
        box.add_child(caption)
        var sample := Label.new()
        sample.text = "Menu A  中  遊"
        sample.add_theme_font_override("font", Chain.create_font(enabled))
        sample.add_theme_font_size_override("font_size", 32)
        box.add_child(sample)
    var note := Label.new()
    note.text = "Synthetic glyphs demonstrate coverage only."
    box.add_child(note)
