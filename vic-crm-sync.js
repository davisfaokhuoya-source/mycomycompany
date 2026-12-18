(function() {
  let lockedHub = "";
  let lockedView = "";
  let lockUntil = 0;

  // Enforce the exact clicked sub-view for 1.5s after any adminGo click so late async callbacks cannot blank it out
  function enforceLockedView() {
    if (!lockedView || Date.now() > lockUntil) return;
    const viewEl = document.getElementById("view-" + lockedView);
    if (!viewEl) return;
    const parentHub = viewEl.closest("[id^='hub-']");
    if (parentHub) {
      document.querySelectorAll("[id^='hub-']").forEach(h => {
        const isTarget = h.id === parentHub.id;
        h.classList.toggle("hidden", !isTarget);
        if (isTarget) h.style.display = "flex";
      });
      parentHub.querySelectorAll("[id^='view-']").forEach(v => {
        const isTarget = v.id === "view-" + lockedView;
        v.classList.toggle("hidden", !isTarget);
        v.style.display = isTarget ? "flex" : "none";
      });
    }
  }

  document.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest("[data-target-view]");
    if (!btn) return;
    lockedHub = btn.getAttribute("data-hub") || "";
    lockedView = btn.getAttribute("data-target-view") || "";
    lockUntil = Date.now() + 1800;
    setTimeout(enforceLockedView, 40);
    setTimeout(enforceLockedView, 180);
    setTimeout(enforceLockedView, 500);
  }, true);

  // Encode attached files on Broadcast Configuration form submissions
  const origFetch = window.fetch;
  window.fetch = async function(...args) {
    try {
      const bodyStr = args[1] && typeof args[1].body === "string" ? args[1].body : "";
      if (bodyStr.includes("queue-broadcast") || bodyStr.includes("leads-broadcast")) {
        const fInput = document.getElementById("vicBroadcastFiles");
        if (fInput && fInput.files && fInput.files.length) {
          const parsed = JSON.parse(bodyStr);
          const attachments = [];
          for (const f of Array.from(fInput.files)) {
            const b64 = await new Promise((ok, no) => {
              const r = new FileReader();
              r.onload = () => ok(String(r.result || "").split(",")[1] || "");
              r.onerror = no;
              r.readAsDataURL(f);
            });
            if (b64) attachments.push({ filename: f.name, content: b64 });
          }
          parsed.payload = Object.assign({}, parsed.payload, { attachments });
          args[1].body = JSON.stringify(parsed);
        }
      }
    } catch (_) {}
    return origFetch.apply(this, args);
  };
})();
