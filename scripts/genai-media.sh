#!/usr/bin/env bash
# Prepare a GenAI clip for a PortfolioX case study (see .claude/skills/genai-case-study/SKILL.md).
#
#   scripts/genai-media.sh <input.mp4> <profile-slug> <name> [cover-seconds] [sheet-dir]
#
# Writes, inside the repo:
#   public/genai/<slug>/<name>.mp4        remuxed with +faststart (no re-encode: same frames, same quality)
#   public/genai/<slug>/<name>-cover.jpg  one frame at [cover-seconds] (default: middle of the clip)
# and, in [sheet-dir] (default: a temp dir), sheet.jpg: 8 frames across the clip, to check the video by eye.
set -euo pipefail

in="${1:?input mp4}"; slug="${2:?profile slug}"; name="${3:?file name, e.g. jusrecruit-agentic-ats}"
root="$(cd "$(dirname "$0")/.." && pwd)"
out="$root/public/genai/$slug"; mkdir -p "$out"
sheet_dir="${5:-$(mktemp -d)}"; mkdir -p "$sheet_dir"

dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$in")
cover_at="${4:-$(awk -v d="$dur" 'BEGIN{printf "%.2f", d/2}')}"

ffmpeg -v error -y -i "$in" -map 0 -c copy -movflags +faststart "$out/$name.mp4"
ffmpeg -v error -y -ss "$cover_at" -i "$in" -frames:v 1 -q:v 2 "$out/$name-cover.jpg"

# The remux must keep every stream and frame (a smaller file is fine: Flow exports carry padding).
count() { ffprobe -v error -count_packets -show_entries stream=codec_type,nb_read_packets -of csv=p=0 "$1" | tr '\n' ' '; }
a=$(count "$in"); b=$(count "$out/$name.mp4")
[ "$a" = "$b" ] || { echo "Remux changed the streams: '$a' vs '$b'" >&2; exit 1; }

# Contact sheet: 8 evenly spaced frames, 4 x 2.
for i in 0 1 2 3 4 5 6 7; do
  t=$(awk -v d="$dur" -v i="$i" 'BEGIN{printf "%.2f", d*(i+0.5)/8}')
  ffmpeg -v error -y -ss "$t" -i "$in" -frames:v 1 -vf scale=480:-2 "$sheet_dir/f$i.jpg"
done
ffmpeg -v error -y $(for i in 0 1 2 3 4 5 6 7; do printf -- '-i %s ' "$sheet_dir/f$i.jpg"; done) \
  -filter_complex "[0][1][2][3]hstack=4[a];[4][5][6][7]hstack=4[b];[a][b]vstack" "$sheet_dir/sheet.jpg"

ffprobe -v error -show_entries stream=codec_type,width,height:format=duration -of compact "$out/$name.mp4"
echo "video:  public/genai/$slug/$name.mp4 ($(du -h "$out/$name.mp4" | cut -f1))"
echo "cover:  public/genai/$slug/$name-cover.jpg (frame at ${cover_at}s)"
echo "sheet:  $sheet_dir/sheet.jpg"
