"""Three pupils who say the typical mistakes aloud: transparent pictures for the pages of the errors. usage: blender -b --factory-startup --python nx_pupils.py -- OUT"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fl_folk import *
out = sys.argv[sys.argv.index('--') + 1]


def boy(): return bola('coral', False) + arm(-1, (-.19, -.07, .36), 'coral', sh=(.1, 0, .535), r=.042) + arm(1, (.21, -.13, .72), 'coral', sh=(.1, 0, .535), r=.042, el=(.215, -.02, .55))


def girl():  # her dress is the bright silk of today's shops, cut plainly
    o = [q for q in qiz('white', 'coral', 'ikat2')]; k = karm((-.2, -.07, .37), (.2, -.07, .37), 'white', 'ikat2'); [bpy.data.objects.remove(x) for x in k]; n = len(k); [bpy.data.objects.remove(x) for x in o[-n:]]
    return o[:-n] + arm(-1, (-.21, -.13, .7), 'white', sh=(.1, 0, .535), r=.042, tile='ikat2', el=(-.215, -.02, .55)) + arm(1, (.2, -.07, .37), 'white', sh=(.1, 0, .535), r=.042, tile='ikat2')


KINDS.update(boy=boy, girl=girl)
for n, (kind, turn) in enumerate((('boy', 26), ('girl', 22), ('qiz2', 26)), 1):
    reset(); o = person(kind); o.rotation_euler = (0, 0, radians(turn)); studio(res=(480, 640), samples=48, transparent=True, strength=.95, sun=3.0); camera((0, -6, .95), (0, 0, .535), 206); shot(os.path.join(out, f'pupil_{n}.png'))
