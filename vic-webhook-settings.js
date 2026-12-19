(function() {
  const ITEMS = [
    { key: "WEBHOOK_BASE_URL", label: "Primary Gateway & Meta/Threads Webhook URL", placeholder: "https://thevictorias.com.ng", copyOnly: false, info: "Paste this exact URL into Meta Developer Portal -> Webhooks / Threads / WhatsApp Callback URL. Meta sends GET verification and POST event payloads here." },
    { key: "META_VERIFY_TOKEN", label: "Meta / Threads / WhatsApp Verify Token", placeholder: "dbbc91ae33fd124c8a5918a6e2b7c4f7dde21dc4c60a205e", canGen: true, info: "Random verification string checked by our backend during Meta webhook handshake (?hub.verify_token=...). Must match what you enter in Meta App Dashboard." },
    { key: "META_APP_SECRET", label: "Meta App Secret (Signature Verification)", placeholder: "Enter Meta App Secret", secret: true, info: "Used to verify X-Hub-Signature-256 headers on incoming Meta, Threads, Instagram, and WhatsApp webhook events." },
    { key: "OAUTH_CALLBACK_URL", label: "OAuth Redirect Callback URL (Google, Meta, LinkedIn, TikTok)", placeholder: "https://thevictorias.com.ng", info: "Register this URL as the Valid OAuth Redirect URI in Google Cloud Console, Meta Login, LinkedIn, and TikTok developer apps." },
    { key: "RESEND_WEBHOOK_SECRET", label: "Resend Inbound Email Webhook Secret (URL: .../webhooks/resend-inbound)", placeholder: "whsec_...", secret: true, info: "Point Resend Inbound Webhook to https://thevictorias.com.ng and paste the whsec_ signing secret here." },
    { key: "PAYSTACK_SECRET_KEY", label: "Paystack Secret Key (Webhook: .../?source=paystack_webhook)", placeholder: "sk_live_... or sk_test_...", secret: true, info: "Used to verify Paystack payment signatures and initialize client PAYG wallet top-ups." },
    { key: "FLUTTERWAVE_SECRET_HASH", label: "Flutterwave Secret Hash (Webhook: .../?source=flutterwave_webhook)", placeholder: "Enter Flutterwave verif-hash", secret: true, info: "Matches the verif-hash header sent by Flutterwave on payment webhooks." }
  ];

  async function mountWebhookPanel() {
    const anchor = document.getElementById("view-platform-secrets") || document.querySelector("[data-view=\"platform-secrets\"]");
    if (!anchor || document.getElementById("vicWebhookVaultCard")) return;
    anchor.insertAdjacentHTML("beforeend", `
      <div id="vicWebhookVaultCard" style="background:#0f172a;border:1px solid #1e293b;border-radius:14px;padding:18px;margin:16px 0;color:#f8fafc;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#38bdf8;font-weight:700;">Gateway &amp; Integrations Vault</div>
            <h3 style="margin:4px 0 0;font-size:17px;font-weight:700;">Callbacks, Webhooks &amp; Verification Tokens</h3>
          </div>
          <button id="vicSaveWebhooksBtn" type="button" style="background:#10b981;border:none;color:#052e16;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;font-size:12px;">Save All Callbacks &amp; Tokens</button>
        </div>
        <div id="vicWebhookInfoBanner" style="display:none;margin-top:10px;background:#1e293b;border-left:3px solid #38bdf8;padding:10px 12px;border-radius:6px;font-size:12px;color:#e2e8f0;"></div>
        <div id="vicWebhookFieldsGrid" style="display:grid;gap:10px;margin-top:12px;"></div>
        <div id="vicWebhookSaveStatus" style="margin-top:8px;font-size:12px;color:#94a3b8;"></div>
      </div>
    `);
    const grid = document.getElementById("vicWebhookFieldsGrid");
    grid.innerHTML = ITEMS.map((it, i) => `
      <div style="background:#0b1220;border:1px solid #1e293b;border-radius:8px;padding:10px;">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">
          <strong style="font-size:12.5px;color:#e2e8f0;">${it.label}</strong>
          <button type="button" onclick="window.__vicShowWhInfo(${i})" title="What is this?" style="width:18px;height:18px;border-radius:50%;border:1px solid #38bdf8;background:#0f172a;color:#38bdf8;font-size:11px;font-weight:700;cursor:pointer;line-height:1;">i</button>
        </div>
        <div style="display:flex;gap:6px;">
          <input id="vicWh_${it.key}" type="${it.secret ? "password" : "text"}" placeholder="${it.placeholder}" style="flex:1;background:#1e293b;border:1px solid #334155;color:#fff;border-radius:6px;padding:7px 10px;font-size:12px;" />
          ${it.canGen ? `<button type="button" onclick="window.__vicGenWhTok('${it.key}')" style="background:#334155;border:none;color:#f8fafc;padding:6px 10px;border-radius:6px;font-size:11.5px;cursor:pointer;">Generate</button>` : ""}
          <button type="button" onclick="navigator.clipboard?.writeText(document.getElementById('vicWh_${it.key}').value)" style="background:#1e293b;border:1px solid #334155;color:#94a3b8;padding:6px 10px;border-radius:6px;font-size:11.5px;cursor:pointer;">Copy</button>
        </div>
      </div>
    `).join("");

    window.__vicShowWhInfo = (idx) => {
      const b = document.getElementById("vicWebhookInfoBanner");
      if (!b) return;
      b.style.display = "block";
      b.innerHTML = `<strong>${ITEMS[idx].label}:</strong> ${ITEMS[idx].info}`;
    };
    window.__vicGenWhTok = (key) => {
      const arr = new Uint8Array(24);
      crypto.getRandomValues(arr);
      const hex = [...arr].map(b => b.toString(16).padStart(2, "0")).join("");
      const el = document.getElementById("vicWh_" + key);
      if (el) el.value = hex;
    };

    if (typeof window.__vicCallOps === "function") {
      const res = await window.__vicCallOps("agent-webhook-settings", {}).catch(() => null);
      if (res && res.settings) {
        ITEMS.forEach(it => { const el = document.getElementById("vicWh_" + it.key); if (el && res.settings[it.key]) el.value = res.settings[it.key]; });
      }
      document.getElementById("vicSaveWebhooksBtn").onclick = async () => {
        const st = document.getElementById("vicWebhookSaveStatus");
        st.textContent = "Saving encrypted tokens & callbacks...";
        const values = {};
        ITEMS.forEach(it => { const el = document.getElementById("vicWh_" + it.key); if (el) values[it.key] = el.value.trim(); });
        const saved = await window.__vicCallOps("agent-webhook-settings", { save: true, values }).catch(e => ({ success: false, message: e.message }));
        st.innerHTML = saved && saved.success ? `<span style="color:#34d399;">✅ All callbacks & verification tokens saved securely.</span>` : `<span style="color:#f87171;">${(saved && saved.message) || "Save failed"}</span>`;
      };
    }
  }
  setInterval(mountWebhookPanel, 2000);
})();
