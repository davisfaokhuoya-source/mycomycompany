(function() {
  let latestNodes = [];
  const API_URL = ["https://", "app", ".", "thevictorias.com.ng"].join("");

  window.vicOpenArchNode = function(id) {
    if (!document.getElementById('vicArchNodeModal')) {
      document.body.insertAdjacentHTML('beforeend', `<div id="vicArchNodeModal" style="display:none;position:fixed;inset:0;background:rgba(2,6,23,.84);z-index:99999;align-items:center;justify-content:center;padding:16px;"><div style="background:#0f172a;border:1px solid #334155;border-radius:14px;max-width:520px;width:100%;padding:22px;color:#f8fafc;"><div style="display:flex;justify-content:space-between;"><h3 id="vicAnTitle" style="margin:0;font-size:18px;"></h3><button onclick="document.getElementById('vicArchNodeModal').style.display='none'" style="background:#1e293b;border:1px solid #334155;color:#fff;border-radius:6px;padding:3px 9px;cursor:pointer;">✕</button></div><div id="vicAnFn" style="font-size:12px;color:#38bdf8;margin-top:4px;font-family:monospace;"></div><div id="vicAnSummary" style="margin-top:12px;padding:10px;background:#1e293b;border-radius:8px;font-size:13px;"></div><ul id="vicAnDetails" style="margin-top:10px;padding-left:18px;font-size:12.5px;color:#cbd5e1;"></ul></div></div>`);
    }
    const n = latestNodes.find(x => x.id === id);
    if (!n) return;
    document.getElementById('vicAnTitle').textContent = n.stage + ' — ' + n.title;
    document.getElementById('vicAnFn').textContent = 'Module: ' + n.fn + ' (' + n.status.toUpperCase() + ')';
    document.getElementById('vicAnSummary').textContent = n.summary;
    document.getElementById('vicAnDetails').innerHTML = (n.details || []).map(d => '<li>' + d + '</li>').join('');
    document.getElementById('vicArchNodeModal').style.display = 'flex';
  };

  window.__vicCallOps = async function(action, payload) {
    let token = '';
    for (const s of [localStorage, sessionStorage]) {
      for (let i = 0; i < s.length; i++) {
        const v = s.getItem(s.key(i));
        if (v && v.startsWith('eyJ')) token = v;
        else if (v && v.includes('"token"')) { try { const p = JSON.parse(v); if (p.token) token = p.token; } catch (e) {} }
      }
    }
    const r = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify({ system: 'agent', action, payload: payload || {}, token })
    });
    return r.json();
  };

  window.__vicSetArchNodes = function(n) { latestNodes = n; };
})();
(function() {
  window.__vicLoadOpsChart = async function() {
    const grid = document.getElementById('vicArchFlowGrid');
    const mem = document.getElementById('vicOpsMemoryBox');
    if (!grid) return;
    try {
      const data = await window.__vicCallOps('ops-architecture-audit');
      if (!data || !Array.isArray(data.nodes)) return;
      window.__vicSetArchNodes(data.nodes);
      const colors = { working: '#10b981', degraded: '#f59e0b', blocked: '#ef4444' };
      grid.innerHTML = data.nodes.map(n => `<div onclick="vicOpenArchNode('${n.id}')" style="background:#0f172a;border:1px solid ${colors[n.status] || '#10b981'};border-radius:10px;padding:11px;cursor:pointer;"><div style="font-size:10px;color:#94a3b8;font-weight:700;">${n.stage} • <span style="color:${colors[n.status]}">${n.status.toUpperCase()}</span></div><div style="font-size:13px;font-weight:700;color:#fff;margin:3px 0;">${n.title}</div><div style="font-size:11.5px;color:#cbd5e1;">${n.summary}</div><div style="font-size:10.5px;color:#38bdf8;margin-top:5px;">Click for details ➔</div></div>`).join('');
      if (data.memorySummary && mem) {
        const m = data.memorySummary;
        const pts = (m.topFailurePatterns || []).map(p => `[${p.count}x] ${p.pattern}`).join(' | ') || 'None';
        mem.innerHTML = `<strong>${m.workingNodes} Working • ${m.degradedNodes} Degraded • ${m.blockedNodes} Blocked</strong><br>${m.learningNote}<br><span style="color:#fbbf24;">Patterns: ${pts}</span>`;
      }
    } catch (e) {}
  };

  setInterval(() => {
    const view = document.getElementById('view-monitor-overview');
    if (!view) return;
    let box = document.getElementById('vicOpsHealthArchitectBox');
    if (!box) {
      view.insertAdjacentHTML('afterend', `<div id="vicOpsHealthArchitectBox" style="margin:16px 20px;background:#0b1220;border:1px solid #1e293b;border-radius:12px;padding:16px;color:#f8fafc;"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><div><div style="font-size:11px;color:#38bdf8;font-weight:700;">AI HEALTH & SANDBOX QA DEPT (DAVID OSEI & SADE ADEWALE)</div><h3 style="margin:2px 0;font-size:16px;">Interactive System Architecture & Pipeline Flowchart (All 16 Modules)</h3></div><div style="display:flex;gap:8px;"><button id="vicScanArchBtn" style="background:#0284c7;border:none;color:#fff;padding:6px 12px;border-radius:7px;font-size:12px;cursor:pointer;">Scan All Functions</button><button id="vicPurge30Btn" style="background:#1e293b;border:1px solid #334155;color:#fbbf24;padding:6px 12px;border-radius:7px;font-size:12px;cursor:pointer;">Summarize & Purge >30d</button></div></div><div id="vicArchFlowGrid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-top:14px;">Scanning pipeline...</div><div id="vicOpsMemoryBox" style="margin-top:12px;padding:10px;background:#0f172a;border-radius:8px;font-size:12px;color:#cbd5e1;"></div></div>`);
      box = document.getElementById('vicOpsHealthArchitectBox');
      document.getElementById('vicScanArchBtn').onclick = window.__vicLoadOpsChart;
      document.getElementById('vicPurge30Btn').onclick = async () => { const r = await window.__vicCallOps('ops-purge-30d'); alert('Purged audits: ' + (r.deletedAudits || 0) + ', jobs: ' + (r.deletedJobs || 0) + '. Memory saved!'); window.__vicLoadOpsChart(); };
      window.__vicLoadOpsChart();
    }
    const isVisible = view.offsetParent !== null && !view.classList.contains('hidden');
    box.style.display = isVisible ? 'block' : 'none';
  }, 800);
})();
