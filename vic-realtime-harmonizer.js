(function() {
  async function pulseSystem() {
    const loginEl = document.getElementById("adminLoginOverlay") || document.getElementById("loginModal");
    if (loginEl && loginEl.offsetParent !== null && !loginEl.classList.contains("hidden")) return;
    if (typeof window.__vicCallOps !== 'function') return;
    try {
      const res = await window.__vicCallOps('agent-ai-realtime-pulse');
      if (!res || !res.ok) return;
      const badge = document.getElementById('vicLiveSyncBadge');
      if (badge) {
        const arch = res.architecture && res.architecture.memorySummary;
        const summary = arch ? ` (${arch.workingNodes}/${arch.workingNodes + arch.degradedNodes + arch.blockedNodes} OK)` : '';
        badge.textContent = '● Live Harmonized' + summary + ' • ' + new Date().toLocaleTimeString();
      }
      // Auto-refresh whichever view is currently open on screen
      const activeRefreshBtn = Array.from(document.querySelectorAll('button')).find(b => b.offsetParent !== null && /^Refresh$/i.test((b.textContent || '').trim()));
      if (activeRefreshBtn && !document.activeElement?.matches('input,textarea,select')) {
        activeRefreshBtn.click();
      }
      const scanBtn = document.getElementById('vicScanArchBtn');
      if (scanBtn && scanBtn.offsetParent !== null) scanBtn.click();
    } catch (e) {}
  }

  setInterval(() => {
    if (!document.getElementById('vicLiveSyncBadge')) {
      const pill = document.createElement('span');
      pill.id = 'vicLiveSyncBadge';
      pill.style.cssText = 'position:fixed;bottom:12px;right:14px;z-index:9998;background:#0f172a;border:1px solid #10b981;color:#34d399;font-size:11px;font-weight:600;padding:4px 10px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.45);';
      pill.textContent = '● Live Harmonized (16 Modules)';
      document.body.appendChild(pill);
    }
  }, 2000);

  setInterval(pulseSystem, 25000);
  setTimeout(pulseSystem, 2500);
})();
