# the app icon: a windmill on a dyke, as a Delft tile with one orange sun
import subprocess
M = """
..................
..#...........#...
...##.......##....
....##.....##..SS.
.....##...##..SSSS
......##.##...SSSS
.......###.....SS.
......#####.......
.....##.#.##......
....##.###.##.....
...##..#o#..##....
..#...##o##...#...
......##o##.......
..l..#######..l...
.lll.#######.lll..
##################
ooo##ooo##ooo##ooo
.lll...lll...lll..
"""
rows = [r for r in M.strip('\n').split('\n')]
C = {'#': '#1c3b8a', 'o': '#4f74c4', 'l': '#a9bfe8', 'S': '#f0641e'}
W = 18; K = 52; PAD = (1024 - W * K) // 2
def svg(bg='#f7f8f4', pad=PAD, k=K):
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" shape-rendering="crispEdges"><rect width="1024" height="1024" fill="{bg}"/>']
    for y, r in enumerate(rows):
        for x, c in enumerate((r + '.' * W)[:W]):
            if c in C: s.append(f'<rect x="{pad + x * k}" y="{pad + y * k}" width="{k}" height="{k}" fill="{C[c]}"/>')
    # the dyke and the water run on to the edges
    y = 15; s.append(f'<rect x="0" y="{pad + y * k}" width="1024" height="{k}" fill="#1c3b8a"/>')
    s.append('</svg>'); return ''.join(s)
open('/tmp/icon.svg', 'w').write(svg())
open('/tmp/mask.svg', 'w').write(svg(pad=(1024 - W * 40) // 2, k=40))
