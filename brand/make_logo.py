import math, sys

def qpt(p0, p1, p2, t):
    return tuple((1-t)**2*p0[i] + 2*(1-t)*t*p1[i] + t*t*p2[i] for i in range(2))
def qtan(p0, p1, p2, t):
    return tuple(2*(1-t)*(p1[i]-p0[i]) + 2*t*(p2[i]-p1[i]) for i in range(2))

def seam(cx, cy, r, side, n=5, tick=20):
    # side=-1 left seam, +1 right seam; ends on the circle, bulging toward the center
    a1, a2 = math.radians(180 - 48 if side < 0 else 48), math.radians(180 + 48 if side < 0 else -48)
    p0 = (cx + r*math.cos(a1), cy - r*math.sin(a1))
    p2 = (cx + r*math.cos(a2), cy - r*math.sin(a2))
    p1 = (cx + side*r*0.28, cy)
    path = f'<path d="M {p0[0]:.1f} {p0[1]:.1f} Q {p1[0]:.1f} {p1[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}"/>'
    ticks = []
    for i in range(n):
        t = 0.16 + 0.68 * i / (n - 1)
        x, y = qpt(p0, p1, p2, t)
        tx, ty = qtan(p0, p1, p2, t)
        L = math.hypot(tx, ty); tx, ty = tx/L, ty/L
        nx, ny = -ty, tx
        # V-shaped stitch: two short strokes leaning along the seam
        for s in (-1, 1):
            dx = (nx*s*0.9 + tx*0.45) * tick/2
            dy = (ny*s*0.9 + ty*0.45) * tick/2
            ticks.append(f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{x+dx:.1f}" y2="{y+dy:.1f}"/>')
    return path, "\n".join(ticks)

def svg(bg, fg):
    cx, cy, r = 320, 371, 80
    l_path, l_ticks = seam(cx, cy, r, -1)
    r_path, r_ticks = seam(cx, cy, r, 1)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">
<rect width="640" height="640" fill="{bg}"/>
<g fill="none" stroke="{fg}" stroke-linecap="round" stroke-linejoin="round">
  <rect x="148" y="170" width="344" height="320" rx="44" stroke-width="22"/>
  <line x1="148" y1="250" x2="492" y2="250" stroke-width="22"/>
  <line x1="238" y1="134" x2="238" y2="200" stroke-width="22"/>
  <line x1="402" y1="134" x2="402" y2="200" stroke-width="22"/>
  <circle cx="{cx}" cy="{cy}" r="{r}" stroke-width="13"/>
  <g stroke-width="8">{l_path}{r_path}</g>
  <g stroke-width="6.5">{l_ticks}{r_ticks}</g>
</g>
</svg>'''

open("dark.svg", "w").write(svg("#111111", "#ffffff"))
open("light.svg", "w").write(svg("#ffffff", "#111111"))
