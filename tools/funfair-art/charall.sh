# Every character drawing at full quality: two halves side by side. Then strips.py joins the loops into strips.
export OUT=${OUT:-out} PX=380 SM=32 TH=1
v/bin/python chars.py duck,coconut,floss,toffee idle,happy,sad,blink,go,back,fly,pull,walk,cheer,bw,pole > log/ch1 2>&1 &
v/bin/python chars.py teddy,rat,whippy,balloon idle,happy,sad,blink,go,back,fly,pull,walk,cheer,bw,pole > log/ch2 2>&1 &
wait; echo done > log/chdone
