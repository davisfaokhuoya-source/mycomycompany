(function() {
  const GW = ["https://", "app", ".", "thevictorias.com.ng"].join("");

  function getSession() {
    return {
      clientId: window.CLIENT_ID || localStorage.getItem("VIC_CLIENT_ID") || "",
      token: window.SESSION_TOKEN || window.CLIENT_TOKEN || localStorage.getItem("VIC_CLIENT_TOKEN") || ""
    };
  }

  async function callPortal(action, payload) {
    const { clientId, token } = getSession();
    if (!token) return null;
    const r = await fetch(GW + "/", {
      method: "POST",
      headers: { "Content-Type": "text/plain", Authorization: "Bearer " + token },
      body: JSON.stringify({ system: "clientportal", action, clientId, token, payload: Object.assign({ clientId }, payload || {}) })
    });
    return r.json();
  }

  // 1. Real-time sync every 6 seconds for notifications & Needs Reply / AI threads
  async function syncRealtimeState() {
    const { clientId, token } = getSession();
    if (!token) return;
    try {
      const nRes = await callPortal("clientPortalGetNotifications", { limit: 25 });
      if (nRes && nRes.success) {
        const unread = Number(nRes.unreadCount || 0);
        ["clientNotifBadgeMobile", "clientNotifBadgeDesktop", "clientNotifBadge"].forEach(id => {
          const el = document.getElementById(id);
          if (!el) return;
          el.textContent = unread > 99 ? "99+" : String(unread);
          el.classList.toggle("hidden", unread <= 0);
        });
      }
      const nrRes = await callPortal("clientPortalGetNeedsReply", {});
      if (nrRes && nrRes.success && Array.isArray(nrRes.items)) {
        renderHumanOverridePanel(nrRes.items, clientId);
      }
    } catch (_) {}
  }

  // 2. Render Human Reply Override panel wherever AI replies exist
  function renderHumanOverridePanel(threads, clientId) {
    const host = document.getElementById("sec-needs-reply") || document.getElementById("sec-chat") || document.getElementById("clientApp");
    if (!host) return;
    let box = document.getElementById("vicHumanOverrideBox");
    if (!box) {
      host.insertAdjacentHTML("beforeend", `
        <div id="vicHumanOverrideBox" style="margin:16px 0;background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:16px;color:#f8fafc;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div>
              <div style="font-size:10.5px;text-transform:uppercase;color:#38bdf8;font-weight:700;">Real-Time AI + Human Co-Pilot</div>
              <h4 style="margin:2px 0;font-size:15px;font-weight:700;">AI Replies &amp; Human Follow-Up Override</h4>
            </div>
            <span style="font-size:11px;color:#34d399;">● Live Sync Active</span>
          </div>
          <div id="vicHumanThreadsList" style="margin-top:12px;display:grid;gap:10px;"></div>
        </div>
      `);
      box = document.getElementById("vicHumanOverrideBox");
    }
    const list = document.getElementById("vicHumanThreadsList");
    if (!list) return;
    if (!threads.length) {
      list.innerHTML = `<div style="font-size:12px;color:#94a3b8;">No active threads yet. When AI replies to an email, chat, or comment, you will be notified here and can send a human follow-up anytime.</div>`;
      return;
    }
    list.innerHTML = threads.slice(0, 8).map(t => `
      <div style="background:#0b1220;border:1px solid #1e293b;border-radius:10px;padding:12px;">
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:13px;color:#fff;">${String(t.subject || "(No Subject)").replace(/</g, "&lt;")}</strong>
          <span style="font-size:10.5px;padding:2px 8px;border-radius:999px;background:${t.aiAlreadyReplied ? "#064e3b" : "#1e293b"};color:${t.aiAlreadyReplied ? "#34d399" : "#94a3b8"};">
            ${t.aiAlreadyReplied ? "AI Already Replied — Human Override Ready" : "Awaiting Reply"}
          </span>
        </div>
        <div style="font-size:11.5px;color:#94a3b8;margin-top:3px;">From: ${String(t.from || "").replace(/</g, "&lt;")}</div>
        ${t.aiAlreadyReplied ? `<div style="margin-top:8px;padding:8px 10px;background:#1e293b;border-left:3px solid #38bdf8;border-radius:6px;font-size:12px;color:#e2e8f0;"><strong>What AI Replied:</strong> ${String(t.aiReplySummary || "Automated acknowledgment sent.").replace(/</g, "&lt;")}</div>` : ""}
        ${t.humanFollowUpSent ? `<div style="margin-top:6px;padding:8px 10px;background:#052e16;border-left:3px solid #22c55e;border-radius:6px;font-size:12px;color:#bbf7d0;"><strong>Human Follow-Up Sent:</strong> ${String(t.humanReplyText || "").replace(/</g, "&lt;")}</div>` : ""}
        <div style="margin-top:8px;display:flex;gap:8px;">
          <input id="vicHrInput_${t.id}" placeholder="Write a human reply (even after AI has replied)..." style="flex:1;background:#1e293b;border:1px solid #334155;color:#fff;border-radius:7px;padding:7px 10px;font-size:12px;" />
          <button type="button" onclick="window.__vicSendHumanReply('${t.id}', '${t.channel || "email"}')" style="background:#f97316;border:none;color:#fff;font-weight:700;padding:7px 12px;border-radius:7px;font-size:12px;cursor:pointer;">Send Human Reply</button>
        </div>
      </div>
    `).join("");
  }

  window.__vicSendHumanReply = async function(threadId, channel) {
    const inp = document.getElementById("vicHrInput_" + threadId);
    const text = inp ? inp.value.trim() : "";
    if (!text) return;
    inp.disabled = true;
    try {
      const res = await callPortal("clientPortalHumanReply", { threadId, channel, replyText: text });
      if (res && res.success) {
        inp.value = "";
        syncRealtimeState();
      }
    } finally {
      inp.disabled = false;
    }
  };

  setInterval(syncRealtimeState, 6000);
  setTimeout(syncRealtimeState, 1500);
})();
