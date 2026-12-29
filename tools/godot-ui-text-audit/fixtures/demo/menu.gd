extends Control

func _ready() -> void:
    $Greeting.text = "Harbor operations"
    $Play.tooltip_text = tr("START_SHIFT_HELP")
    # $Play.text = "This comment is not UI"
