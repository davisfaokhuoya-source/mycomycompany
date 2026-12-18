(function() {
  const GW = ["https://", "app", ".", "thevictorias.com.ng"].join("");
  const ses = () => ({ clientId: window.CLIENT_ID || localStorage.getItem("VIC_CLIENT_ID") || "", token: window.SESSION_TOKEN || window.CLIENT_TOKEN || localStorage.getItem("VIC_CLIENT_TOKEN") || "" });
  async function callPortal(action, payload) {
    const { clientId, token } = ses();
    if (!token) return null;
    const r = await fetch(GW + "/", { method: "POST", headers: { "Content-Type": "text/plain", Authorization: "Bearer " + token }, body: JSON.stringify({ system: "clientportal", action, clientId, token, payload: Object.assign({ clientId }, payload || {}) }) });
    return r.json();
  }
  async function syncRealtimeState() {
    const { token } = ses();
    if (!token) return;
    try {
      const nRes = await callPortal("clientPortalGetNotifications", { limit: 25 });
      if (nRes && nRes.success) {
        const u = Number(nRes.unreadCount || 0);
        ["clientNotifBadgeMobile", "clientNotifBadgeDesktop", "clientNotifBadge"].forEach(id => { const el = document.getElementById(id); if (el) { el.textContent = u > 99 ? "99+" : String(u); el.classList.toggle("hidden", u <= 0); } });
      }
      const nrRes = await callPortal("clientPortalGetNeedsReplyInbox", {});
      if (nrRes && nrRes.success && Array.isArray(nrRes.items)) renderHumanPanel(nrRes.items);
    } catch (_) {}
  }
  function renderHumanPanel(threads) {
    const host = ["view-inbox", "view-chat", "view-comments"].map(id => document.getElementById(id)).find(h => h && !h.classList.contains("hidden")) || document.getElementById("view-inbox");
    if (!host) return;
    let box = document.getElementById("vicHumanOverrideBox");
    if (!box) host.insertAdjacentHTML("beforeend", `<div id="vicHumanOverrideBox" style="margin:14px 0;background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:14px;color:#f8fafc;"><div style="display:flex;justify-content:space-between;"><strong>AI Replies &amp; Human Follow-Up Override</strong><span style="font-size:11px;color:#34d399;">● Live Sync (5s)</span></div><div id="vicHumanThreadsList" style="margin-top:10px;display:grid;gap:8px;"></div></div>`);
    else if (box.parentElement !== host) host.appendChild(box);
    const list = document.getElementById("vicHumanThreadsList");
    if (!list) return;
    list.innerHTML = !threads.length ? `<div style="font-size:12px;color:#94a3b8;">No active threads yet. You will be notified here when AI replies and can send a human follow-up anytime.</div>` : threads.slice(0, 8).map(t => `<div style="background:#0b1220;border:1px solid #1e293b;border-radius:8px;padding:10px;"><div style="font-size:13px;font-weight:700;">${String(t.subject || "(No Subject)").replace(/</g, "&lt;")} <span style="font-size:11px;color:#34d399;">${t.aiAlreadyReplied ? "(AI Already Replied)" : ""}</span></div>${t.aiAlreadyReplied ? `<div style="margin:6px 0;padding:6px 8px;background:#1e293b;border-left:3px solid #38bdf8;font-size:12px;"><strong>AI Replied:</strong> ${String(t.aiReplySummary || "").replace(/</g, "&lt;")}</div>` : ""}${t.humanFollowUpSent ? `<div style="margin:6px 0;padding:6px 8px;background:#052e16;border-left:3px solid #22c55e;font-size:12px;"><strong>Human Follow-Up:</strong> ${String(t.humanReplyText || "").replace(/</g, "&lt;")}</div>` : ""}<div style="display:flex;gap:6px;margin-top:6px;"><input id="vicHr_${t.id}" placeholder="Human follow-up reply..." style="flex:1;background:#1e293b;border:1px solid #334155;color:#fff;border-radius:6px;padding:6px 8px;font-size:12px;"/><button type="button" onclick="window.__vicSendHr('${t.id}','${t.channel || "email"}')" style="background:#f97316;border:none;color:#fff;font-weight:700;padding:6px 10px;border-radius:6px;font-size:12px;cursor:pointer;">Reply</button></div></div>`).join("");
  }
  window.__vicSendHr = async function(id, ch) {
    const inp = document.getElementById("vicHr_" + id);
    if (!inp || !inp.value.trim()) return;
    const res = await callPortal("clientPortalHumanReply", { threadId: id, channel: ch, replyText: inp.value.trim() });
    if (res && res.success) { inp.value = ""; syncRealtimeState(); }
  };
  setInterval(syncRealtimeState, 5000);
  setTimeout(syncRealtimeState, 1200);
})();
