(function() {
  const DOCS = ["Company Profile", "Business Proposal", "Cover Letter", "Market Research Report", "Pitch Deck", "Executive Intro Letter", "Engagement Letter", "Compliance Audit", "NDPA Recommendation", "Order Confirmation", "Invoice", "Payment Confirmation", "SOP & Operations Manual"];
  let chain = ["Company Profile", "Business Proposal", "Cover Letter"];

  window.__vicRenderChainChips = function() {
    const box = document.getElementById('vicCustomChainChips');
    if (!box) return;
    box.innerHTML = DOCS.map(d => {
      const i = chain.indexOf(d), on = i !== -1;
      return `<button type="button" data-d="${d}" style="padding:4px 8px;border-radius:999px;font-size:11px;cursor:pointer;border:1px solid ${on ? '#10b981' : '#334155'};background:${on ? '#064e3b' : '#1e293b'};color:${on ? '#34d399' : '#cbd5e1'};">${on ? (i + 1) + '. ' : '+ '}${d}</button>`;
    }).join('');
    box.querySelectorAll('button').forEach(b => b.onclick = () => { const d = b.dataset.d, i = chain.indexOf(d); if (i !== -1) chain.splice(i, 1); else chain.push(d); window.__vicRenderChainChips(); });
    const lbl = document.getElementById('vicChainOrderPreview');
    if (lbl) lbl.textContent = chain.length ? ('Chain: ' + chain.join(' ➔ ') + ' (' + chain.length + ' billed)') : 'Select at least 1 document';
  };
  window.__vicGetChain = () => chain;
})();
(function() {
  function openPackModal() {
    if (!document.getElementById('vicDocPackModal')) {
      document.body.insertAdjacentHTML('beforeend', `<div id="vicDocPackModal" style="display:none;position:fixed;inset:0;background:rgba(2,6,23,.85);z-index:99999;align-items:center;justify-content:center;padding:16px;"><div style="background:#0f172a;border:1px solid #334155;border-radius:14px;max-width:560px;width:100%;padding:20px;color:#f8fafc;max-height:92vh;overflow-y:auto;"><div style="display:flex;justify-content:space-between;"><h3 style="margin:0;font-size:17px;">Generate Chained Document Pack (QA-Verified)</h3><button onclick="document.getElementById('vicDocPackModal').style.display='none'" style="background:#1e293b;border:1px solid #334155;color:#fff;border-radius:6px;padding:3px 9px;cursor:pointer;">✕</button></div><div style="margin-top:10px;display:grid;gap:9px;font-size:12px;"><select id="vicPackType" style="background:#1e293b;border:1px solid #334155;color:#fff;padding:7px;border-radius:8px;"><option value="custom">Custom Chain (Pick & Order Any Documents Below)</option><option value="tender_bid_pack">Tender & Bid Pack (Company Profile ➔ Proposal ➔ Cover Letter)</option><option value="enterprise_pitch_pack">Enterprise Pitch Pack (Company Profile ➔ Pitch Deck ➔ Letter)</option><option value="regulatory_compliance_pack">Regulatory Pack (Engagement ➔ Compliance Audit ➔ NDPA)</option><option value="financial_closing_pack">Financial Closing Pack (Order ➔ Invoice ➔ Payment Confirmation)</option></select><div id="vicCustomBuilderWrap" style="background:#0b1220;border:1px solid #1e293b;border-radius:8px;padding:9px;"><div id="vicCustomChainChips" style="display:flex;flex-wrap:wrap;gap:5px;"></div><div id="vicChainOrderPreview" style="margin-top:6px;font-size:11px;color:#38bdf8;"></div></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><input id="vicPackClient" placeholder="Client / Company Name" style="background:#1e293b;border:1px solid #334155;color:#fff;padding:7px;border-radius:8px;"><input id="vicPackRecipient" placeholder="Recipient (e.g. Procurement)" style="background:#1e293b;border:1px solid #334155;color:#fff;padding:7px;border-radius:8px;"></div><select id="vicPackFormat" style="background:#1e293b;border:1px solid #334155;color:#fff;padding:7px;border-radius:8px;"><option value="docx">Word (.docx)</option><option value="pdf">PDF (.pdf)</option></select><textarea id="vicPackBrief" rows="3" placeholder="Shared scope, pricing, deliverables, timeline..." style="background:#1e293b;border:1px solid #334155;color:#fff;padding:7px;border-radius:8px;"></textarea></div><div id="vicPackStatus" style="margin-top:8px;font-size:12px;color:#34d399;"></div><div style="margin-top:10px;text-align:right;"><button id="vicRunPackBtn" style="background:#f97316;border:none;color:#fff;font-weight:700;padding:8px 14px;border-radius:8px;cursor:pointer;">Generate & QA-Verify Pack</button></div></div></div>`);
      document.getElementById('vicPackType').onchange = e => { document.getElementById('vicCustomBuilderWrap').style.display = e.target.value === 'custom' ? 'block' : 'none'; };
      document.getElementById('vicRunPackBtn').onclick = async () => {
        const btn = document.getElementById('vicRunPackBtn'), st = document.getElementById('vicPackStatus'), pt = document.getElementById('vicPackType').value;
        btn.disabled = true; st.textContent = 'Running Shared Fact Sheet, AI QA Gate & Billing...';
        try {
          const r = await window.__vicCallOps('agent-generate-document-pack', { packType: pt, docTypes: pt === 'custom' ? window.__vicGetChain() : undefined, companyName: document.getElementById('vicPackClient').value, recipient: document.getElementById('vicPackRecipient').value, format: document.getElementById('vicPackFormat').value, brief: document.getElementById('vicPackBrief').value });
          st.style.color = r && r.ok ? '#34d399' : '#f87171';
          st.textContent = r && r.ok ? `Generated & QA-passed ${r.count} doc(s) (${r.packId}). Billed ${r.billedCount} doc(s)!` : ((r && r.error) || 'Failed');
        } catch (e) { st.style.color = '#f87171'; st.textContent = e.message; } finally { btn.disabled = false; }
      };
    }
    window.__vicRenderChainChips();
    document.getElementById('vicDocPackModal').style.display = 'flex';
  }
  document.addEventListener('click', e => {
    const btn = e.target && e.target.closest('button');
    if (!btn) return;
    const t = (btn.textContent || '').trim();
    if (/^(Approve|Reject)$/i.test(t) && typeof window.__vicCallOps === 'function') {
      const note = /Reject/i.test(t) ? (window.prompt('Optional rejection reason so AI improves:') || '') : '';
      window.__vicCallOps('agent-record-document-feedback', { outcome: /Reject/i.test(t) ? 'rejected' : 'approved', docType: (btn.closest('div') || btn).textContent.slice(0, 90), feedback: note }).catch(() => {});
    }
  });
  setInterval(() => {
    if (document.getElementById('vicOpenDocPackBtn')) return;
    const a = Array.from(document.querySelectorAll('button')).find(b => /Draft proposal|Generate document|New document/i.test((b.textContent || '').trim()));
    if (a && a.parentElement) {
      const b = document.createElement('button'); b.id = 'vicOpenDocPackBtn'; b.type = 'button'; b.textContent = '+ Chained Document Pack';
      b.style.cssText = 'background:#0284c7;color:#fff;border:none;border-radius:8px;padding:7px 12px;font-size:12px;font-weight:700;cursor:pointer;margin-left:8px;';
      b.onclick = openPackModal; a.parentElement.appendChild(b);
    }
  }, 1500);
})();
