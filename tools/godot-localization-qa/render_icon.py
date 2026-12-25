"""Render the original addon icon. Requires Pillow only for regeneration."""
from pathlib import Path
from PIL import Image, ImageDraw

size = 768
image = Image.new("RGBA", (size, size))
draw = ImageDraw.Draw(image)
for y in range(size):
    t = y / (size - 1)
    draw.line((0, y, size, y), fill=(int(19 + 10 * t), int(46 + 32 * t), int(70 + 28 * t), 255))
mask = Image.new("L", (size, size))
ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=142, fill=255)
image.putalpha(mask)
draw = ImageDraw.Draw(image)
draw.rounded_rectangle((138, 130, 511, 572), radius=34, fill="#53869c")
draw.rounded_rectangle((185, 162, 548, 605), radius=34, fill="#d8eef0")
draw.polygon(((441, 162), (548, 269), (441, 269)), fill="#81b9c2")
draw.line(((248, 313), (432, 313)), fill="#527b8b", width=21)
draw.line(((248, 374), (382, 374)), fill="#527b8b", width=21)
draw.ellipse((394, 393, 687, 686), fill="#102e43")
draw.ellipse((409, 408, 672, 671), fill="#47d6ad")
draw.line(((475, 541), (523, 589), (610, 492)), fill="#103f50", width=27, joint="curve")
output = Path(__file__).resolve().parents[2] / "addons/easyfunny_localization_qa/icon.png"
image.resize((256, 256), Image.Resampling.LANCZOS).save(output, optimize=True)
print(output)
