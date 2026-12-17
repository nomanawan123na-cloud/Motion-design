// Renders index.html frame-by-frame with headless Chromium and encodes an MP4 with ffmpeg.
//   node render.js                 -> out/aventus-smell-like-luxury.mp4
//   node render.js --stills 2,5,8  -> out/stills/*.png (quick look at chosen seconds)
const { chromium } = require('playwright');
const { spawn, spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const OUT_DIR = path.join(__dirname, 'out');
const VIDEO = path.join(OUT_DIR, 'aventus-smell-like-luxury.mp4');
const WAV = path.join(OUT_DIR, 'soundtrack.wav');

function buildAudio(dur) {
  // Sound design synthesised with ffmpeg: warm pad, formation riser, glass chimes, cap whoosh, atomiser clicks and sprays.
  const inputs = [
    `aevalsrc='0.07*sin(2*PI*55*t)+0.045*sin(2*PI*82.41*t)+0.035*sin(2*PI*110*t)*(0.6+0.4*sin(2*PI*0.2*t))+0.02*sin(2*PI*164.8*t)':s=48000:d=${dur}`,
    `anoisesrc=d=3.6:c=pink:a=0.5:r=48000`,
    `aevalsrc='(0.08*sin(2*PI*659.25*t)+0.12*sin(2*PI*1318.5*t)+0.08*sin(2*PI*1975.5*t)+0.05*sin(2*PI*2637*t))*exp(-1.8*t)':s=48000:d=3.5`,
    `anoisesrc=d=0.9:c=pink:a=0.6:r=48000`,
    `aevalsrc='0.5*sin(2*PI*2300*t)*exp(-70*t)':s=48000:d=0.12`,
    `anoisesrc=d=1.6:c=white:a=0.6:r=48000`,
    `aevalsrc='0.5*sin(2*PI*2300*t)*exp(-70*t)':s=48000:d=0.12`,
    `anoisesrc=d=1.0:c=white:a=0.6:r=48000`,
    `aevalsrc='(0.07*sin(2*PI*880*t)+0.11*sin(2*PI*1760*t)+0.07*sin(2*PI*2217.5*t)+0.05*sin(2*PI*2637*t))*exp(-1.2*t)':s=48000:d=4`,
  ];
  const fc = [
    `[0]afade=t=in:d=2,afade=t=out:st=${dur - 1.4}:d=1.4[pad]`,
    `[1]bandpass=f=1100:width_type=o:w=2,afade=t=in:d=3.1:curve=exp,afade=t=out:st=3.1:d=0.5,adelay=1000,volume=0.35[rise]`,
    `[2]adelay=4300,volume=0.8[bell1]`,
    `[3]bandpass=f=700:width_type=o:w=1.5,afade=t=in:d=0.45,afade=t=out:st=0.45:d=0.45,adelay=6350,volume=0.35[cap]`,
    `[4]adelay=7100,volume=0.5[click1]`,
    `[5]highpass=f=2600,lowpass=f=12000,afade=t=in:d=0.03,afade=t=out:st=0.5:d=1.1,adelay=7220,volume=0.45[spray1]`,
    `[6]adelay=8860,volume=0.5[click2]`,
    `[7]highpass=f=3000,lowpass=f=12000,afade=t=in:d=0.02,afade=t=out:st=0.2:d=0.8,adelay=8980,volume=0.42[spray2]`,
    `[8]adelay=9300,volume=0.8[bell2]`,
    `[pad][rise][bell1][cap][click1][spray1][click2][spray2][bell2]amix=inputs=9:normalize=0,volume=6dB,alimiter=limit=0.9,atrim=0:${dur},afade=t=out:st=${dur - 0.6}:d=0.6,aformat=channel_layouts=stereo[a]`,
  ].join(';');
  const args = ['-y', '-loglevel', 'error'];
  inputs.forEach(i => args.push('-f', 'lavfi', '-i', i));
  args.push('-filter_complex', fc, '-map', '[a]', '-ar', '48000', WAV);
  const r = spawnSync('ffmpeg', args, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('audio build failed');
}

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const stillsArg = process.argv.indexOf('--stills');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => { console.error('page error:', e); process.exit(1); });
  await page.goto('file://' + path.join(__dirname, 'index.html') + '?render=1');
  await page.evaluate(() => window.__ready);
  const { fps, frames } = await page.evaluate(() => ({ fps: window.FPS, frames: window.FRAMES }));

  if (stillsArg > 0) {
    const dir = path.join(OUT_DIR, 'stills'); fs.mkdirSync(dir, { recursive: true });
    for (const s of process.argv[stillsArg + 1].split(',').map(Number)) {
      const d = await page.evaluate(i => window.__frame(i), Math.round(s * fps));
      const f = path.join(dir, `t${s.toFixed(2)}.png`);
      fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log(f);
    }
    await browser.close(); return;
  }

  buildAudio(frames / fps);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-i', WAV,
    '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-tune', 'film', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', VIDEO], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise(r => ff.on('close', r));
  const t0 = Date.now();
  for (let i = 0; i < frames; i++) {
    const d = await page.evaluate(i => window.__frame(i), i);
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 30 === 0) console.log(`frame ${i}/${frames}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  const code = await done;
  await browser.close();
  if (code !== 0) throw new Error('ffmpeg failed');
  console.log('wrote', VIDEO);
})().catch(e => { console.error(e); process.exit(1); });
