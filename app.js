const $ = id => document.getElementById(id);
const LISTS = {
  style: ['Ghibli-inspired hand-painted','3D Ghibli-inspired','Modern cinematic anime','90s retro anime','Chibi kawaii','Watercolor anime','Cyberpunk anime','Fantasy isekai','Lo-fi anime','Manga ink','Claymation anime','Pixel art anime'],
  moment: ['Rainy morning','Golden hour','Starry night','Snowy evening','Cozy kitchen','Forest picnic','Seaside sunset','Spring blossoms','Autumn walk','Midnight study'],
  cam: ['Auto mix','Slow zoom in','Slow zoom out','Pan left','Pan right','Tilt up','Tilt down','Static close-up','Orbit','Top-down','Macro'],
  ratio: ['9:16','16:9','1:1','4:5','4:3','3:4','21:9'],
  res: ['360','480','720','1080','1440','2160'],
  fps: ['24','30','48','60']
};
// [filter type, frequency, continuous level, clicks per second]
const GROUPS = {
  'သဘာဝ': {Rain:['highpass',1200,.25,30], Thunderstorm:['lowpass',500,.6,4], 'Ocean waves':['lowpass',700,.5,0], Wind:['bandpass',450,.5,0], Stream:['bandpass',1400,.3,14], Campfire:['lowpass',350,.25,12], 'Night crickets':['bandpass',4500,.02,9], 'Snow steps':['lowpass',900,.02,2]},
  'အစားအစာ': {Frying:['highpass',3000,.2,35], Boiling:['lowpass',600,.25,18], Chopping:['lowpass',1800,0,3], 'Crunchy eating':['bandpass',2500,0,8], Pouring:['bandpass',900,.3,10], Slurping:['bandpass',1100,.15,5], Baking:['lowpass',500,.1,4], 'Ice clinking':['highpass',5000,0,3]},
  'ပစ္စည်း': {Tapping:['bandpass',1600,0,5], Scratching:['highpass',2500,.08,15], Typing:['bandpass',2800,0,9], 'Page turning':['highpass',1800,.03,1], 'Pencil writing':['bandpass',3500,.1,8], 'Soap cutting':['highpass',4000,.04,10], 'Wood carving':['bandpass',800,.05,4], 'Kinetic sand':['lowpass',2200,.2,20]},
  'အနားယူ': {Whisper:['bandpass',2000,.12,0], 'Hair brushing':['highpass',2200,.18,2], 'Fabric rustle':['lowpass',1500,.12,5], 'Cat purring':['lowpass',150,.6,24], Footsteps:['lowpass',500,0,2], Bubbles:['bandpass',700,0,10], Clock:['bandpass',2000,0,1], 'White noise':['lowpass',8000,.2,0]}
};
const SOUND = Object.assign({}, ...Object.values(GROUPS));

for (const [id, items] of Object.entries(LISTS))
  $(id).innerHTML = items.map(v => `<option>${v}</option>`).join('');
$('res').value = '720'; $('fps').value = '30';

$('sounds').innerHTML = Object.entries(GROUPS).map(([g, s]) =>
  `<h3>${g}</h3>` + Object.keys(s).map(n =>
    `<label class="chip"><input type="checkbox" value="${n}"${n === 'Rain' ? ' checked' : ''}>${n}</label>`).join('')).join('');
const picked = () => {
  const p = [...document.querySelectorAll('#sounds input:checked')].map(i => i.value);
  return p.length ? p : ['Rain'];
};
const showPicked = () => $('picked').textContent = 'အသံ: ' + picked().join(', ');
$('sounds').onchange = showPicked; showPicked();
$('plus').onclick = () => $('sheet').showModal();
$('close').onclick = () => $('sheet').close();

const clamp = (id, a, b) => +($(id).value = Math.min(b, Math.max(a, Math.round(+$(id).value) || a)));

