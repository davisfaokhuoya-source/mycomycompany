(function() {
  async function loadClientMailboxBanner() {
    const host = document.querySelector('main, #dashboardMain, .dashboard-content') || document.body;
    if (!host || document.getElementById('vicClientMailboxCard')) return;

    let token = '', clientId = '';
    for (const s of [localStorage, sessionStorage]) {
      for (let i = 0; i < s.length; i++) {
        const v = s.getItem(s.key(i));
        if (v && v.startsWith('eyJ')) token = v;
        if (v && v.includes('"clientId"')) { try { const p = JSON.parse(v); clientId = p.clientId || clientId; token = p.token || token; } catch (e) {} }
      }
    }
    if (!token) return;

    const apiUrl = ["https://", "app", ".", "thevictorias.com.ng"].join("");
    try {
      const r = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ system: 'client', action: 'client-get-assigned-mailbox', payload: { clientId }, token })
      });
      const res = await r.json();
      if (!res || !res.ok || !res.assignedEmail) return;

      const badgeColor = res.active ? '#10b981' : '#f59e0b';
      const statusText = res.active ? 'ACTIVE (PAYG Funded)' : 'PAUSED — Top up PAYG wallet to send/receive';
      host.insertAdjacentHTML('afterbegin', `
        <div id="vicClientMailboxCard" style="margin:12px 16px;background:#0f172a;border:1px solid ${badgeColor};border-radius:12px;padding:14px 16px;color:#f8fafc;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
          <div>
            <div style="font-size:10.5px;text-transform:uppercase;color:#38bdf8;font-weight:700;">Managed Company Business Mailbox (AI-Assisted • Business &amp; Support Only)</div>
            <div style="font-size:15px;font-weight:700;color:#fff;margin-top:2px;">${res.assignedEmail}</div>
            <div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">PAYG Balance: <strong style="color:#fff;">₦${res.paygBalance}</strong> • Rate: ₦${res.emailUnitCost}/email (inbound &amp; outbound)</div>
          </div>
          <span style="background:${res.active ? '#064e3b' : '#78350f'};color:${res.active ? '#34d399' : '#fbbf24'};font-size:11px;font-weight:700;padding:5px 11px;border-radius:999px;">${statusText}</span>
        </div>
      `);
    } catch (e) {}
  }

  setTimeout(loadClientMailboxBanner, 1200);
})();
