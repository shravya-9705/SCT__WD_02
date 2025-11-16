// Stopwatch with centisecond precision, lap list (prepends newest first),
// keyboard shortcuts: Space -> Start/Pause, L -> Lap, R -> Reset
// Nice button ripple, and update UI classes to show running state.

const timeEl = document.getElementById('time');
const startBtn = document.getElementById('startBtn');
const lapBtn = document.getElementById('lapBtn');
const resetBtn = document.getElementById('resetBtn');
const lapsEl = document.getElementById('laps');

let running = false;
let startTime = 0;
let elapsed = 0; // ms
let rafId = null;
let laps = [];

// format milliseconds to HH : MM : SS . cs
function fmt(ms) {
  const cs = Math.floor((ms % 1000) / 10); // centiseconds
  const s = Math.floor(ms / 1000) % 60;
  const m = Math.floor(ms / 60000) % 60;
  const h = Math.floor(ms / 3600000);
  return `${String(h).padStart(2,'0')} : ${String(m).padStart(2,'0')} : ${String(s).padStart(2,'0')} . ${String(cs).padStart(2,'0')}`;
}

function render() {
  timeEl.textContent = fmt(elapsed);
  startBtn.querySelector('.label').textContent = running ? 'Pause' : 'Start';
  startBtn.classList.toggle('running', running);
  startBtn.setAttribute('aria-pressed', String(running));
  if (running) timeEl.classList.add('running'); else timeEl.classList.remove('running');
}

function tick(now) {
  // now is performance.now passed from RAF
  elapsed = (now - startTime) + elapsedBeforeStart;
  render();
  rafId = requestAnimationFrame(tick);
}

let elapsedBeforeStart = 0;
function start() {
  if (running) return;
  running = true;
  startBtn.querySelector('.icon').textContent = '⏸';
  startTime = performance.now();
  rafId = requestAnimationFrame(function t(now){ tick(now); });
}

function pause() {
  if (!running) return;
  running = false;
  startBtn.querySelector('.icon').textContent = '▶';
  if (rafId) cancelAnimationFrame(rafId);
  rafId = null;
  // capture elapsed before next start
  elapsedBeforeStart = elapsed;
  render();
}

function toggleStart() {
  if (!running) {
    // starting: set startTime offset so elapsed continues
    startTime = performance.now();
    start();
  } else {
    pause();
  }
}

// lap records
function recordLap() {
  if (!running) return;
  const nowMs = elapsed;
  const prev = laps.length ? laps[0].ms : 0; // using newest-first
  const delta = nowMs - (laps.length ? laps[0].ms : 0);
  // store absolute ms; for display we will show absolute
  laps.unshift({ms: nowMs, delta});
  renderLaps();
}

function resetAll() {
  // stop, clear
  running = false;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = null;
  startBtn.querySelector('.icon').textContent = '▶';
  elapsed = 0;
  elapsedBeforeStart = 0;
  laps = [];
  render();
  renderLaps();
}

function renderLaps(){
  lapsEl.innerHTML = '';
  if (laps.length === 0) return;
  // show older at bottom; our array is newest-first so iterate
  laps.forEach((lap, idx) => {
    const li = document.createElement('li');
    const label = document.createElement('div');
    label.className = 'lap-label';
    label.textContent = `Lap ${laps.length - idx}`;

    const time = document.createElement('div');
    time.className = 'lap-time';
    time.textContent = fmt(lap.ms);

    li.appendChild(label);
    li.appendChild(time);
    lapsEl.appendChild(li);
  });
}

// button ripple helper
function ripple(e){
  const btn = e.currentTarget;
  const r = document.createElement('span');
  r.className = 'ripple';
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 1.2;
  r.style.width = r.style.height = size + 'px';
  r.style.left = (e.clientX - rect.left - size/2) + 'px';
  r.style.top = (e.clientY - rect.top - size/2) + 'px';
  btn.appendChild(r);
  setTimeout(()=> r.remove(), 650);
}

// wiring
startBtn.addEventListener('click', (e)=>{
  ripple(e);
  if (!running) {
    // when starting after pause, keep previous elapsedBeforeStart
    start();
  } else {
    pause();
  }
});

lapBtn.addEventListener('click', (e)=>{
  ripple(e);
  recordLap();
});

resetBtn.addEventListener('click', (e)=>{
  ripple(e);
  resetAll();
});

// keyboard shortcuts
window.addEventListener('keydown', (ev)=>{
  if (ev.code === 'Space') { ev.preventDefault(); if (running) pause(); else start(); }
  if (ev.key.toLowerCase() === 'l') recordLap();
  if (ev.key.toLowerCase() === 'r') resetAll();
});

// initial UI state
render();
renderLaps();