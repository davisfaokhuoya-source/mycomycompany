(function() {
  window.__vicWorkerDirectory = window.__vicWorkerDirectory || {};

  document.body.insertAdjacentHTML('beforeend', `
    <div id="vicWorkerProfileModal" style="display:none;position:fixed;inset:0;background:rgba(2,6,23,.78);z-index:99999;align-items:center;justify-content:center;padding:16px;">
      <div style="background:#0f172a;border:1px solid #334155;border-radius:14px;max-width:480px;width:100%;padding:22px;color:#f8fafc;">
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
    document.getElementById('vicWpTitle').textContent = (w.role || w.origName || 'Specialist') + (w._id ? ' • ID: ' + w._id : '');
    document.getElementById('vicWpPersonality').textContent = w.personality || 'Analytical, detail-oriented, and proactive autonomous specialist.';
    document.getElementById('vicWpQuals').textContent = Array.isArray(w.qualifications) ? w.qualifications.join(' • ') : (w.qualifications || 'Certified Enterprise Workflow Specialist & SOP Execution');
    document.getElementById('vicWpStatus').textContent = 'Quality Score: ' + (w.qualityScore || 88) + '% • Status: ' + (w.status || 'idle').toUpperCase();
    document.getElementById('vicWorkerProfileModal').style.display = 'flex';
  };

  async function hydrateWorkers() {
    const wf = document.getElementById('view-ai-workforce');
    if (!wf || wf.classList.contains('hidden') || typeof executeSecureBridgeCall !== 'function') return;
    try {
      const res = await executeSecureBridgeCall('agent', 'agent-ai-list-departments', {});
      const depts = (res && res.departments) || [];
      const ordered = [];
      depts.forEach(d => {
        (d.workers || []).forEach((w, idx) => {
          const fallbackTitle = (d.name || d.id) + ' Worker ' + (idx + 1);
          const item = { ...w, department: d.name || d.id, origName: fallbackTitle };
          const key = String(w._id || fallbackTitle).toLowerCase();
          window.__vicWorkerDirectory[key] = item;
          window.__vicWorkerDirectory[fallbackTitle.toLowerCase()] = item;
          ordered.push({ key, fallbackTitle: fallbackTitle.toLowerCase(), item });
        });
      });

      wf.querySelectorAll('#aiDeptBoard div, #aiDeptBoard li').forEach(el => {
        if (el.children.length > 4 || el.dataset.personaBound) return;
        const txt = (el.textContent || '').trim().toLowerCase();
        for (const entry of ordered) {
          if (txt.startsWith(entry.fallbackTitle) && entry.item.personaName) {
            el.dataset.personaBound = '1';
            el.style.cursor = 'pointer';
            el.addEventListener('click', e => { if (e.target.tagName !== 'BUTTON') window.vicOpenWorkerProfile(entry.key); });
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
            let n;
            while ((n = walker.nextNode())) {
              if (n.nodeValue && n.nodeValue.trim().toLowerCase() === entry.fallbackTitle) {
                const sp = document.createElement('span');
                sp.innerHTML = '<strong style="color:#fff;">' + entry.item.personaName + '</strong> <span style="color:#94a3b8;font-size:11px;">(' + entry.item.origName + ')</span> <span style="color:#38bdf8;font-size:11px;margin-left:6px;text-decoration:underline;">View Personality</span>';
                n.parentNode.replaceChild(sp, n);
                break;
              }
            }
          }
        }
      });
    } catch (e) {}
  }

  async function syncRoles() {
    const box = document.getElementById('aiRoleAssignRows');
    if (!box || typeof executeSecureBridgeCall !== 'function') return;
    try {
      const res = await executeSecureBridgeCall('agent', 'agent-ai-sync-roles', {});
      if (!res || !res.ok || !Array.isArray(res.roleDefs)) return;
      box.innerHTML = res.roleDefs.map(r => {
        const opts = (res.providers || []).map(p => '<option value="' + p.id + '" ' + (res.roles[r.key] === p.id ? 'selected' : '') + '>' + (p.label || p.id) + '</option>').join('');
        return '<div style="display:grid;grid-template-columns:1fr 1.1fr;gap:10px;align-items:center;margin-bottom:8px;"><div style="font-size:12px;color:#cbd5e1;">' + r.label + '</div><select data-vic-role="' + r.key + '" style="background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:8px;padding:6px 8px;font-size:12px;"><option value="">-- Select --</option>' + opts + '</select></div>';
      }).join('');
      box.querySelectorAll('select[data-vic-role]').forEach(sel => {
        sel.addEventListener('change', () => executeSecureBridgeCall('agent', 'agent-ai-set-role', { role: sel.dataset.vicRole, providerId: sel.value }));
      });
    } catch (e) {}
  }

  setInterval(hydrateWorkers, 2500);
  setTimeout(hydrateWorkers, 1000);
  setTimeout(syncRoles, 1300);
  document.addEventListener('click', e => {
    const t = (e.target && e.target.textContent || '').trim();
    if (/AI Workforce|Refresh|Ensure defaults/i.test(t)) setTimeout(hydrateWorkers, 600);
    if (/AI providers|Refresh|Save provider/i.test(t)) setTimeout(syncRoles, 600);
  });
})();
