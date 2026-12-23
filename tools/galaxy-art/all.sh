# Every Galaxy picture, then the preview shots. Run from a folder with a bpy venv in v/ and Chango.ttf in it; about 10 minutes on 4 cores.
# preview.html also wants Baloo 2 (Google Fonts) saved as g/baloo.ttf.
P=v/bin/python; G=${G:-$(dirname "$0")}; export OUT=g; mkdir -p g
$P $G/galaxy.py map; $P $G/galaxy.py sky; TH=4 SM=24 $P $G/galaxy.py bits
(Q=1.4 SM=16 TH=2 $P $G/galaxy.py world candy ice & Q=1.4 SM=16 TH=2 $P $G/galaxy.py world lava jungle & wait)
(PX=900 SM=40 TH=2 $P $G/gchars.py alien,spaceman,robot,moon idle,happy & PX=900 SM=40 TH=2 $P $G/gchars.py star,cow,rocket,blob idle,happy & wait)
node $G/shots.js g o map fork chars clip
