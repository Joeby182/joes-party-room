mkdir -p log
(TH=1 v/bin/python scenes.py fair bigtop dodge > log/a 2>&1; TH=1 v/bin/python scenes.py ghostbg > log/a2 2>&1) &
(TH=1 v/bin/python scenes.py sky kiosk stallbg > log/b 2>&1; ) &
(TH=1 v/bin/python scenes.py pond cab table > log/c 2>&1; TH=1 SM=200 v/bin/python props.py pz_fish jar > log/c2 2>&1) &
wait
for k in 0 1 2; do PART=$k/3 TH=1 v/bin/python props.py > log/p$k 2>&1 & done; wait; TH=3 SM=200 v/bin/python props.py pz_fish jar > log/c2 2>&1; echo done > log/done
