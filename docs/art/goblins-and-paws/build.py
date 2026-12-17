#!/usr/bin/env python3
"""Goblin and paw-print art.

Image generation isn't available, so these are hand-built SVGs in the plush
style of the pets (soft gradients, felt grain, upper-left light, stitched
details), matching the accepted starter Dog. Run from the project root:

    python3 docs/art/goblins-and-paws/build.py          # writes the SVG sources here
    sh docs/art/goblins-and-paws/render.sh              # exports PNGs to public/assets

Goblins: 3 variants x 4 states (appear, idle, hit, escape), 256 x 256.
Paws: one stamp per pet (Dog + the six species), 192 x 192.
"""
import math
from pathlib import Path

OUT = Path(__file__).parent

FELT = '''<filter id="felt" filterUnits="userSpaceOnUse" x="0" y="0" width="{s}" height="{s}" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="11" result="noise"/>
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 .4  0 0 0 0 .3  0 0 0 0 .22  0 0 0 .6 -.2" result="grain"/>
      <feComposite in="grain" in2="SourceAlpha" operator="in" result="grainIn"/>
      <feBlend in="grainIn" in2="SourceGraphic" mode="multiply"/>
    </filter>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>'''

INK = '#43291d'

# ---------------------------------------------------------------- goblins

GOBLINS = {
    # light, mid, dark, outline, ear inner, belly
    'moss': dict(light='#c6e3a0', mid='#9dc977', dark='#76a557', line='#557f43', inner='#f3b9a2', belly='#e4f1cc'),
    'plum': dict(light='#ddcdf0', mid='#bba3dc', dark='#957cbf', line='#735c9d', inner='#f5bccb', belly='#efe6f8'),
    'teal': dict(light='#b9e8da', mid='#8dd0bc', dark='#62ab96', line='#4a8a78', inner='#f3b9a2', belly='#ddf3ec'),
}

BODY = 'M128 70 C 184 70 214 112 214 160 C 214 204 180 230 128 230 C 76 230 42 204 42 160 C 42 112 72 70 128 70 Z'
EAR_L = 'M60 128 C 40 116 20 100 8 84 C 6 80 10 78 14 79 C 36 84 62 96 78 108 C 84 122 76 134 60 128 Z'
EAR_L_IN = 'M58 120 C 44 112 30 102 20 90 C 36 94 56 104 68 112 C 70 120 66 124 58 120 Z'


def accessory(name):
    if name == 'moss':  # leaf sprout
        return '''<path d="M128 74 C 128 62 130 54 134 46" fill="none" stroke="#5f8f45" stroke-width="5" stroke-linecap="round"/>
      <path d="M133 50 C 140 34 158 30 168 34 C 164 48 148 56 133 50 Z" fill="#7fb85f" stroke="#557f43" stroke-width="2.5"/>
      <path d="M131 54 C 120 42 104 42 98 48 C 106 60 122 62 131 54 Z" fill="#94c873" stroke="#557f43" stroke-width="2.5"/>
      <path d="M137 49 C 147 42 156 39 163 37" fill="none" stroke="#557f43" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>'''
    if name == 'plum':  # acorn cap
        return '''<path d="M96 84 C 96 60 160 60 160 84 C 150 90 106 90 96 84 Z" fill="#b07a4c" stroke="#7a5034" stroke-width="3"/>
      <path d="M104 78 L 152 78 M 108 70 L 148 70" stroke="#8c5d3b" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round"/>
      <path d="M128 62 C 128 54 132 50 138 48" fill="none" stroke="#7a5034" stroke-width="5" stroke-linecap="round"/>'''
    # teal: tiny mushroom cap
    return '''<path d="M92 88 C 92 52 164 52 164 88 C 150 94 106 94 92 88 Z" fill="#e8786c" stroke="#b5544b" stroke-width="3"/>
      <ellipse cx="112" cy="72" rx="7" ry="5" fill="#fff4e4"/><ellipse cx="140" cy="66" rx="6" ry="4.5" fill="#fff4e4"/>
      <ellipse cx="152" cy="80" rx="4.5" ry="3.5" fill="#fff4e4"/><ellipse cx="126" cy="82" rx="4" ry="3" fill="#fff4e4"/>'''


