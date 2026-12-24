# Cuts the paintings of the staff up for the game: python3 pack.py <folder of paintings>
# p- the portrait, f- just the head, s- the murder scene. The paintings are in the project's files, gallows-end/knife/.
from PIL import Image
import os, sys
O, S = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../games/knife/art/'), sys.argv[1] + '/'
def save(im, name): im.convert('RGB').save(O + name + '.webp', quality=80, method=6)
HEAD = {'butler': (.27, .10), 'gardener': (.27, .08), 'nanny': (.27, .05), 'tuner': (.29, .08), 'postman': (.29, .05)}  # top left corner
for c, (x, y) in HEAD.items():
    a = Image.open(S + c + '.jpg'); save(a.resize((640, 800), 3), 'p-' + c)
    b = int(a.width * .42); x, y = int(x * a.width), int(y * a.height); save(a.crop((x, y, x + b, y + b)).resize((200, 200), 3), 'f-' + c)
    a = Image.open(S + 'scene_' + c + '.jpg'); h = int(a.width * 9 / 16); t = max(0, (a.height - h) // 2); save(a.crop((0, t, a.width, t + h)).resize((1280, 720), 3), 's-' + c)
