(function() {
  const PANELS = [
    { key: "ledger", label: "Unified Leads Ledger", ids: ["view-leads-matrix"] },
    { key: "outreach", label: "Outreach & Email Sequences", ids: ["view-career-vic-email-create"] },
    { key: "campaigns", label: "Sales Campaigns & Lead Tasks", ids: ["view-career-campaigns", "view-career-supportive-tasks"] },
    { key: "autopilot", label: "AI Lead Autopilot", ids: ["view-career-ai-autopilot"] }
  ];
  let activeKey = "ledger";

  function activateSyncTab(key) {
    activeKey = key;
    const matrix = document.getElementById("view-leads-matrix");
    if (!matrix) return;

    // Toggle child panels of view-leads-matrix when viewing outreach/campaigns/autopilot
    Array.from(matrix.children).forEach(ch => {
      if (ch.id === "vicCrmSyncTabsBar" || ch.dataset.vicSyncedPanel === "1") return;
      ch.style.display = key === "ledger" ? "" : "none";
    });

    PANELS.forEach(p => {
      if (p.key === "ledger") return;
      p.ids.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        if (el.parentElement !== matrix) {
          el.dataset.vicSyncedPanel = "1";
          matrix.appendChild(el);
        }
        if (key === p.key) {
          el.classList.remove("hidden");
          el.style.display = "flex";
        } else {
          el.classList.add("hidden");
          el.style.display = "none";
        }
      });
    });

    const bar = document.getElementById("vicCrmSyncTabsBar");
    if (bar) {
      bar.querySelectorAll("button[data-sync-tab]").forEach(btn => {
        const on = btn.dataset.syncTab === key;
        btn.style.background = on ? "#f97316" : "#1e293b";
        btn.style.color = on ? "#fff" : "#cbd5e1";
        btn.style.borderColor = on ? "#fb923c" : "#334155";
      });
    }
  }

  setInterval(() => {
    const matrix = document.getElementById("view-leads-matrix");
    if (!matrix || matrix.offsetParent === null) return;
    if (!document.getElementById("vicCrmSyncTabsBar")) {
      matrix.insertAdjacentHTML("afterbegin", `
        <div id="vicCrmSyncTabsBar" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:10px 12px;margin-bottom:10px;shrink:0;">
          <div style="font-size:11px;text-transform:uppercase;font-weight:700;color:#38bdf8;">Synchronized CRM, Leads &amp; Outreach</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${PANELS.map(p => `<button type="button" data-sync-tab="${p.key}" style="padding:5px 11px;border-radius:7px;font-size:12px;font-weight:600;border:1px solid #334155;background:#1e293b;color:#cbd5e1;cursor:pointer;">${p.label}</button>`).join("")}
          </div>
        </div>
      `);
      document.getElementById("vicCrmSyncTabsBar").querySelectorAll("button[data-sync-tab]").forEach(btn => {
        btn.onclick = () => activateSyncTab(btn.dataset.syncTab);
      });
      activateSyncTab(activeKey);
    }
  }, 600);
})();
