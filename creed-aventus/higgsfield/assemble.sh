#!/usr/bin/env bash
# Joins the two Higgsfield clips into one 1080x1080 video and adds the sound design.
#   clip1-1080p.mp4 : nodes -> wireframe -> bottle, text fades in (ends on the keyframe)
#   clip2-1080p.mp4 : cap lifts, spray toward camera, sprinkles become bokeh, text highlight
set -euo pipefail
cd "$(dirname "$0")"
OUT=aventus-smell-like-luxury-1080x1080.mp4
D=11
ffmpeg -y -loglevel error \
  -i clip1-1080p.mp4 -i clip2-1080p.mp4 \
  -f lavfi -i "aevalsrc='0.07*sin(2*PI*55*t)+0.045*sin(2*PI*82.41*t)+0.035*sin(2*PI*110*t)*(0.6+0.4*sin(2*PI*0.2*t))+0.02*sin(2*PI*164.8*t)':s=48000:d=$D" \
  -f lavfi -i "anoisesrc=d=3.2:c=pink:a=0.5:r=48000" \
  -f lavfi -i "aevalsrc='(0.08*sin(2*PI*659.25*t)+0.12*sin(2*PI*1318.5*t)+0.08*sin(2*PI*1975.5*t)+0.05*sin(2*PI*2637*t))*exp(-1.8*t)':s=48000:d=3.5" \
  -f lavfi -i "anoisesrc=d=0.9:c=pink:a=0.6:r=48000" \
  -f lavfi -i "aevalsrc='0.5*sin(2*PI*2300*t)*exp(-70*t)':s=48000:d=0.12" \
  -f lavfi -i "anoisesrc=d=2.0:c=white:a=0.6:r=48000" \
  -f lavfi -i "aevalsrc='(0.07*sin(2*PI*880*t)+0.11*sin(2*PI*1760*t)+0.07*sin(2*PI*2217.5*t)+0.05*sin(2*PI*2637*t))*exp(-1.1*t)':s=48000:d=3" \
  -filter_complex "
    [0:v]scale=1080:1080:flags=lanczos,fps=30,setsar=1,format=yuv420p[v0];
    [1:v]trim=start_frame=1,setpts=PTS-STARTPTS,scale=1080:1080:flags=lanczos,fps=30,setsar=1,format=yuv420p[v1];
    [v0][v1]concat=n=2:v=1:a=0,fade=t=in:d=0.4,fade=t=out:st=$(echo "$D-0.5" | bc):d=0.5[v];
    [2]afade=t=in:d=1.5,afade=t=out:st=$(echo "$D-1.4" | bc):d=1.4[pad];
    [3]bandpass=f=1100:width_type=o:w=2,afade=t=in:d=2.6:curve=exp,afade=t=out:st=2.6:d=0.6,adelay=400,volume=0.35[rise];
    [4]adelay=3700,volume=0.8[bell1];
    [5]bandpass=f=700:width_type=o:w=1.5,afade=t=in:d=0.45,afade=t=out:st=0.45:d=0.45,adelay=5200,volume=0.35[cap];
    [6]adelay=6900,volume=0.5[click];
    [7]highpass=f=2600,lowpass=f=12000,afade=t=in:d=0.04,afade=t=out:st=0.7:d=1.3,adelay=7000,volume=0.5[spray];
    [8]adelay=8300,volume=0.8[bell2];
    [pad][rise][bell1][cap][click][spray][bell2]amix=inputs=7:normalize=0,volume=6dB,alimiter=limit=0.9,atrim=0:$D,afade=t=out:st=$(echo "$D-0.6" | bc):d=0.6,aformat=channel_layouts=stereo[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
ffprobe -v error -show_entries stream=codec_name,width,height:format=duration,size -of compact "$OUT"
