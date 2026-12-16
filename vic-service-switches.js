(function() {
  const ITEMS = [
    { key: "pkg_ops_starter", group: "Packages & Retainers", label: "Operations Starter Package" },
    { key: "pkg_ops_growth", group: "Packages & Retainers", label: "Operations Growth Package" },
    { key: "pkg_ops_enterprise", group: "Packages & Retainers", label: "Operations Enterprise Package" },
    { key: "pkg_digital_starter", group: "Packages & Retainers", label: "Digital & Social Starter" },
    { key: "pkg_digital_growth", group: "Packages & Retainers", label: "Digital & Social Growth" },
    { key: "pkg_digital_enterprise", group: "Packages & Retainers", label: "Digital & Social Enterprise" },
    { key: "pkg_payg_wallet", group: "Packages & Retainers", label: "Pay-As-You-Go (PAYG) Wallet" },
    { key: "pkg_managed_ai_worker", group: "Packages & Retainers", label: "Dedicated Managed AI Worker" },
    { key: "fn_client_documents_ai", group: "Client Portal Functions (Show / Hide)", label: "AI Document & Proposal Generator" },
    { key: "fn_client_social_publishing", group: "Client Portal Functions (Show / Hide)", label: "Social Media Auto-Publishing" },
    { key: "fn_client_social_image_gen", group: "Client Portal Functions (Show / Hide)", label: "AI Social Image Generation" },
    { key: "fn_client_comment_auto_reply", group: "Client Portal Functions (Show / Hide)", label: "Comment Auto-Reply & Moderation" },
    { key: "fn_client_whatsapp_automation", group: "Client Portal Functions (Show / Hide)", label: "WhatsApp Business Automation" },
    { key: "fn_client_email_campaigns", group: "Client Portal Functions (Show / Hide)", label: "Email Campaigns & Outreach" },
    { key: "fn_client_crm_leads", group: "Client Portal Functions (Show / Hide)", label: "Client CRM & Lead Pipeline" },
    { key: "fn_client_compliance_cac_ndpa", group: "Client Portal Functions (Show / Hide)", label: "CAC, FIRS & NDPA Compliance Tools" },
    { key: "fn_client_proposals_tenders", group: "Client Portal Functions (Show / Hide)", label: "Tenders, Bids & Compliance Packs" },
    { key: "fn_client_academy_training", group: "Client Portal Functions (Show / Hide)", label: "Learning Academy & Training" },
    { key: "fn_client_live_chat_support", group: "Client Portal Functions (Show / Hide)", label: "Live Support & AI Assistant Chat" },
    { key: "fn_client_billing_renewals", group: "Client Portal Functions (Show / Hide)", label: "Billing, Invoices & Self-Renewals" }
  ];

  async function hydrateServiceModal() {
    const panel = document.getElementById('platformAvailabilityPanel');
    const list = document.getElementById('platformAvailList');
    if (!panel || panel.classList.contains('hidden') || !list || panel.dataset.vicSwitchesBuilt === '1') return;
    panel.dataset.vicSwitchesBuilt = '1';

    let state = {};
    try {
      const res = await window.__vicCallOps('agent-get-platform-service-availability', {});
      state = (res && res.availability) || {};
    } catch (e) {}

    let lastGroup = '';
    list.innerHTML = ITEMS.map(item => {
      const checked = state[item.key] !== false ? 'checked' : '';
      const hdr = item.group !== lastGroup ? `<div style="font-size:11px;text-transform:uppercase;color:#38bdf8;font-weight:700;margin-top:8px;">${lastGroup = item.group}</div>` : '';
      return hdr + `<label style="display:flex;justify-content:space-between;align-items:center;background:#1e293b;border:1px solid #334155;padding:7px 10px;border-radius:8px;font-size:12.5px;color:#f8fafc;cursor:pointer;"><span>${item.label}</span><input type="checkbox" data-svc-key="${item.key}" ${checked} style="width:16px;height:16px;accent-color:#10b981;cursor:pointer;"></label>`;
    }).join('');

    const saveBtn = panel.querySelector('button.bg-emerald-700');
    if (saveBtn) {
      saveBtn.onclick = async () => {
        const next = {};
        list.querySelectorAll('input[data-svc-key]').forEach(cb => { next[cb.dataset.svcKey] = cb.checked; });
        const r = await window.__vicCallOps('agent-set-platform-service-availability', { availability: next });
        const st = document.getElementById('platformAvailStatus');
        if (st) st.textContent = (r && r.message) || 'Saved!';
      };
    }
  }

  setInterval(hydrateServiceModal, 600);
})();
