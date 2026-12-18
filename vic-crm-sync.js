(function() {
  const STEPS = [
    { key: "contacts", step: "STEP 1", label: "Contacts & Leads", desc: "All prospects, inbound leads & deal stages in one master list.", ids: ["view-leads-matrix"] },
    { key: "campaigns", step: "STEP 2", label: "Email Campaigns", desc: "Create messages, select leads & launch outreach sequences.", ids: ["view-career-vic-email-create", "view-career-campaigns"] },
    { key: "rules", step: "STEP 3", label: "Auto-Follow-Up Rules", desc: "Configure AI autopilot & automated follow-up tasks.", ids: ["view-career-ai-autopilot", "view-career-supportive-tasks"] }
  ];
  let activeKey = "contacts";

  function renderStep(key) {
    activeKey = key;
    const matrix = document.getElementById("view-leads-matrix");
    if (!matrix) return;

    Array.from(matrix.children).forEach(ch => {
      if (ch.id === "vicCrmPipelineHeader" || ch.dataset.vicStepPanel === "1") return;
      ch.style.display = key === "contacts" ? "" : "none";
    });

    STEPS.forEach(s => {
      if (s.key === "contacts") return;
      s.ids.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        if (el.parentElement !== matrix) {
          el.dataset.vicStepPanel = "1";
          matrix.appendChild(el);
        }
        el.classList.toggle("hidden", key !== s.key);
        el.style.display = key === s.key ? "flex" : "none";
      });
    });

    const cur = STEPS.find(s => s.key === key);
    const descEl = document.getElementById("vicPipelineStepDesc");
    if (descEl && cur) descEl.textContent = cur.desc;

    document.querySelectorAll("button[data-vic-step]").forEach(btn => {
      const on = btn.dataset.vicStep === key;
      btn.style.background = on ? "#f97316" : "#0f172a";
      btn.style.color = on ? "#fff" : "#cbd5e1";
      btn.style.borderColor = on ? "#fb923c" : "#334155";
    });
  }

  setInterval(() => {
    const matrix = document.getElementById("view-leads-matrix");
    if (!matrix || matrix.offsetParent === null) return;
    if (!document.getElementById("vicCrmPipelineHeader")) {
      matrix.insertAdjacentHTML("afterbegin", `
        <div id="vicCrmPipelineHeader" style="background:#0b1220;border:1px solid #1e293b;border-radius:12px;padding:12px 14px;margin-bottom:12px;shrink:0;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
            <div>
              <div style="font-size:11px;font-weight:700;color:#38bdf8;text-transform:uppercase;">Unified Sales &amp; Outreach Pipeline</div>
              <div id="vicPipelineStepDesc" style="font-size:12px;color:#94a3b8;margin-top:2px;"></div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${STEPS.map(s => `<button type="button" data-vic-step="${s.key}" style="padding:7px 13px;border-radius:8px;font-size:12px;font-weight:700;border:1px solid #334155;background:#0f172a;color:#cbd5e1;cursor:pointer;"><span style="opacity:.75;font-size:10px;margin-right:5px;">${s.step}</span>${s.label}</button>`).join("")}
            </div>
          </div>
        </div>
      `);
      document.querySelectorAll("button[data-vic-step]").forEach(btn => {
        btn.onclick = () => renderStep(btn.dataset.vicStep);
      });
      renderStep("contacts");
    }
  }, 500);
})();