def face(state):
    blush = '''<ellipse cx="80" cy="170" rx="14" ry="9" fill="#f4a3a0" opacity=".55"/>
      <ellipse cx="176" cy="170" rx="14" ry="9" fill="#f4a3a0" opacity=".55"/>'''
    nose = f'<ellipse cx="128" cy="164" rx="7" ry="5" fill="{INK}" opacity=".35"/>'
    def eye(x, r=14):
        return f'''<ellipse cx="{x}" cy="146" rx="{r - 2}" ry="{r}" fill="{INK}"/>
      <ellipse cx="{x - 4}" cy="{146 - r * .45:.1f}" rx="{r * .32:.1f}" ry="{r * .36:.1f}" fill="#fff" opacity=".85"/>'''
    if state == 'idle':  # sly, mischievous grin with one tooth
        return f'''{eye(100)}{eye(156)}
      <path d="M84 124 Q 98 116 112 124 M 144 124 Q 158 116 172 124" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>
      {nose}{blush}
      <path d="M98 176 Q 128 188 158 174 Q 150 208 128 208 Q 104 208 98 176 Z" fill="#9c4f4b" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M136 182 L 138 194 L 147 180 Z" fill="#fffaf0" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'''
    if state == 'appear':  # pop! wide eyes, little "o"
        return f'''{eye(100, 17)}{eye(156, 17)}
      <path d="M84 118 Q 98 108 112 116 M 144 116 Q 158 108 172 118" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>
      {nose}{blush}
      <ellipse cx="128" cy="190" rx="10" ry="12" fill="#9c4f4b" stroke="{INK}" stroke-width="5"/>'''
    if state == 'hit':  # squeezed > < eyes, wobbly mouth
        return f'''<path d="M86 136 L 110 148 L 86 158 M 170 136 L 146 148 L 170 158" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      {nose}{blush}
      <path d="M104 186 Q 110 178 116 186 Q 122 194 128 186 Q 134 178 140 186 Q 146 194 152 186" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'''
    # escape: wink and tongue out
    return f'''{eye(100)}
      <path d="M144 148 Q 156 138 168 148" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>
      <path d="M84 124 Q 98 116 112 124 M 144 126 Q 158 120 172 128" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>
      {nose}{blush}
      <path d="M106 178 Q 128 196 152 178" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>
      <path d="M128 186 C 128 206 148 206 148 186 Z" fill="#f08d8d" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M138 189 L 138 198" stroke="#d66f72" stroke-width="2.5" stroke-linecap="round"/>'''


