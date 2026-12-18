(function() {
  let latestNodes = [];
  let archTabActive = false;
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

  window.__vicLoadOpsChart = async function() {
    const grid = document.getElementById('vicArchFlowGrid');
    const mem = document.getElementById('vicOpsMemoryBox');
    if (!grid) return;
    try {
      const data = await window.__vicCallOps('agent-ai-architecture-audit');
      if (!data || !Array.isArray(data.nodes)) { grid.innerHTML = "<div style=\"color:#f87171;font-size:12.5px;\">Gateway response: " + JSON.stringify(data) + "</div>"; return; }
      latestNodes = data.nodes;
      const colors = { working: '#10b981', degraded: '#f59e0b', blocked: '#ef4444' };
      grid.innerHTML = data.nodes.map(n => `<div onclick="vicOpenArchNode('${n.id}')" style="background:#0f172a;border:1px solid ${colors[n.status] || '#10b981'};border-radius:10px;padding:11px;cursor:pointer;"><div style="font-size:10px;color:#94a3b8;font-weight:700;">${n.stage} • <span style="color:${colors[n.status]}">${n.status.toUpperCase()}</span></div><div style="font-size:13px;font-weight:700;color:#fff;margin:3px 0;">${n.title}</div><div style="font-size:11.5px;color:#cbd5e1;">${n.summary}</div><div style="font-size:10.5px;color:#38bdf8;margin-top:5px;">Click for details ➔</div></div>`).join('');
      if (data.memorySummary && mem) {
        const m = data.memorySummary;
        const pts = (m.topFailurePatterns || []).map(p => `[${p.count}x] ${p.pattern}`).join(' | ') || 'None';
        mem.innerHTML = `<strong>${m.workingNodes} Working • ${m.degradedNodes} Degraded • ${m.blockedNodes} Blocked</strong><br>${m.learningNote}<br><span style="color:#fbbf24;">Patterns: ${pts}</span>`;
      }
    } catch (e) {}
  };

  function toggleArchSubView(show) {
    archTabActive = show;
    const view = document.getElementById('view-monitor-overview');
    const box = document.getElementById('vicOpsHealthArchitectBox');
    const tabBtn = document.getElementById('vicArchSubTabBtn');
    if (view) {
      Array.from(view.children).forEach(ch => {
        if (ch.id === 'vicOpsHealthArchitectBox') return;
        if (ch.querySelector && ch.querySelector('#vicArchSubTabBtn')) return;
        ch.style.display = show ? 'none' : '';
      });
    }
    if (box) {
      box.style.display = show ? 'block' : 'none';
      box.style.overflowY = 'auto';
      box.style.maxHeight = 'calc(100vh - 115px)';
      box.style.paddingBottom = '48px';
    }
    if (tabBtn) {
      tabBtn.style.background = show ? 'rgba(16, 185, 129, 0.14)' : 'transparent';
      tabBtn.style.color = show ? '#34d399' : '#94a3b8';
      tabBtn.style.borderLeft = show ? '2px solid #10b981' : '2px solid transparent';
    }
    if (show) window.__vicLoadOpsChart();
  }

  setInterval(() => {
    const view = document.getElementById('view-monitor-overview');
    if (!view) return;
    const monitorVisible = view.offsetParent !== null && !view.classList.contains('hidden');

    // 1. Add sub-module tab under MONITOR SUB-MODULES (right below AI Cost Report)
    const costBtn = Array.from(document.querySelectorAll('button, a, div')).find(el => el.children.length === 0 && el.textContent.trim() === 'AI Cost Report');
    if (costBtn && costBtn.parentElement && !document.getElementById('vicArchSubTabBtn')) {
      const subBtn = document.createElement('button');
      subBtn.id = 'vicArchSubTabBtn';
      subBtn.type = 'button';
      subBtn.textContent = 'AI Health & Architecture';
      subBtn.style.cssText = 'display:block;width:100%;text-align:left;padding:8px 12px;margin-top:4px;border-radius:6px;font-size:12.5px;font-weight:600;color:#94a3b8;background:transparent;border:none;border-left:2px solid transparent;cursor:pointer;';
      costBtn.parentElement.appendChild(subBtn);

      subBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleArchSubView(true);
      });

      // When user clicks any native sub-module tab, return to native monitor view
      costBtn.parentElement.querySelectorAll('button, a').forEach(b => {
        if (b.id !== 'vicArchSubTabBtn') {
          b.addEventListener('click', () => toggleArchSubView(false));
        }
      });
    }

    // 2. Mount the dedicated sub-module view right next to view-monitor-overview
    let box = document.getElementById('vicOpsHealthArchitectBox');
    if (!box) {
      view.insertAdjacentHTML('beforeend', `<div id="vicOpsHealthArchitectBox" style="display:none;flex:1;padding:18px 20px;color:#f8fafc;"><div style="background:#0b1220;border:1px solid #1e293b;border-radius:12px;padding:18px;"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><div><div style="font-size:11px;color:#38bdf8;font-weight:700;">AI HEALTH & SANDBOX QA DEPT (DAVID OSEI & SADE ADEWALE)</div><h3 style="margin:2px 0;font-size:17px;">Interactive System Architecture & Pipeline Flowchart (All 16 Modules)</h3></div><div style="display:flex;gap:8px;"><button id="vicForensicBtn" style="background:#0f766e;border:none;color:#fff;padding:6px 12px;border-radius:7px;font-size:12px;cursor:pointer;">Run Forensic Check</button><button id="vicScanArchBtn" style="background:#0284c7;border:none;color:#fff;padding:6px 12px;border-radius:7px;font-size:12px;cursor:pointer;">Scan All Functions</button><button id="vicPurge30Btn" style="background:#1e293b;border:1px solid #334155;color:#fbbf24;padding:6px 12px;border-radius:7px;font-size:12px;cursor:pointer;">Summarize & Purge >30d</button></div></div><div id="vicArchFlowGrid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-top:14px;">Scanning pipeline...</div><div id="vicOpsMemoryBox" style="margin-top:14px;padding:12px;background:#0f172a;border:1px solid #1e293b;border-radius:8px;font-size:12px;color:#cbd5e1;"></div></div></div>`);
      box = document.getElementById('vicOpsHealthArchitectBox');
      document.getElementById('vicScanArchBtn').onclick = window.__vicLoadOpsChart;
      document.getElementById('vicForensicBtn').onclick = async () => {
        const mem = document.getElementById('vicOpsMemoryBox');
        if (mem) mem.innerHTML = '<span style="color:#38bdf8;">Running full forensic check...</span>';
        try {
          const r = await window.__vicCallOps('agent-ai-forensic-check', {});
          if (r && Array.isArray(r.checks) && mem) {
            mem.innerHTML = '<strong>Forensic Check: ' + r.passed + '/' + r.total + ' passed</strong><br>' +
              r.checks.map(c => (c.ok ? '✅ ' : '⚠️ ') + '<strong>' + c.name + '</strong>: ' + c.detail).join('<br>');
          } else if (mem) {
            mem.innerHTML = '<span style="color:#f87171;">Forensic response: ' + JSON.stringify(r) + '</span>';
          }
        } catch (e) {
          if (mem) mem.innerHTML = '<span style="color:#f87171;">' + e.message + '</span>';
        }
      };
      document.getElementById('vicPurge30Btn').onclick = async () => { const r = await window.__vicCallOps('agent-ai-purge-30d'); alert('Purged audits: ' + (r.deletedAudits || 0) + ', jobs: ' + (r.deletedJobs || 0) + '. Memory saved!'); window.__vicLoadOpsChart(); };
    }

    if (!monitorVisible && archTabActive) {
      toggleArchSubView(false);
    }
  }, 600);
})();
