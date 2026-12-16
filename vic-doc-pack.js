(function() {
  function openPackModal() {
    if (!document.getElementById('vicDocPackModal')) {
      document.body.insertAdjacentHTML('beforeend', `
        <div id="vicDocPackModal" style="display:none;position:fixed;inset:0;background:rgba(2,6,23,.85);z-index:99999;align-items:center;justify-content:center;padding:16px;">
          <div style="background:#0f172a;border:1px solid #334155;border-radius:14px;max-width:540px;width:100%;padding:22px;color:#f8fafc;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="font-size:11px;color:#38bdf8;font-weight:700;text-transform:uppercase;">Unified Context Document Chaining</div>
                <h3 style="margin:3px 0 0;font-size:18px;">Generate Chained Document Pack</h3>
              </div>
              <button onclick="document.getElementById('vicDocPackModal').style.display='none'" style="background:#1e293b;border:1px solid #334155;color:#fff;border-radius:6px;padding:4px 10px;cursor:pointer;">✕</button>
            </div>
            <div style="margin-top:14px;display:grid;gap:10px;font-size:12.5px;">
              <label>Pack Chain Preset
                <select id="vicPackType" style="width:100%;margin-top:4px;background:#1e293b;border:1px solid #334155;color:#fff;padding:8px;border-radius:8px;">
                  <option value="tender_bid_pack">Tender & Bid Pack (Company Profile ➔ Business Proposal ➔ Cover Letter)</option>
                  <option value="enterprise_pitch_pack">Enterprise Pitch Pack (Company Profile ➔ Pitch Deck ➔ Executive Letter)</option>
                  <option value="regulatory_compliance_pack">Regulatory Pack (Engagement Letter ➔ Compliance Audit ➔ NDPA Recommendation)</option>
                  <option value="financial_closing_pack">Financial Closing Pack (Order Confirmation ➔ Invoice ➔ Payment Confirmation)</option>
                </select>
              </label>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <label>Client / Company Name<input id="vicPackClient" placeholder="e.g. Acme Energy Ltd" style="width:100%;margin-top:4px;background:#1e293b;border:1px solid #334155;color:#fff;padding:8px;border-radius:8px;"></label>
                <label>Addressed To (Recipient)<input id="vicPackRecipient" placeholder="e.g. Procurement Board, NNPC" style="width:100%;margin-top:4px;background:#1e293b;border:1px solid #334155;color:#fff;padding:8px;border-radius:8px;"></label>
              </div>
              <label>Format
                <select id="vicPackFormat" style="width:100%;margin-top:4px;background:#1e293b;border:1px solid #334155;color:#fff;padding:8px;border-radius:8px;">
                  <option value="docx">Word Document (.docx)</option>
                  <option value="pdf">PDF Document (.pdf)</option>
                </select>
              </label>
              <label>Shared Engagement Brief, Scope & Pricing<textarea id="vicPackBrief" rows="3" placeholder="Describe deliverables, pricing/budget, timeline, and key strengths..." style="width:100%;margin-top:4px;background:#1e293b;border:1px solid #334155;color:#fff;padding:8px;border-radius:8px;"></textarea></label>
            </div>
            <div id="vicPackStatus" style="margin-top:10px;font-size:12px;color:#34d399;"></div>
            <div style="margin-top:14px;display:flex;justify-content:flex-end;gap:8px;">
              <button id="vicRunPackBtn" style="background:#f97316;border:none;color:#fff;font-weight:700;padding:8px 16px;border-radius:8px;cursor:pointer;">Generate Chained Pack</button>
            </div>
          </div>
        </div>
      `);
      document.getElementById('vicRunPackBtn').onclick = async () => {
        const btn = document.getElementById('vicRunPackBtn');
        const st = document.getElementById('vicPackStatus');
        btn.disabled = true;
        btn.textContent = 'Generating Shared Fact Sheet & Chained Docs...';
        st.style.color = '#38bdf8';
        st.textContent = 'Running multi-stage AI chain (1/3 -> 2/3 -> 3/3)...';
        try {
          const res = await window.__vicCallOps('agent-generate-document-pack', {
            packType: document.getElementById('vicPackType').value,
            companyName: document.getElementById('vicPackClient').value,
            recipient: document.getElementById('vicPackRecipient').value,
            format: document.getElementById('vicPackFormat').value,
            brief: document.getElementById('vicPackBrief').value
          });
          if (res && res.ok) {
            st.style.color = '#34d399';
            st.textContent = 'Generated ' + res.count + ' chained documents (' + res.packId + ') and queued in Approvals!';
          } else {
            st.style.color = '#f87171';
            st.textContent = (res && (res.error || res.message)) || 'Generation failed.';
          }
        } catch (e) {
          st.style.color = '#f87171';
          st.textContent = e.message;
        } finally {
          btn.disabled = false;
          btn.textContent = 'Generate Chained Pack';
        }
      };
    }
    document.getElementById('vicDocPackModal').style.display = 'flex';
  }

  setInterval(() => {
    if (document.getElementById('vicOpenDocPackBtn')) return;
    const anchor = Array.from(document.querySelectorAll('button')).find(b => /Draft proposal|Generate document|New document/i.test((b.textContent || '').trim()));
    if (anchor && anchor.parentElement) {
      const btn = document.createElement('button');
      btn.id = 'vicOpenDocPackBtn';
      btn.type = 'button';
      btn.textContent = '+ Chained Document Pack';
      btn.style.cssText = 'background:#0284c7;color:#fff;border:none;border-radius:8px;padding:7px 12px;font-size:12px;font-weight:700;cursor:pointer;margin-left:8px;';
      btn.onclick = openPackModal;
      anchor.parentElement.appendChild(btn);
    }
  }, 1500);
})();