def goblin(variant, state):
    c = GOBLINS[variant]
    character = f'''<path d="{EAR_L}" fill="url(#body)" stroke="{c['line']}" stroke-width="4" stroke-linejoin="round"/>
      <path d="{EAR_L_IN}" fill="{c['inner']}"/>
      <g transform="translate(256 0) scale(-1 1)">
        <path d="{EAR_L}" fill="url(#body)" stroke="{c['line']}" stroke-width="4" stroke-linejoin="round"/>
        <path d="{EAR_L_IN}" fill="{c['inner']}"/>
      </g>
      <ellipse cx="100" cy="226" rx="24" ry="12" fill="{c['dark']}" stroke="{c['line']}" stroke-width="3.5"/>
      <ellipse cx="156" cy="226" rx="24" ry="12" fill="{c['dark']}" stroke="{c['line']}" stroke-width="3.5"/>
      <path d="{BODY}" fill="url(#body)"/>
      <g clip-path="url(#bodyClip)">
        <ellipse cx="128" cy="206" rx="50" ry="30" fill="{c['belly']}" opacity=".8"/>
        <path d="{BODY}" fill="none" stroke="{c['dark']}" stroke-width="16" opacity=".45" filter="url(#soft)"/>
        <ellipse cx="102" cy="96" rx="36" ry="16" fill="#fff" opacity=".35" filter="url(#soft)"/>
      </g>
      <path d="{BODY}" fill="none" stroke="{c['line']}" stroke-width="4"/>
      {accessory(variant)}
      {face(state)}'''
    extra_back, extra_front = '', ''
    if state == 'hit':
        character = f'<g transform="translate(128 232) scale(1.12 .84) translate(-128 -232)">{character}</g>'
        star = lambda x, y, s: f'<path transform="translate({x} {y}) scale({s})" d="M0 -12 L 3.5 -4 L 12 -3.5 L 5.5 2.5 L 7.5 11 L 0 6.5 L -7.5 11 L -5.5 2.5 L -12 -3.5 L -3.5 -4 Z" fill="#f6d266" stroke="#c99a2e" stroke-width="2" stroke-linejoin="round"/>'
        extra_front = star(84, 58, 1.1) + star(128, 40, 1.35) + star(172, 58, 1.1)
    elif state == 'escape':
        character = f'<g transform="rotate(12 128 232) translate(4 -6)">{character}</g>'
        extra_back = '''<g fill="none" stroke="#b9ad92" stroke-width="6" stroke-linecap="round" opacity=".8">
        <path d="M14 150 L 44 150"/><path d="M8 176 L 46 176"/><path d="M20 202 L 50 202"/></g>'''
    elif state == 'appear':
        character = f'<g transform="translate(128 232) scale(.96 1.04) translate(-128 -232)">{character}</g>'
        puff = lambda x, y, r: f'<circle cx="{x}" cy="{y}" r="{r}" fill="#f6efdf" stroke="#d8ccb0" stroke-width="3"/>'
        extra_front = puff(40, 232, 14) + puff(62, 240, 11) + puff(216, 232, 14) + puff(194, 240, 11)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <!-- Goblin: {variant}, {state}. Generated by build.py; edit there. -->
  <defs>
    <radialGradient id="body" cx="36%" cy="28%" r="80%">
      <stop offset="0" stop-color="{c['light']}"/><stop offset=".6" stop-color="{c['mid']}"/><stop offset="1" stop-color="{c['dark']}"/>
    </radialGradient>
    {FELT.format(s=256)}
    <clipPath id="bodyClip"><path d="{BODY}"/></clipPath>
  </defs>
  <g filter="url(#felt)">
    <g transform="translate(128 132) scale(.8) translate(-128 -140)">
    {extra_back}
    {character}
    {extra_front}
    </g>
  </g>
