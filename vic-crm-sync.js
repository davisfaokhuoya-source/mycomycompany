(function() {
  // Restore any panels previously moved into view-leads-matrix back to #hub-career so Client work tabs never disappear
  function restoreCareerPanels() {
    const careerBody = document.querySelector("#hub-career .overflow-y-auto")?.parentElement || document.getElementById("hub-career");
    if (!careerBody) return;
    ["view-career-campaigns", "view-career-supportive-tasks", "view-career-ai-autopilot", "view-career-vic-email-create"].forEach(id => {
      const el = document.getElementById(id);
      if (el && el.dataset.vicStepPanel === "1") {
        delete el.dataset.vicStepPanel;
        el.style.display = "";
        careerBody.appendChild(el);
      }
    });
  }

  // Automatically encode attached files on Broadcast Configuration form submissions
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

  setInterval(restoreCareerPanels, 500);
})();
