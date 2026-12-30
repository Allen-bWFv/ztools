extends RefCounted

static func create_font(use_fallback: bool) -> FontFile:
    var source := load("res://ExampleLatin.ttf") as FontFile
    var primary := source.duplicate() as FontFile
    primary.allow_system_fallback = false
    var chain: Array[Font] = []
    if use_fallback:
        chain.append(load("res://ExampleFallback.ttf") as Font)
    primary.fallbacks = chain
    return primary
