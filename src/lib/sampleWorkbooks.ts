export const WELLHEAD_VALVE_WORKBOOK_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PET 2013 Workbook: Onshore Christmas Tree & Choke Control</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      padding: 24px;
      line-height: 1.5;
    }
    .wrap { max-width: 960px; margin: 0 auto; }
    header { margin-bottom: 18px; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px; }
    h1 { font-size: 1.3rem; margin: 0 0 4px; font-weight: 700; }
    .sub { color: #475569; font-size: 0.9rem; margin: 0; }
    .grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 20px; align-items: start; }
    @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } }
    .panel {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 18px;
    }
    svg { width: 100%; height: 320px; background: #0f172a; border-radius: 8px; display: block; }
    .metrics {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-top: 12px;
    }
    .metric {
      background: #f1f5f9;
      border-radius: 8px;
      padding: 10px 12px;
    }
    .metric-label { font-size: 0.72rem; color: #475569; }
    .metric-val {
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 1.05rem;
      font-weight: 700;
      margin-top: 2px;
    }
    .valve-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 12px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      margin-bottom: 10px;
    }
    .valve-name { font-size: 0.88rem; font-weight: 600; }
    .valve-role { font-size: 0.76rem; color: #64748b; }
    button {
      padding: 7px 12px;
      border-radius: 6px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
    }
    button.open { background: #ecfdf5; border-color: #059669; color: #065f46; }
    button.closed { background: #fef2f2; border-color: #dc2626; color: #991b1b; }
    button.primary { background: #1d4ed8; border-color: #1d4ed8; color: #ffffff; }
    .slider-box { margin-top: 12px; padding-top: 12px; border-top: 1px solid #e2e8f0; }
    .slider-box label {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
      font-weight: 600;
      margin-bottom: 6px;
    }
    input[type="range"] { width: 100%; accent-color: #1d4ed8; }
    .status-note {
      margin-top: 12px;
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 0.84rem;
      background: #eff6ff;
      color: #1e3a8a;
      border: 1px solid #bfdbfe;
    }
    .quiz { margin-top: 18px; }
    .quiz h2 { font-size: 1rem; margin: 0 0 8px; }
    .opt { display: block; width: 100%; text-align: left; margin-bottom: 8px; padding: 10px 12px; background: #f8fafc; }
    .opt.ok { background: #ecfdf5; border-color: #059669; color: #065f46; }
    .opt.bad { background: #fef2f2; border-color: #dc2626; color: #991b1b; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>Onshore Christmas Tree & Choke Control Lab</h1>
      <p class="sub">TVETMARA Kemaman — Diploma in Petroleum Engineering Technology (Onshore Operation)</p>
    </header>

    <div class="grid">
      <div class="panel">
        <svg id="treeSvg" viewBox="0 0 420 300"></svg>
        <div class="metrics">
          <div class="metric">
            <div class="metric-label">Tubing Head (THP)</div>
            <div class="metric-val" id="thpVal">1,250 psi</div>
          </div>
          <div class="metric">
            <div class="metric-label">Flowline Pressure</div>
            <div class="metric-val" id="flpVal">340 psi</div>
          </div>
          <div class="metric">
            <div class="metric-label">Onshore Oil Rate</div>
            <div class="metric-val" id="rateVal">620 bpd</div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="valve-row">
          <div>
            <div class="valve-name">Lower Master Valve (LMV)</div>
            <div class="valve-role">Primary vertical wellbore isolation</div>
          </div>
          <button id="btnLmv" class="open" onclick="toggleValve('lmv')">OPEN</button>
        </div>

        <div class="valve-row">
          <div>
            <div class="valve-name">Upper Master Valve (UMV)</div>
            <div class="valve-role">Working master isolation valve</div>
          </div>
          <button id="btnUmv" class="open" onclick="toggleValve('umv')">OPEN</button>
        </div>

        <div class="valve-row">
          <div>
            <div class="valve-name">Production Wing Valve (PWV)</div>
            <div class="valve-role">Controls lateral flow to choke manifold</div>
          </div>
          <button id="btnPwv" class="open" onclick="toggleValve('pwv')">OPEN</button>
        </div>

        <div class="valve-row">
          <div>
            <div class="valve-name">Swab Valve (Top Cap)</div>
            <div class="valve-role">Wireline / slickline vertical entry (keep closed in production)</div>
          </div>
          <button id="btnSwab" class="closed" onclick="toggleValve('swab')">CLOSED</button>
        </div>

        <div class="slider-box">
          <label>Adjustable Choke Opening <span id="chokeLbl">40%</span></label>
          <input type="range" id="chokeSlider" min="0" max="100" step="5" value="40" />
        </div>

        <div style="display:flex; gap:8px; margin-top:12px;">
          <button class="primary" onclick="normalProduction()">Normal Production</button>
          <button onclick="safeShutIn()">Safe Well Shut-In</button>
        </div>

        <div class="status-note" id="opNote">
          Wellhead is flowing normally through the adjustable choke to the gathering manifold.
        </div>
      </div>
    </div>

    <div class="panel quiz">
      <h2>Onshore Operation Procedure Check</h2>
      <p style="font-size:0.88rem; margin:0 0 10px;">During a routine non-emergency onshore well shut-in, which valve should be closed first to preserve the master valves from erosion?</p>
      <button class="opt" onclick="checkQuiz(this, false)">Lower Master Valve (LMV) first</button>
      <button class="opt" onclick="checkQuiz(this, true)">Production Wing Valve (PWV) first (or choke down then close PWV)</button>
      <button class="opt" onclick="checkQuiz(this, false)">Swab Valve first</button>
      <div id="quizMsg" style="font-size:0.85rem; margin-top:6px; font-weight:600;"></div>
    </div>
  </div>

  <script>
    const state = { lmv: true, umv: true, pwv: true, swab: false, choke: 40 };

    function toggleValve(k) {
      state[k] = !state[k];
      render();
    }

    function normalProduction() {
      state.lmv = true;
      state.umv = true;
      state.pwv = true;
      state.swab = false;
      state.choke = 40;
      document.getElementById('chokeSlider').value = 40;
      render();
    }

    function safeShutIn() {
      state.choke = 0;
      document.getElementById('chokeSlider').value = 0;
      state.pwv = false;
      state.umv = false;
      state.lmv = true;
      state.swab = false;
      render();
    }

    function render() {
      const setBtn = (id, isOpen) => {
        const el = document.getElementById(id);
        el.textContent = isOpen ? 'OPEN' : 'CLOSED';
        el.className = isOpen ? 'open' : 'closed';
      };
      setBtn('btnLmv', state.lmv);
      setBtn('btnUmv', state.umv);
      setBtn('btnPwv', state.pwv);
      setBtn('btnSwab', state.swab);

      document.getElementById('chokeLbl').textContent = state.choke + '%';

      const flowing = state.lmv && state.umv && state.pwv && state.choke > 0;
      const rate = flowing ? Math.round((state.choke / 100) * 1550) : 0;
      const thp = flowing ? Math.round(1450 - (state.choke / 100) * 500) : 1620;
      const flp = flowing ? Math.round(120 + (state.choke / 100) * 550) : 45;

      document.getElementById('thpVal').textContent = thp.toLocaleString() + ' psi';
      document.getElementById('flpVal').textContent = flp.toLocaleString() + ' psi';
      document.getElementById('rateVal').textContent = rate.toLocaleString() + ' bpd';

      const note = document.getElementById('opNote');
      if (state.swab && (state.lmv || state.umv)) {
        note.textContent = 'WARNING: Swab valve is OPEN with master valves open — lubricator pressure containment required!';
        note.style.background = '#fef2f2';
        note.style.color = '#991b1b';
        note.style.borderColor = '#fecaca';
      } else if (!flowing) {
        note.textContent = 'Well is shut in. Static shut-in tubing head pressure (SITHP) stabilized at 1,620 psi.';
        note.style.background = '#f1f5f9';
        note.style.color = '#334155';
        note.style.borderColor = '#cbd5e1';
      } else {
        note.textContent = 'Well is flowing cleanly at ' + rate + ' bpd through a ' + state.choke + '% adjustable choke.';
        note.style.background = '#eff6ff';
        note.style.color = '#1e3a8a';
        note.style.borderColor = '#bfdbfe';
      }

      const vColor = (open) => (open ? '#10b981' : '#ef4444');
      const flowColor = flowing ? '#38bdf8' : '#334155';
      document.getElementById('treeSvg').innerHTML =
        '<rect x="155" y="45" width="34" height="225" fill="#1e293b" stroke="#475569"/>' +
        '<rect x="172" y="105" width="185" height="26" fill="#1e293b" stroke="#475569"/>' +
        '<line x1="172" y1="265" x2="172" y2="118" stroke="' + (state.lmv && state.umv ? '#38bdf8' : '#334155') + '" stroke-width="6"/>' +
        '<line x1="172" y1="118" x2="355" y2="118" stroke="' + flowColor + '" stroke-width="6"/>' +
        '<circle cx="172" cy="225" r="15" fill="' + vColor(state.lmv) + '" stroke="#0f172a" stroke-width="2"/>' +
        '<text x="200" y="230" fill="#e2e8f0" font-size="11">LMV</text>' +
        '<circle cx="172" cy="172" r="15" fill="' + vColor(state.umv) + '" stroke="#0f172a" stroke-width="2"/>' +
        '<text x="200" y="177" fill="#e2e8f0" font-size="11">UMV</text>' +
        '<circle cx="235" cy="118" r="15" fill="' + vColor(state.pwv) + '" stroke="#0f172a" stroke-width="2"/>' +
        '<text x="220" y="96" fill="#e2e8f0" font-size="11">PWV</text>' +
        '<rect x="285" y="102" width="36" height="32" rx="4" fill="#1d4ed8" stroke="#93c5fd"/>' +
        '<text x="290" y="95" fill="#93c5fd" font-size="10">CHOKE ' + state.choke + '%</text>' +
        '<circle cx="172" cy="68" r="14" fill="' + vColor(state.swab) + '" stroke="#0f172a" stroke-width="2"/>' +
        '<text x="198" y="72" fill="#e2e8f0" font-size="11">SWAB</text>' +
        '<text x="120" y="288" fill="#94a3b8" font-size="11">ONSHORE WELLHEAD W-104</text>';
    }

    function checkQuiz(btn, ok) {
      document.querySelectorAll('.opt').forEach((b) => b.classList.remove('ok', 'bad'));
      btn.classList.add(ok ? 'ok' : 'bad');
      document.getElementById('quizMsg').textContent = ok
        ? 'Correct: Closing the Wing Valve (or choking down first) protects the Master Valves from fluid cutting.'
        : 'Incorrect: Always isolate flow at the choke/wing valve before closing master valves.';
    }

    document.getElementById('chokeSlider').addEventListener('input', (e) => {
      state.choke = parseInt(e.target.value, 10);
      render();
    });
    render();
  </script>
</body>
</html>`;

export const SEPARATOR_OPERATIONS_WORKBOOK_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PET 2043 Workbook: Onshore Three-Phase Separator Control</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      padding: 24px;
    }
    .wrap { max-width: 960px; margin: 0 auto; }
    h1 { font-size: 1.3rem; margin: 0 0 4px; }
    p.desc { margin: 0 0 18px; color: #475569; font-size: 0.9rem; }
    .grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 20px; }
    @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px; }
    canvas { width: 100%; height: 280px; background: #0f172a; border-radius: 8px; display: block; }
    .ctrl { margin-bottom: 13px; }
    .ctrl label {
      display: flex;
      justify-content: space-between;
      font-size: 0.84rem;
      font-weight: 600;
      margin-bottom: 4px;
    }
    input[type="range"] { width: 100%; accent-color: #1d4ed8; }
    .status {
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 0.84rem;
      font-weight: 600;
      margin-top: 10px;
    }
    .ok { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
    .warn { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    button {
      margin-top: 10px;
      padding: 8px 12px;
      border-radius: 6px;
      border: 1px solid #cbd5e1;
      background: #fff;
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>Three-Phase Onshore Separator Level & Pressure Lab</h1>
    <p class="desc">TVETMARA Kemaman — Balance oil/water inflow rates against LCV drain openings to maintain stable phase separation without gas blowby or liquid carryover.</p>
    <div class="grid">
      <div class="card">
        <canvas id="sepCanvas" width="560" height="280"></canvas>
        <div style="display:flex; justify-content:space-between; margin-top:10px; font-size:0.78rem; color:#475569;">
          <span>Top: Gas Phase</span>
          <span>Middle: Crude Oil Layer</span>
          <span>Bottom: Produced Water</span>
        </div>
      </div>
      <div class="card">
        <div class="ctrl">
          <label>Well Fluid Inflow <span id="inflowLbl">1,000 bpd</span></label>
          <input type="range" id="inflow" min="200" max="2000" step="100" value="1000" />
        </div>
        <div class="ctrl">
          <label>Water Cut (%) <span id="wcLbl">30%</span></label>
          <input type="range" id="waterCut" min="10" max="70" step="5" value="30" />
        </div>
        <div class="ctrl">
          <label>Oil LCV Opening <span id="oilValveLbl">50%</span></label>
          <input type="range" id="oilValve" min="0" max="100" step="5" value="50" />
        </div>
        <div class="ctrl">
          <label>Water LCV Opening <span id="waterValveLbl">35%</span></label>
          <input type="range" id="waterValve" min="0" max="100" step="5" value="35" />
        </div>
        <div id="alarmBox" class="status ok">Normal Operating Band — Clean 3-Phase Separation</div>
        <button onclick="resetSep()">Reset to Steady State</button>
      </div>
    </div>
  </div>
  <script>
    const c = document.getElementById('sepCanvas');
    const ctx = c.getContext('2d');
    let waterLvl = 0.25;
    let oilLvl = 0.55;
    let phase = 0;

    function resetSep() {
      document.getElementById('inflow').value = 1000;
      document.getElementById('waterCut').value = 30;
      document.getElementById('oilValve').value = 50;
      document.getElementById('waterValve').value = 35;
      waterLvl = 0.25;
      oilLvl = 0.55;
    }

    function step() {
      const inflow = parseFloat(document.getElementById('inflow').value);
      const wc = parseFloat(document.getElementById('waterCut').value) / 100;
      const ov = parseFloat(document.getElementById('oilValve').value) / 100;
      const wv = parseFloat(document.getElementById('waterValve').value) / 100;

      document.getElementById('inflowLbl').textContent = inflow.toLocaleString() + ' bpd';
      document.getElementById('wcLbl').textContent = Math.round(wc * 100) + '%';
      document.getElementById('oilValveLbl').textContent = Math.round(ov * 100) + '%';
      document.getElementById('waterValveLbl').textContent = Math.round(wv * 100) + '%';

      const waterIn = (inflow / 2000) * wc;
      const oilIn = (inflow / 2000) * (1 - wc);
      const waterOut = wv * 0.65;
      const oilOut = ov * 0.7;

      waterLvl = Math.max(0.05, Math.min(0.65, waterLvl + (waterIn - waterOut) * 0.004));
      const oilThick = Math.max(0.06, Math.min(0.45, oilLvl - waterLvl + (oilIn - oilOut) * 0.004));
      oilLvl = Math.min(0.92, waterLvl + oilThick);

      const alarm = document.getElementById('alarmBox');
      if (oilLvl > 0.8) {
        alarm.className = 'status warn';
        alarm.textContent = 'HIGH LEVEL ALARM (LAHH): Risk of liquid carryover into gas outlet!';
      } else if (waterLvl < 0.1) {
        alarm.className = 'status warn';
        alarm.textContent = 'LOW WATER INTERFACE (LALL): Risk of crude oil blowby into water drain!';
      } else {
        alarm.className = 'status ok';
        alarm.textContent = 'Steady Interface — Oil Retention & Water Separation Nominal';
      }

      ctx.clearRect(0, 0, c.width, c.height);
      const vx = 70, vy = 45, vw = 420, vh = 190;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(vx, vy, vw, vh, 42);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(vx, vy, vw, vh, 42);
      ctx.clip();

      const oilTop = vy + vh * (1 - oilLvl);
      const waterTop = vy + vh * (1 - waterLvl);

      ctx.fillStyle = '#b45309';
      ctx.fillRect(vx, oilTop, vw, waterTop - oilTop);

      ctx.fillStyle = '#0284c7';
      ctx.fillRect(vx, waterTop, vw, vy + vh - waterTop);

      // Weir plate
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(vx + 280, vy + 75, 6, vh - 75);

      ctx.restore();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(vx, vy, vw, vh, 42);
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '12px system-ui';
      ctx.fillText('V-101 THREE-PHASE SEPARATOR', vx + 115, vy - 14);
      phase += 0.05;
      requestAnimationFrame(step);
    }
    step();
  </script>
</body>
</html>`;
