"""Generate the original, deterministic starter chart using only the standard library."""
from math import sin
from pathlib import Path

parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="900" height="360" viewBox="0 0 900 360">',
         '<rect x="1" y="1" width="898" height="358" rx="18" fill="#122735" stroke="#427080" stroke-width="2"/>']
for x in range(30, 900, 30):
    parts.append(f'<path d="M{x} 10V350" stroke="#284352" stroke-width="1"/>')
for y in range(30, 360, 30):
    parts.append(f'<path d="M10 {y}H890" stroke="#284352" stroke-width="1"/>')
for i in range(11):
    points = [(x, 27 + i * 9 + 14 * sin(x / 100 + i / 9) + 8 * sin(x / 43)) for x in range(12, 890, 8)]
    d = "M" + " L".join(f"{x} {y:.1f}" for x, y in points)
    parts.append(f'<path d="{d}" fill="none" stroke="#39746f" stroke-width="1.5"/>')
for i in range(6):
    points = [(x, 300 + i * 8 + 13 * sin(x / 110 + i / 7)) for x in range(12, 890, 8)]
    d = "M" + " L".join(f"{x} {y:.1f}" for x, y in points)
    parts.append(f'<path d="{d}" fill="none" stroke="#376071" stroke-width="1.5"/>')
parts.append('<path d="M75 245 C230 240 250 160 400 175 S640 235 815 105" fill="none" stroke="#5ee1c2" stroke-width="3" stroke-dasharray="10 9"/>')
for x, y in [(75, 245), (400, 175), (815, 105)]:
    parts.append(f'<circle cx="{x}" cy="{y}" r="10" fill="#122735" stroke="#ffd184" stroke-width="3"/><circle cx="{x}" cy="{y}" r="3" fill="#ffd184"/>')
parts.append('</svg>')
Path(__file__).with_name('harbor_chart.svg').write_text('\n'.join(parts) + '\n', encoding='utf-8')