function plan() {
  const title = $('title').value.trim();
  if (!title) { $('status').textContent = 'Title အရင်ရိုက်ထည့်ပါ'; $('title').focus(); return null; }
  const n = clamp('count', 1, 20), dur = clamp('dur', 1, 10), sounds = picked();
  const beats = ['opening, the main character arrives','discovering the details','preparing carefully','the main activity, hands at work','a quiet pause to enjoy','a small happy surprise','finishing touches','peaceful ending'];
  return Array.from({length: n}, (_, i) => {
    const beat = beats[n === 1 ? 3 : Math.round(i * (beats.length - 1) / (n - 1))];
    const cam = $('cam').value === 'Auto mix' ? LISTS.cam[1 + i % 6] : $('cam').value;
    const sound = sounds[i % sounds.length];
    const base = `"${title}", scene ${i + 1} of ${n}: ${beat}. ${$('moment').value}. ${$('style').value} anime style`;
    return {cam, sound, dur,
      image: `${base}. Same main character, outfit and setting in every scene. Detailed background, warm soft lighting, expressive mood, ${cam} composition, aspect ratio ${$('ratio').value}, highly detailed.`,
      video: `${base}. Animate the scene: gentle subject motion, camera: ${cam}, drifting environmental motion, calm ASMR pacing, ${dur}-second clip, ${$('fps').value} fps. ASMR sound: ${sound}. Keep character and lighting consistent.`};
  });
}

function show(scenes) {
  $('list').innerHTML = '<button id="all">Prompt အားလုံး Copy</button>';
  const all = scenes.map((s, i) => `Scene ${i + 1}\nIMAGE: ${s.image}\nVIDEO: ${s.video}`).join('\n\n');
  $('all').onclick = e => copy(all, e.target);
  scenes.forEach((s, i) => {
    const a = document.createElement('article');
    a.innerHTML = `<h3>Scene ${i + 1}</h3>`;
    for (const k of ['image', 'video']) {
      const t = document.createElement('textarea'), b = document.createElement('button');
      t.value = s[k]; b.textContent = k + ' prompt Copy';
      b.onclick = () => copy(t.value, b);
      a.append(t, b);
    }
    $('list').append(a);
  });
}
async function copy(text, btn) {
  try { await navigator.clipboard.writeText(text); btn.textContent = 'Copy ပြီး ✓'; }
  catch { btn.textContent = 'Copy မရပါ၊ စာကို ဖိပြီး ကူးပါ'; }
}
$('gen').onclick = () => { const s = plan(); if (s) { show(s); $('status').textContent = ''; } };

function audioStart(ac) {
  const out = ac.createMediaStreamDestination();
  const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  let nodes = [], timer;
  function play(name) {
    stop();
    const [type, freq, level, rate] = SOUND[name];
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noise; src.loop = true; f.type = type; f.frequency.value = freq; g.gain.value = level;
    src.connect(f).connect(g); g.connect(out); g.connect(ac.destination); src.start();
    nodes = [src];
    if (rate) timer = setInterval(() => {
      const s = ac.createBufferSource(), e = ac.createGain(), bp = ac.createBiquadFilter(), t = ac.currentTime;
      s.buffer = noise; bp.type = 'bandpass'; bp.frequency.value = freq * (0.6 + Math.random());
      e.gain.setValueAtTime(0.5, t); e.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      s.connect(bp).connect(e); e.connect(out); e.connect(ac.destination);
      s.start(t, Math.random()); s.stop(t + 0.08);
    }, 1000 / rate);
  }
  function stop() { clearInterval(timer); nodes.forEach(n => n.stop()); nodes = []; }
  return {play, stop, track: out.stream.getAudioTracks()[0]};
}

