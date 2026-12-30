/* EMAIL_XSS_FIXED */
function escAttr(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
(function() {
  function ensureReaderModal() {
    if (document.getElementById('vicEmailReaderModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
      <div id="vicEmailReaderModal" style="display:none;position:fixed;inset:0;background:rgba(2,6,23,.85);z-index:99999;align-items:center;justify-content:center;padding:16px;">
        <div style="background:#0f172a;border:1px solid #334155;border-radius:14px;max-width:680px;width:100%;max-height:90vh;display:flex;flex-direction:column;color:#f8fafc;box-shadow:0 25px 60px rgba(0,0,0,.75);">
          <div style="padding:18px 22px;border-bottom:1px solid #1e293b;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
            <div>
              <span id="vicErBadge" style="font-size:10px;text-transform:uppercase;font-weight:700;padding:3px 8px;border-radius:999px;background:#1e293b;color:#38bdf8;"></span>
              <h3 id="vicErSubject" style="margin:6px 0 4px;font-size:18px;font-weight:700;color:#fff;"></h3>
              <div id="vicErMeta" style="font-size:12px;color:#94a3b8;"></div>
            </div>
            <button onclick="document.getElementById('vicEmailReaderModal').style.display='none'" style="background:#1e293b;border:1px solid #334155;color:#cbd5e1;border-radius:8px;padding:5px 11px;cursor:pointer;font-size:14px;">✕</button>
          </div>
          <div id="vicErBody" style="padding:18px 22px;overflow-y:auto;flex:1;font-size:13.5px;line-height:1.65;color:#e2e8f0;white-space:pre-wrap;word-break:break-word;"></div>
          <div style="padding:14px 22px;border-top:1px solid #1e293b;background:#0b1220;border-radius:0 0 14px 14px;">
            <div style="font-size:11px;text-transform:uppercase;color:#94a3b8;font-weight:700;margin-bottom:6px;">Quick Reply</div>
            <textarea id="vicErReplyText" rows="3" placeholder="Write your reply here..." style="width:100%;background:#1e293b;border:1px solid #334155;color:#fff;border-radius:8px;padding:8px 10px;font-size:13px;"></textarea>
            <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;">
              <span id="vicErReplyStatus" style="font-size:12px;color:#34d399;"></span>
              <button id="vicErSendReplyBtn" style="background:#f97316;border:none;color:#fff;font-weight:700;padding:7px 16px;border-radius:8px;cursor:pointer;font-size:12.5px;">Send Reply</button>
            </div>
          </div>
        </div>
      </div>
    `);
  }

  function openEmailReader(card) {
    ensureReaderModal();
    const lines = Array.from(card.querySelectorAll('div, span, p')).map(el => el.textContent.trim()).filter(Boolean);
    const fullText = card.innerText.replace(/Delete\s*\(30d\)/gi, '').trim();
    const firstLines = fullText.split('\n').map(l => l.trim()).filter(Boolean);
    const badge = firstLines[0] || 'INBOX';
    const subject = firstLines[1] || '(No Subject)';
    const meta = firstLines.find(l => /From:/i.test(l)) || '';
    const body = firstLines.slice(3).join('\n\n') || fullText;

    document.getElementById('vicErBadge').textContent = badge;
    document.getElementById('vicErSubject').textContent = subject;
    document.getElementById('vicErMeta').textContent = meta;
    document.getElementById('vicErBody').innerHTML = body
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/(https?:\/\/[^\s\]]+)/g, '<a href="$1" target="_blank" style="color:#38bdf8;text-decoration:underline;">$1</a>');
    document.getElementById('vicErReplyText').value = '';
    document.getElementById('vicErReplyStatus').textContent = '';

    const replyToMatch = meta.match(/From:\s*([^\s—•]+@[^\s—•]+)/i) || fullText.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    const replyAddr = replyToMatch ? replyToMatch[1] : '';

    document.getElementById('vicErSendReplyBtn').onclick = async () => {
      const msg = document.getElementById('vicErReplyText').value.trim();
      const st = document.getElementById('vicErReplyStatus');
      if (!msg || !replyAddr) { st.style.color = '#f87171'; st.textContent = !replyAddr ? 'No sender email found.' : 'Enter a reply message.'; return; }
      st.style.color = '#38bdf8'; st.textContent = 'Sending reply...';
      try {
        const res = await window.__vicCallOps('agent-send-team-email', {
          to: replyAddr,
          subject: /^re:/i.test(subject) ? subject : 'Re: ' + subject,
          text: msg,
          purpose: 'Support'
        });
        st.style.color = (res && (res.ok || res.success)) ? '#34d399' : '#f87171';
        st.textContent = (res && (res.ok || res.success)) ? 'Reply sent to ' + replyAddr + '!' : ((res && (res.error || res.message)) || 'Send failed.');
        if (res && (res.ok || res.success)) document.getElementById('vicErReplyText').value = '';
      } catch (e) { st.style.color = '#f87171'; st.textContent = e.message; }
    };

    document.getElementById('vicEmailReaderModal').style.display = 'flex';
  }

  setInterval(() => {
    const view = document.getElementById('view-outbound-email');
    if (!view || view.offsetParent === null) return;
    view.querySelectorAll('div').forEach(el => {
      if (el.dataset.vicReaderBound === '1') return;
      const txt = el.textContent || '';
      if (txt.includes('From:') && txt.includes('To:') && txt.includes('Delete (30d)') && el.children.length <= 6) {
        el.dataset.vicReaderBound = '1';
        el.style.cursor = 'pointer';
        el.title = 'Click to open full email & reply';
        el.addEventListener('click', (e) => {
          if (e.target && (e.target.tagName === 'BUTTON' || e.target.tagName === 'A')) return;
          openEmailReader(el);
        });
      }
    });
  }, 1000);
})();
