(function() {

  const _origAlert = window.alert;
  window.alert = function(msg) {
    if (/session expired|please login again|please sign in again/i.test(String(msg || ""))) {
      if (!isLoginScreenVisible() && hasLiveSession()) {
        window.vicTriggerSessionExpiryCountdown();
      }
      return;
    }
    return _origAlert.apply(this, arguments);
  };

  let countdownTimer = null;
  let countdownActive = false;
  let loggedOutState = true;
  let _lastLoginAt = Date.now();

  function hasLiveSession() {
    for (const s of [localStorage, sessionStorage]) {
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i) || "";
        const v = s.getItem(k) || "";
        if (v.startsWith("eyJ") && v.split(".").length === 3) return true;
        if (/token|session/i.test(k) && v.length > 20 && !/null|undefined|false/i.test(v)) return true;
      }
    }
    return false;
  }

  function isLoginScreenVisible() {
    const signIn = document.getElementById("clientSignIn") || document.getElementById("loginModal") || document.getElementById("adminLoginOverlay");
    if (signIn && signIn.offsetParent !== null && !signIn.classList.contains("hidden")) return true;
    const app = document.getElementById("clientApp");
    if (app && (app.classList.contains("hidden") || app.offsetParent === null)) return true;
    return false;
  }

  function clearAllSessionStorage() {
    for (const s of [localStorage, sessionStorage]) {
      const toRemove = [];
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i) || "";
        if (/token|session|admin|client|auth|user/i.test(k)) toRemove.push(k);
      }
      toRemove.forEach(k => { try { s.removeItem(k); } catch (_) {} });
    }
  }

  function hideExpiredMessagesWhenLoggedOut() {
    if (!isLoginScreenVisible() && hasLiveSession()) {
      loggedOutState = false;
      return;
    }
    loggedOutState = true;
    document.querySelectorAll("p, div, span").forEach(el => {
      if (el.children.length === 0 && /session expired/i.test(el.textContent || "")) {
        el.textContent = "";
        el.style.display = "none";
      }
    });
  }

  function performCleanLogout() {
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
    countdownActive = false;
    loggedOutState = true;
    const banner = document.getElementById("vicSessionExpiryBanner");
    if (banner) banner.remove();
    clearAllSessionStorage();
    if (typeof window.logoutClient === "function") {
      try { window.logoutClient(); } catch (_) {}
    } else if (typeof window.adminLogout === "function") {
      try { window.adminLogout(); } catch (_) {}
    } else {
      location.reload();
    }
    setTimeout(hideExpiredMessagesWhenLoggedOut, 250);
  }

  window.vicTriggerSessionExpiryCountdown = function() {
    if (countdownActive || loggedOutState || isLoginScreenVisible() || !hasLiveSession()) return;
    countdownActive = true;
    let remaining = 30;

    if (!document.getElementById("vicSessionExpiryBanner")) {
      document.body.insertAdjacentHTML("beforeend", `
        <div id="vicSessionExpiryBanner" style="position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:999999;background:#7f1d1d;border:1px solid #f87171;color:#fff;padding:14px 20px;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,.75);display:flex;align-items:center;gap:14px;max-width:520px;width:92%;font-family:sans-serif;">
          <div style="flex:1;font-size:13px;line-height:1.45;">
            <strong style="display:block;font-size:14px;color:#fecaca;">Session Expired</strong>
            Your session has expired. You will be logged out automatically in <strong id="vicExpirySec">30</strong> seconds.
          </div>
          <button id="vicLogoutNowBtn" type="button" style="background:#fff;color:#7f1d1d;border:none;font-weight:700;padding:7px 12px;border-radius:8px;cursor:pointer;font-size:12px;white-space:nowrap;">Log Out Now</button>
        </div>
      `);
      document.getElementById("vicLogoutNowBtn").onclick = performCleanLogout;
    }

    countdownTimer = setInterval(() => {
      remaining--;
      const secEl = document.getElementById("vicExpirySec");
      if (secEl) secEl.textContent = String(Math.max(0, remaining));
      if (remaining <= 0) performCleanLogout();
    }, 1000);
  };

  // Intercept fetch responses to trigger 30s countdown ONLY when an active session expires
  const origFetch = window.fetch;
  window.fetch = async function(...args) {
    const res = await origFetch.apply(this, args); // NETWORK_OR_HOST_FAILURE_GUARD
    if (!res || res.status === 0) return res;
    try {
      const url = String(args[0] || "");
      const bodyStr = args[1] && typeof args[1].body === "string" ? args[1].body : "";
      const isLoginAttempt = /"action"\s*:\s*"login"/i.test(bodyStr);
      if (isLoginAttempt) _lastLoginAt = Date.now();
      if (url.includes("thevictorias.com.ng") && !isLoginAttempt) {
        const clone = res.clone();
        clone.json().then(data => {
          const msg = String((data && (data.message || data.error)) || "");
          const code = String((data && data.errorCode) || "");
          if (code === "4101" && (Date.now() - _lastLoginAt > 15000) && !isLoginScreenVisible() && hasLiveSession() && !/compliance-directory|billing-catalog|career-services|list-document-catalog/i.test(String(args[1] && args[1].body || ""))) {
            window.vicTriggerSessionExpiryCountdown();
          }
        }).catch(() => {});
      }
    } catch (_) {}
    return res;
  };

  // Clean up immediately when user clicks any Sign Out / Logout button
  document.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest("button, a");
    if (btn && /sign out|logout|log out/i.test(btn.textContent || "")) {
      loggedOutState = true;
      countdownActive = false;
      if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
      const banner = document.getElementById("vicSessionExpiryBanner");
      if (banner) banner.remove();
      setTimeout(hideExpiredMessagesWhenLoggedOut, 200);
    }
  });

  setInterval(hideExpiredMessagesWhenLoggedOut, 600);
  setTimeout(hideExpiredMessagesWhenLoggedOut, 150);
})();
