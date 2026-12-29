extends RefCounted
## Colors for the independent starter example.

const INK := Color("101e2b")
const TEXT := Color("ecf4ef")
const MUTED := Color("acc3c9")
const TEAL := Color("5ee1c2")
const AMBER := Color("ffd184")

static func make_theme() -> Theme:
	var theme := Theme.new()
	theme.default_font_size = 16
	for state in ["normal", "hover", "pressed", "focus"]:
		var style := StyleBoxFlat.new()
		style.bg_color = {"normal":Color("203746"), "hover":Color("285568"), "pressed":Color("1d665b"), "focus":Color(0, 0, 0, 0)}[state]
		style.border_color = AMBER if state == "focus" else Color("427080")
		style.set_border_width_all(2 if state == "focus" else 1)
		style.set_corner_radius_all(8)
		for side in [SIDE_LEFT, SIDE_RIGHT]:
			style.set_content_margin(side, 16)
		for side in [SIDE_TOP, SIDE_BOTTOM]:
			style.set_content_margin(side, 9)
		theme.set_stylebox(state, "Button", style)
	for state in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		theme.set_color(state, "Button", TEXT)
	return theme
