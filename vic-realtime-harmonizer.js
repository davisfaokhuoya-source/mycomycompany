(function() {
  async function pulseSystem() {
    if (typeof window.__vicCallOps !== 'function') return;
    try {
      const res = await window.__vicCallOps('ops-realtime-pulse');
      if (!res || !res.ok) return;
      const badge = document.getElementById('vicLiveSyncBadge');
      if (badge) {
        badge.textContent = '● Live Harmonized • ' + new Date().toLocaleTimeString();
      }
      // Refresh active visible panels smoothly
      const scanBtn = document.getElementById('vicScanArchBtn');
      if (scanBtn && document.getElementById('vicOpsHealthArchitectBox')) {
        scanBtn.click();
      }
    } catch (e) {}
  }

  setInterval(() => {
    const header = document.querySelector('header, nav, .topbar') || document.body;
    if (header && !document.getElementById('vicLiveSyncBadge')) {
      const pill = document.createElement('span');
      pill.id = 'vicLiveSyncBadge';
      pill.style.cssText = 'position:fixed;bottom:12px;right:14px;z-index:9998;background:#0f172a;border:1px solid #10b981;color:#34d399;font-size:11px;font-weight:600;padding:4px 10px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.45);';
      pill.textContent = '● Live Harmonized';
      document.body.appendChild(pill);
    }
  }, 2000);

  setInterval(pulseSystem, 20000);
  setTimeout(pulseSystem, 2500);
})();