function draw(ctx, w, h, img, cam, p, t, i) {
  let z = 1.12, x = 0, y = 0;
  if (cam === 'Slow zoom in' || cam === 'Macro') z = 1.05 + .2 * p;
  if (cam === 'Slow zoom out') z = 1.25 - .2 * p;
  if (cam === 'Pan left') x = .05 - .1 * p;
  if (cam === 'Pan right') x = -.05 + .1 * p;
  if (cam === 'Tilt up') y = -.05 + .1 * p;
  if (cam === 'Tilt down') y = .05 - .1 * p;
  if (cam === 'Orbit') { x = .04 * Math.sin(p * 6.28); y = .03 * Math.cos(p * 6.28); }
  ctx.save();
  ctx.translate(w / 2 + x * w, h / 2 + y * h); ctx.scale(z, z); ctx.translate(-w / 2, -h / 2);
  if (img) {
    const s = Math.max(w / img.width, h / img.height);
    ctx.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
  } else {
    const hue = (200 + i * 23) % 360, g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `hsl(${hue},45%,30%)`); g.addColorStop(1, `hsl(${(hue + 160) % 360},60%,72%)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ['#6f9a6a', '#47704f', '#2c4a39'].forEach((c, k) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-w, h * 2);
      for (let q = -10; q <= 50; q++) ctx.lineTo(q * w / 40, h * (.62 + k * .1) + Math.sin(q / 6 + k * 2 + i) * h * .05);
      ctx.lineTo(w * 2, h * 2); ctx.fill();
    });
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,240,200,.7)';
  for (let k = 0; k < 40; k++) {
    ctx.beginPath();
    ctx.arc(((k * .618 + Math.sin(t + k) * .02) % 1) * w, ((k * .377 + t * .04) % 1) * h, Math.min(w, h) * .004, 0, 7);
    ctx.fill();
  }
}

let cancel = false, busy = false, url = '';
$('stop').onclick = () => cancel = true;

$('make').onclick = async () => {
  const scenes = plan();
  if (!scenes || busy) return;
  const cv = $('cv');
  if (!window.MediaRecorder || !cv.captureStream) { $('status').textContent = 'ဒီ browser က video မထုတ်နိုင်ပါ။ Chrome / Safari အသစ်ကို သုံးပါ'; return; }
  busy = true; cancel = false; show(scenes);
  let ac, audio, stream, lock;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    await ac.resume();
    const [a, b] = $('ratio').value.split(':').map(Number), short = +$('res').value;
    const even = v => Math.round(v / 2) * 2;
    cv.width = even(a >= b ? short * a / b : short);
    cv.height = even(a >= b ? short : short * b / a);
    const images = await Promise.all([...$('imgs').files].slice(0, 20).map(f => createImageBitmap(f)));
    const ctx = cv.getContext('2d'), fps = +$('fps').value;
    cv.hidden = false; $('out').hidden = $('dl').hidden = true; $('stop').hidden = false;
    draw(ctx, cv.width, cv.height, images[0], scenes[0].cam, 0, 0, 0);
    audio = audioStart(ac);
    stream = cv.captureStream(fps); stream.addTrack(audio.track);
    const type = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    const rec = new MediaRecorder(stream, {...(type && {mimeType: type}), videoBitsPerSecond: Math.min(40e6, cv.width * cv.height * fps * .12)});
    const chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    const done = new Promise((ok, fail) => { rec.onstop = ok; rec.onerror = () => fail(new Error('recording failed')); });
    try { lock = await navigator.wakeLock?.request('screen'); } catch {}
    rec.start(1000);
    for (let i = 0; i < scenes.length && !cancel; i++) {
      const s = scenes[i];
      audio.play(s.sound);
      $('status').textContent = `Scene ${i + 1}/${scenes.length} ရိုက်နေပါတယ်။ ဒီစာမျက်နှာကို ဖွင့်ထားပါ`;
      await new Promise(next => {
        const start = performance.now();
        const timer = setInterval(() => {
          const el = (performance.now() - start) / 1000;
          draw(ctx, cv.width, cv.height, images.length ? images[i % images.length] : null, s.cam, Math.min(1, el / s.dur), i * s.dur + el, i);
          if (el >= s.dur || cancel) { clearInterval(timer); next(); }
        }, 1000 / fps);
      });
    }
    rec.stop(); await done;
    const blob = new Blob(chunks, {type: rec.mimeType || type});
    if (!blob.size) throw new Error('empty video');
    URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
    $('out').src = $('dl').href = url;
    $('dl').download = 'AsmrVip.' + (blob.type.includes('mp4') ? 'mp4' : 'webm');
    $('out').hidden = $('dl').hidden = false; cv.hidden = true;
    $('status').textContent = 'Video ရပါပြီ';
  } catch (e) {
    $('status').textContent = 'Video ထုတ်မရပါ (' + e.message + ')။ Resolution ကို 720 သို့ လျှော့ပြီး ထပ်စမ်းပါ';
  } finally {
    audio?.stop(); stream?.getTracks().forEach(t => t.stop()); ac?.close(); lock?.release();
    busy = false; $('stop').hidden = true;
  }
};

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
