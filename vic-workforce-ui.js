(function() {

  const _origFetchImg = window.fetch;
  window.fetch = async function(...args) {
    try {
      const url = String(args[0] || "");
      if (url.includes("thevictorias.com.ng") && args[1] && typeof args[1].body === "string" && args[1].body.includes("image")) {
        const bodyObj = JSON.parse(args[1].body);
        const sel = document.querySelector("select[data-vic-role=\"image\"]");
        if (sel && sel.value && bodyObj.action && /test-image|generate-image/i.test(bodyObj.action)) {
          bodyObj.payload = Object.assign({}, bodyObj.payload, { providerId: sel.value });
          args[1].body = JSON.stringify(bodyObj);
        }
      }
    } catch (e) {}
    return _origFetchImg.apply(this, args);
  };

  window.__vicWorkerDirectory = window.__vicWorkerDirectory || {};
  window.__vicLastDepts = [];

  document.body.insertAdjacentHTML('beforeend', `
    <div id="vicWorkerProfileModal" style="display:none;position:fixed;inset:0;background:rgba(2,6,23,.82);z-index:99999;align-items:center;justify-content:center;padding:16px;">
      <div style="background:#0f172a;border:1px solid #334155;border-radius:14px;max-width:480px;width:100%;padding:22px;color:#f8fafc;box-shadow:0 25px 60px rgba(0,0,0,.7);">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;">
          <div>
            <div id="vicWpDept" style="font-size:11px;text-transform:uppercase;color:#38bdf8;font-weight:700;"></div>
            <h3 id="vicWpName" style="margin:4px 0 2px;font-size:20px;font-weight:700;color:#fff;"></h3>
            <div id="vicWpTitle" style="font-size:13px;color:#94a3b8;"></div>
          </div>
          <button onclick="document.getElementById('vicWorkerProfileModal').style.display='none'" style="background:#1e293b;border:1px solid #334155;color:#cbd5e1;border-radius:8px;padding:4px 10px;cursor:pointer;">✕</button>
        </div>
        <div style="margin-top:14px;padding:12px;background:#1e293b;border-radius:10px;">
          <div style="font-size:11px;text-transform:uppercase;color:#94a3b8;font-weight:600;margin-bottom:4px;">Personality & Work Style</div>
          <div id="vicWpPersonality" style="font-size:13.5px;line-height:1.5;color:#e2e8f0;"></div>
        </div>
        <div style="margin-top:10px;padding:12px;background:#1e293b;border-radius:10px;">
          <div style="font-size:11px;text-transform:uppercase;color:#94a3b8;font-weight:600;margin-bottom:4px;">Qualifications & Core Skills</div>
          <div id="vicWpQuals" style="font-size:13px;line-height:1.5;color:#cbd5e1;"></div>
        </div>
        <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#94a3b8;">
          <span id="vicWpStatus"></span>
          <button onclick="document.getElementById('vicWorkerProfileModal').style.display='none'" style="background:#f97316;border:none;color:#fff;font-weight:600;padding:7px 16px;border-radius:8px;cursor:pointer;">Close</button>
        </div>
      </div>
    </div>
  `);

  window.vicOpenWorkerProfile = function(key) {
    const w = window.__vicWorkerDirectory[key];
    if (!w) return;
    document.getElementById('vicWpDept').textContent = (w.department || 'AI Workforce') + ' Department';
    document.getElementById('vicWpName').textContent = w.personaName || w.name || 'AI Specialist';
    document.getElementById('vicWpTitle').textContent = (w.origName || w.role || 'Specialist') + (w._id ? ' • ID: ' + w._id : '');
    document.getElementById('vicWpPersonality').textContent = w.personality || 'Analytical, detail-oriented, and proactive autonomous specialist.';
    document.getElementById('vicWpQuals').textContent = Array.isArray(w.qualifications) ? w.qualifications.join(' • ') : (w.qualifications || 'Certified Enterprise Workflow Specialist & SOP Execution');
    document.getElementById('vicWpStatus').textContent = 'Quality Score: ' + (w.qualityScore || 88) + '% • Status: ' + (w.status || 'idle').toUpperCase();
    document.getElementById('vicWorkerProfileModal').style.display = 'flex';
  };

  function indexDepartments(depts) {
    if (!Array.isArray(depts)) return;
    window.__vicLastDepts = depts;
    depts.forEach(d => {
      (d.workers || []).forEach((w, idx) => {
        const fallbackTitle = (d.name || d.id) + ' Worker ' + (idx + 1);
        const origName = w.name && /Worker\s*\d+/i.test(w.name) ? w.name : fallbackTitle;
        const item = { ...w, department: d.name || d.id, origName };
        window.__vicWorkerDirectory[origName.toLowerCase()] = item;
        if (w._id) window.__vicWorkerDirectory[String(w._id).toLowerCase()] = item;
      });
    });
    applyWorkerNamesToDom();
  }

  function applyWorkerNamesToDom() {
    const board = document.getElementById('aiDeptBoard');
    if (!board) return;
    const walker = document.createTreeWalker(board, NodeFilter.SHOW_TEXT, null);
    const textNodes = [];
    let n;
    while ((n = walker.nextNode())) textNodes.push(n);

    textNodes.forEach(node => {
      const raw = (node.nodeValue || '').trim();
      if (!raw) return;
      const key = raw.toLowerCase();
      const w = window.__vicWorkerDirectory[key];
      if (!w || !w.personaName) return;
      const parent = node.parentElement;
      if (!parent || parent.dataset.personaBound) return;
      parent.dataset.personaBound = '1';

      const row = parent.closest('div[class]') || parent.parentElement || parent;
      row.style.cursor = 'pointer';
      row.title = 'Click to view ' + w.personaName + "'s personality & qualifications";
      row.addEventListener('click', e => {
        if (e.target && (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
        window.vicOpenWorkerProfile(key);
      });

      const sp = document.createElement('span');
      sp.innerHTML = '<strong style="color:#f8fafc;">' + w.personaName + '</strong> <span style="color:#94a3b8;font-size:11px;">(' + w.origName + ')</span> <span style="color:#38bdf8;font-size:11px;margin-left:5px;margin-right:8px;text-decoration:underline;">Personality</span>';
      node.parentNode.replaceChild(sp, node);
    });
  }

  // Intercept live bridge responses automatically so we always get the exact enriched data
  const origFetch = window.fetch;
  window.fetch = async function(...args) {
    const res = await origFetch.apply(this, args);
    try {
      const url = String(args[0] || '');
      const bodyStr = args[1] && typeof args[1].body === 'string' ? args[1].body : '';
      if (url.includes('thevictorias.com.ng') && bodyStr.includes('agent-ai-list-departments')) {
        const clone = res.clone();
        clone.json().then(data => {
          const depts = (data && data.departments) || (data && data.result && data.result.departments);
          if (depts) setTimeout(() => indexDepartments(depts), 80);
        }).catch(() => {});
      }
    } catch (e) {}
    return res;
  };

  setInterval(applyWorkerNamesToDom, 1200);
})();
