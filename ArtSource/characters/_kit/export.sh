# bash _kit/export.sh <class> <port>   (from ArtSource/characters): the final round, the previews, the cut-outs, the sheet, the handover
S="C:/Users/user/.claude/skills/pixelcore"; c=$1; export PX_PORT=$2 CHROME="C:/Program Files/Google/Chrome/Application/chrome.exe" PX_GPU=vulkan PX_FFMPEG="C:/Users/user/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin/ffmpeg.exe"
cd "C:/Users/user/DungeonGame/ArtSource/characters/$c" && mkdir -p out
node $S/scripts/round.mjs --note "look items all ticked from the 4x crops and the check clip; nothing changed in the figure" >/dev/null 2>&1
node $S/scripts/round.mjs --timeout 120000 > shots/round.txt 2>&1; grep -E "STATUS" shots/round.txt | cut -c1-120
node $S/scripts/record.mjs index.html --out out/${c}_walk.gif --seconds 1 --fps 12 --box figure:walk-1 --twice 2>&1 | grep -E "twice|WARN" | cut -c1-120
node $S/scripts/record.mjs index.html --out out/k_walk.mp4 --seconds 1 --fps 12 --box figure:walk-1 --params keyout=1 --frames out/kwalk --no-sheet 2>&1 | grep -E "WARN" | cut -c1-120
node ../_kit/keyout.mjs out/kwalk out/${c}_walk_strip.png
node $S/scripts/record.mjs index.html --out out/${c}_idle.gif --seconds 4 --fps 12 --box figure:front 2>&1 | grep -E "WARN" | cut -c1-120
node $S/scripts/record.mjs index.html --out out/k_idle.mp4 --seconds 4 --fps 12 --box figure:front --params keyout=1 --frames out/kidle --no-sheet 2>&1 | grep -E "WARN" | cut -c1-120
node ../_kit/keyout.mjs out/kidle out/${c}_idle_strip.png out/${c}_portrait.png
node $S/scripts/shot.mjs index.html --out out/${c}_sheet.png --t 0 --view final --scale 2 --timeout 120000 2>&1 | tail -1 | cut -c1-40
node $S/scripts/round.mjs --handover 2>&1 | grep -E "HAND OVER|Open|REFUSED" | cut -c1-200
