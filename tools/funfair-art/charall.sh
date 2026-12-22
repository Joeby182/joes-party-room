# Every character drawing. The still poses are done at full quality; the moving ones, seen for a tenth of a second each, with fewer samples. strips.py then joins each loop into one picture.
# Drawings already made are skipped, so it can be stopped and started. Delete out/c-* to redo them.
export OUT=${OUT:-out} PX=380 TH=1 SKIP=1
A=duck,coconut,floss,toffee; B=teddy,rat,whippy,balloon
for q in $A $B; do (SM=32 v/bin/python chars.py $q idle,happy,sad,blink,go,back,fly,pull; SM=10 PX=300 v/bin/python chars.py $q walk,cheer,bw,pole) >> log/ch-$q 2>&1 & done
wait; echo done > log/chdone