</svg>
'''

# ---------------------------------------------------------------- paws

# Each pet has its own print shape in its own palette: pad, darker edge, highlight.
PAWS = {
    'dog':      dict(pad='#a8724f', edge='#7c4d33', hi='#c99674'),
    'cat':      dict(pad='#f0a3a6', edge='#cf7f86', hi='#f8c6c4'),
    'giraffe':  dict(pad='#d39a4a', edge='#a8742e', hi='#e8bd72'),
    'elephant': dict(pad='#8f9db0', edge='#6d7a8c', hi='#b3bfcd'),
    'whale':    dict(pad='#6fa7cf', edge='#4f86ad', hi='#9cc6e2'),
    'lion':     dict(pad='#c3843f', edge='#93602a', hi='#dda866'),
    'dragon':   dict(pad='#7cc489', edge='#589e66', hi='#a8dcae'),
}
CLAW = '#fbf0dc'


def paw_shape(name, edge):
    pad = lambda d, extra='': f'<path d="{d}" fill="url(#pad)" stroke="{edge}" stroke-width="4" stroke-linejoin="round"{extra}/>'
    stitch = lambda d: f'<path d="{d}" fill="none" stroke="#fffaf0" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round" opacity=".6"/>'
    toe = lambda x, y, rx, ry, r: f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" transform="rotate({r} {x} {y})" fill="url(#pad)" stroke="{edge}" stroke-width="4"/>'
    def claw(x, y, r, length=40, width=11):
        return f'<path transform="rotate({r} {x} {y})" d="M{x - width} {y} Q {x} {y - length} {x + width} {y} Z" fill="{CLAW}" stroke="{edge}" stroke-width="3" stroke-linejoin="round"/>'

    if name == 'dog':  # classic paw: oval toes, rounded-triangle heel, blunt nail marks
        toes = [(40, 94, -25), (72, 58, -8), (120, 58, 8), (152, 94, 25)]
        tip = lambda x, y, r, d: (x + d * math.sin(math.radians(r)), y - d * math.cos(math.radians(r)))
        nails = ''.join('<ellipse cx="{:.1f}" cy="{:.1f}" rx="5" ry="8" transform="rotate({} {:.1f} {:.1f})" fill="{}"/>'.format(*tip(x, y, r, 31), r, *tip(x, y, r, 31), edge) for x, y, r in toes)
        return nails + ''.join(toe(x, y, 18, 23, r) for x, y, r in toes) + pad(
            'M96 100 C 130 100 156 128 150 154 C 146 172 120 170 96 162 C 72 170 46 172 42 154 C 36 128 62 100 96 100 Z'
        ) + stitch('M96 114 C 120 114 138 132 136 150 C 132 158 116 156 96 152 C 76 156 60 158 56 150 C 54 132 72 114 96 114 Z')
    if name == 'cat':  # small round toe beans and a three-lobed heel, claws hidden
        toes = ''.join(toe(x, y, 18, 18, 0) for x, y in [(44, 90), (76, 60), (116, 60), (148, 90)])
        return toes + pad(
            'M96 102 C 128 102 150 120 150 142 C 150 160 140 170 128 168 C 118 166 110 174 96 174 '
            'C 82 174 74 166 64 168 C 52 170 42 160 42 142 C 42 120 64 102 96 102 Z'
        ) + stitch('M96 116 C 120 116 136 128 136 142 C 136 152 128 156 120 154 M96 116 C 72 116 56 128 56 142 C 56 152 64 156 72 154')
    if name == 'giraffe':  # cloven hoof: two rounded halves with a gap
        half = 'M88 20 C 64 28 40 70 38 116 C 36 156 54 176 76 176 C 88 176 90 164 89 144 Z'
        return (pad(half) + pad(half, ' transform="translate(192 0) scale(-1 1)"')
                + stitch('M78 44 C 62 66 52 96 52 124 C 52 148 62 160 74 162')
                + stitch('M114 44 C 130 66 140 96 140 124 C 140 148 130 160 118 162'))
    if name == 'elephant':  # big round foot with toenails along the front and a wrinkled sole
        nails = ''.join(
            f'<ellipse cx="{96 + 70 * math.sin(a * 3.14159 / 180):.1f}" cy="{104 - 66 * math.cos(a * 3.14159 / 180):.1f}" rx="13" ry="10" '
            f'transform="rotate({a} {96 + 70 * math.sin(a * 3.14159 / 180):.1f} {104 - 66 * math.cos(a * 3.14159 / 180):.1f})" fill="{CLAW}" stroke="{edge}" stroke-width="3"/>'
            for a in (-56, -28, 0, 28, 56))
        return pad('M96 30 C 146 30 176 64 176 106 C 176 148 144 178 96 178 C 48 178 16 148 16 106 C 16 64 46 30 96 30 Z') + nails + (
            f'<g fill="none" stroke="{edge}" stroke-width="3.5" stroke-linecap="round" opacity=".55">'
            '<path d="M58 104 C 70 96 82 112 96 104 C 110 96 122 112 136 104"/>'
            '<path d="M50 132 C 64 124 78 140 96 132 C 114 124 128 140 142 132"/>'
            '<path d="M66 156 C 80 150 90 162 104 156 C 114 152 122 158 128 156"/></g>'
        ) + stitch('M96 44 C 138 44 162 72 162 106 C 162 142 136 164 96 164 C 56 164 30 142 30 106 C 30 72 54 44 96 44 Z')
    if name == 'whale':  # no paws: a tail-fluke stamp
        return pad(
            'M82 182 C 86 160 88 142 84 126 C 58 120 28 100 14 66 C 40 74 70 72 90 92 C 93 84 95 78 96 72 '
            'C 97 78 99 84 102 92 C 122 72 152 74 178 66 C 164 100 134 120 108 126 C 104 142 106 160 110 182 Z'
        ) + stitch('M34 84 C 52 92 72 96 88 108 M158 84 C 140 92 120 96 104 108') + stitch('M96 116 L 96 166')
    if name == 'lion':  # broad paw, big three-lobed heel, long claws
        toes = [(34, 100, -30), (68, 62, -10), (124, 62, 10), (158, 100, 30)]
        claws = ''.join(claw(x + 26 * math.sin(r * 3.14159 / 180), y - 26 * math.cos(r * 3.14159 / 180), r, 34, 10) for x, y, r in toes)
        return claws + ''.join(toe(x, y, 20, 24, r) for x, y, r in toes) + pad(
            'M96 100 C 136 100 166 124 162 152 C 160 170 146 178 132 174 C 122 172 112 180 96 180 '
            'C 80 180 70 172 60 174 C 46 178 32 170 30 152 C 26 124 56 100 96 100 Z'
        ) + stitch('M96 114 C 128 114 148 132 146 150 M96 114 C 64 114 44 132 46 150')
    # dragon: three long clawed toes on a scaled pad, plus a rear spur
    toes = ''.join(
        f'<g transform="rotate({r} 96 128)">'
        f'<path d="M96 6 Q 84 30 84 44 L 108 44 Q 108 30 96 6 Z" fill="{CLAW}" stroke="{edge}" stroke-width="3" stroke-linejoin="round"/>'
        f'<rect x="80" y="36" width="32" height="92" rx="16" fill="url(#pad)" stroke="{edge}" stroke-width="4"/></g>'
        for r in (-38, 0, 38))
    spur = (f'<path d="M96 186 Q 86 172 86 164 L 106 164 Q 106 172 96 186 Z" fill="{CLAW}" stroke="{edge}" stroke-width="3" stroke-linejoin="round"/>'
            f'<ellipse cx="96" cy="160" rx="16" ry="14" fill="url(#pad)" stroke="{edge}" stroke-width="4"/>')
    scales = f'<g fill="none" stroke="{edge}" stroke-width="3" stroke-linecap="round" opacity=".5">' + ''.join(
        f'<path d="M{x - 9} {y} Q {x} {y + 9} {x + 9} {y}"/>' for x, y in [(84, 118), (108, 118), (96, 132), (76, 140), (116, 140)]) + '</g>'
    return spur + toes + pad('M96 92 C 126 92 142 112 140 136 C 138 156 120 164 96 164 C 72 164 54 156 52 136 C 50 112 66 92 96 92 Z') + scales


def paw(name):
    c = PAWS[name]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192" width="192" height="192">
  <!-- Paw stamp: {name}. Generated by build.py; edit there. -->
  <defs>
    <radialGradient id="pad" cx="35%" cy="30%" r="80%">
      <stop offset="0" stop-color="{c['hi']}"/><stop offset=".55" stop-color="{c['pad']}"/><stop offset="1" stop-color="{c['edge']}"/>
    </radialGradient>
    {FELT.format(s=192)}
  </defs>
  <g filter="url(#felt)">
    {paw_shape(name, c['edge'])}
  </g>
</svg>
'''


if __name__ == '__main__':
    for variant in GOBLINS:
        for state in ('appear', 'idle', 'hit', 'escape'):
            (OUT / f'goblin-{variant}-{state}.svg').write_text(goblin(variant, state))
    for name in PAWS:
        (OUT / f'paw-{name}.svg').write_text(paw(name))
    print('wrote', len(GOBLINS) * 4 + len(PAWS), 'SVGs to', OUT)
