#!/bin/sh
# Crops the brief's paintings for menus, portraits and gear icons. Needs ImageMagick. The game never uses them as a playable scene.
set -e; P=art/paintings; O=assets/ui; mkdir -p $O
convert $P/title.jpg -quality 84 $O/title.jpg
convert $P/mara-oren.jpg -crop 887x887+0+0 +repage -resize 640x640 -quality 84 $O/mara.jpg
convert $P/mara-oren.jpg -crop 887x887+887+0 +repage -resize 640x640 -quality 84 $O/oren.jpg
convert $P/vale.jpg -crop 860x860+914+10 +repage -resize 640x640 -quality 84 $O/vale.jpg
i=0; for n in ada kit sera ren; do convert $P/loot.jpg -crop 420x420+$((i*443+12))+12 +repage -resize 224x224 -quality 86 $O/gear-$n.jpg; i=$((i+1)); done
i=0; for n in coat boots gloves charm; do convert $P/loot.jpg -crop 420x420+$((i*443+12))+455 +repage -resize 224x224 -quality 86 $O/gear-$n.jpg; i=$((i+1)); done
convert $P/heroes.jpg -crop 440x850+5+28 +repage -resize x720 -quality 84 $O/fig-ada.jpg
convert $P/heroes.jpg -crop 372x850+462+38 +repage -resize x720 -quality 84 $O/fig-kit.jpg
convert $P/heroes.jpg -crop 420x850+850+26 +repage -resize x720 -quality 84 $O/fig-sera.jpg
convert $P/heroes.jpg -crop 396x850+1270+36 +repage -resize x720 -quality 84 $O/fig-ren.jpg
convert $P/heroes.jpg -crop 200x200+118+34 +repage -filter point -resize 400x400 -quality 84 $O/ada.jpg
convert $P/heroes.jpg -crop 200x200+538+48 +repage -filter point -resize 400x400 -quality 84 $O/kit.jpg
convert $P/heroes.jpg -crop 200x200+974+88 +repage -filter point -resize 400x400 -quality 84 $O/sera.jpg
convert $P/heroes.jpg -crop 200x200+1378+38 +repage -filter point -resize 400x400 -quality 84 $O/ren.jpg
