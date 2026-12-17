(function() {
  const API_URL = ["https://", "app", ".", "thevictorias.com.ng"].join("");

  function getClientSession() {
    let token = "", clientId = "";
    for (const s of [localStorage, sessionStorage]) {
      for (let i = 0; i < s.length; i++) {
        const v = s.getItem(s.key(i));
        if (v && v.startsWith("eyJ")) token = v;
        if (v && v.includes("clientId")) {
          try { const p = JSON.parse(v); clientId = p.clientId || clientId; token = p.token || token; } catch (_) {}
        }
      }
    }
    return { token, clientId };
  }

  function injectClientPackBox() {
    const host = document.getElementById("sec-generate") || document.getElementById("clientApp");
    if (!host || document.getElementById("vicClientChainedPackBox")) return;

    host.insertAdjacentHTML("beforeend", `
      <div id="vicClientChainedPackBox" style="margin-top:20px;background:#0f172a;border:1px solid #1e293b;border-radius:14px;padding:18px;color:#f8fafc;">
        <div style="font-size:11px;text-transform:uppercase;color:#38bdf8;font-weight:700;">Multi-Document Chaining (PAYG Billed Per Document)</div>
        <h3 style="margin:4px 0;font-size:17px;font-weight:700;">Generate Chained Document Pack</h3>
        <p style="font-size:12.5px;color:#94a3b8;margin-bottom:12px;">Generate cohesive, cross-referenced documents in one run so every file shares identical figures, scope, and brand colors.</p>
        <div style="display:grid;gap:10px;max-width:560px;">
          <select id="vicCpPreset" style="background:#1e293b;border:1px solid #334155;color:#fff;padding:9px;border-radius:8px;font-size:13px;">
            <option value="tender_bid_pack">Tender &amp; Bid Pack (Company Profile ➔ Business Proposal ➔ Cover Letter)</option>
            <option value="enterprise_pitch_pack">Enterprise Pitch Pack (Company Profile ➔ Pitch Deck ➔ Executive Letter)</option>
            <option value="regulatory_compliance_pack">Regulatory Pack (Engagement Letter ➔ Compliance Audit ➔ NDPA Recommendation)</option>
            <option value="financial_closing_pack">Financial Closing Pack (Order Confirmation ➔ Invoice ➔ Payment Confirmation)</option>
          </select>
          <input id="vicCpRecipient" placeholder="Recipient / Target Organization (e.g. Federal Ministry / Corporate Board)" style="background:#1e293b;border:1px solid #334155;color:#fff;padding:9px;border-radius:8px;font-size:13px;">
          <select id="vicCpFormat" style="background:#1e293b;border:1px solid #334155;color:#fff;padding:9px;border-radius:8px;font-size:13px;">
            <option value="docx">Word Document (.docx)</option>
            <option value="pdf">PDF Document (.pdf)</option>
          </select>
          <textarea id="vicCpBrief" rows="3" placeholder="Describe project scope, pricing/budget, deliverables, and timeline..." style="background:#1e293b;border:1px solid #334155;color:#fff;padding:9px;border-radius:8px;font-size:13px;"></textarea>
          <button id="vicCpSubmitBtn" type="button" style="background:#f97316;border:none;color:#fff;font-weight:700;padding:10px 16px;border-radius:8px;cursor:pointer;font-size:13px;">Generate QA-Verified Document Pack</button>
          <div id="vicCpStatus" style="font-size:12.5px;color:#34d399;"></div>
        </div>
      </div>
    `);

    document.getElementById("vicCpSubmitBtn").onclick = async () => {
      const btn = document.getElementById("vicCpSubmitBtn");
      const st = document.getElementById("vicCpStatus");
      const { token, clientId } = getClientSession();
      btn.disabled = true;
      st.style.color = "#38bdf8";
      st.textContent = "Generating Shared Fact Sheet & chained documents...";
      try {
        const r = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain", ...(token ? { Authorization: "Bearer " + token } : {}) },
          body: JSON.stringify({
            system: "clientportal",
            action: "agent-generate-document-pack",
            payload: {
              clientId,
              packType: document.getElementById("vicCpPreset").value,
              recipient: document.getElementById("vicCpRecipient").value,
              format: document.getElementById("vicCpFormat").value,
              brief: document.getElementById("vicCpBrief").value
            },
            token
          })
        });
        const res = await r.json();
        st.style.color = res && res.ok ? "#34d399" : "#f87171";
        st.textContent = res && res.ok
          ? `Generated & QA-passed ${res.count} chained documents (${res.packId})! Check My Documents.`
          : ((res && (res.error || res.message)) || "Unable to generate pack.");
      } catch (e) {
        st.style.color = "#f87171";
        st.textContent = e.message;
      } finally {
        btn.disabled = false;
      }
    };
  }

  setInterval(injectClientPackBox, 1500);
})();
