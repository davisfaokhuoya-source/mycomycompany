/**
 * Victorias session guard — production 2027-01-01 (PART-7 audit fix)
 *
 * Fixes false "Session Expired" banner right after login:
 *  - Grace starts ONLY on real login success (not page load)
 *  - 20s grace window
 *  - Detects adminLogin / clientPortalLogin / executeMultiFactorLogin / login
 *  - Network/DNS failures never trigger logout
 *  - Only explicit 4101 or "session expired" text triggers banner
 *  - Background catalog/hydration actions are ignored
 *  - "Stay Signed In" cancels countdown cleanly
 */
(function () {
  "use strict";

  const _origAlert = window.alert;
  window.alert = function (msg) {
    if (/session expired|please login again|please sign in again/i.test(String(msg || ""))) {
      if (!isLoginScreenVisible() && hasLiveSession() && !inGraceWindow()) {
        window.vicTriggerSessionExpiryCountdown();
      }
      return;
    }
    return _origAlert.apply(this, arguments);
  };

  let countdownTimer = null;
  let countdownActive = false;
  let loggedOutState = true;

  // MUST stay 0 until a real login — do not set Date.now() here
  window._vicLastLoginAt = 0;

  function inGraceWindow() {
    const t = window._vicLastLoginAt || 0;
    return t > 0 && Date.now() - t < 20000;
  }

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
    const signIn =
      document.getElementById("clientSignIn") ||
      document.getElementById("loginModal") ||
      document.getElementById("adminLoginOverlay") ||
      document.getElementById("loginView");
    if (signIn && signIn.offsetParent !== null && !signIn.classList.contains("hidden")) return true;
    const app = document.getElementById("clientApp") || document.getElementById("mainView");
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
      toRemove.forEach((k) => {
        try {
          s.removeItem(k);
        } catch (_) {}
      });
    }
  }

  function cancelCountdown() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    countdownActive = false;
    const banner = document.getElementById("vicSessionExpiryBanner");
    if (banner) banner.remove();
  }

  function performCleanLogout() {
    cancelCountdown();
    loggedOutState = true;
    clearAllSessionStorage();
    if (typeof window.logoutClient === "function") {
      try {
        window.logoutClient();
      } catch (_) {}
    } else if (typeof window.adminLogout === "function") {
      try {
        window.adminLogout();
      } catch (_) {}
    } else {
      location.reload();
    }
  }

  window.vicMarkLoginSuccess = function () {
    window._vicLastLoginAt = Date.now();
    loggedOutState = false;
    cancelCountdown();
  };

  window.vicTriggerSessionExpiryCountdown = function () {
    if (countdownActive || loggedOutState || isLoginScreenVisible() || !hasLiveSession()) return;
    if (inGraceWindow()) return;

    countdownActive = true;
    let remaining = 30;

    if (!document.getElementById("vicSessionExpiryBanner")) {
      document.body.insertAdjacentHTML(
        "beforeend",
        '<div id="vicSessionExpiryBanner" style="position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:999999;background:#7f1d1d;border:1px solid #f87171;color:#fff;padding:14px 20px;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,.75);display:flex;align-items:center;gap:14px;max-width:560px;width:92%;font-family:sans-serif;">' +
          '<div style="flex:1;font-size:13px;line-height:1.45;">' +
          '<strong style="display:block;font-size:14px;color:#fecaca;">Session Expired</strong>' +
          'Your session may have expired. You will be logged out in <strong id="vicExpirySec">30</strong> seconds.' +
          "</div>" +
          '<button id="vicStaySignedInBtn" type="button" style="background:#10b981;color:#fff;border:none;font-weight:700;padding:7px 12px;border-radius:8px;cursor:pointer;font-size:12px;white-space:nowrap;">Stay Signed In</button>' +
          '<button id="vicLogoutNowBtn" type="button" style="background:#fff;color:#7f1d1d;border:none;font-weight:700;padding:7px 12px;border-radius:8px;cursor:pointer;font-size:12px;white-space:nowrap;">Log Out Now</button>' +
          "</div>"
      );
      document.getElementById("vicLogoutNowBtn").onclick = performCleanLogout;
      document.getElementById("vicStaySignedInBtn").onclick = function () {
        window.vicMarkLoginSuccess();
      };
    }

    countdownTimer = setInterval(function () {
      remaining--;
      const secEl = document.getElementById("vicExpirySec");
      if (secEl) secEl.textContent = String(Math.max(0, remaining));
      if (remaining <= 0) performCleanLogout();
    }, 1000);
  };

  const BG_IGNORE =
    /compliance-directory|billing-catalog|career-services|list-document-catalog|list-catalog|agent-get-platform|agent-presence|agent-chat-poll|clientPortalListCatalog/i;

  const LOGIN_ACTIONS =
    /"action"\s*:\s*"(login|adminLogin|clientPortalLogin|executeMultiFactorLogin|admin-login|client-login)"/i;

  const origFetch = window.fetch;
  window.fetch = async function () {
    const args = arguments;
    let res;
    try {
      res = await origFetch.apply(this, args);
    } catch (netErr) {
      throw netErr;
    }

    try {
      const url = String(args[0] || "");
      const bodyStr = args[1] && typeof args[1].body === "string" ? args[1].body : "";
      const isLoginAttempt = LOGIN_ACTIONS.test(bodyStr);

      if (isLoginAttempt && res.ok) {
        res
          .clone()
          .json()
          .then(function (data) {
            if (data && (data.success || data.token || data.ok)) window.vicMarkLoginSuccess();
          })
          .catch(function () {});
      }

      if (url.indexOf("thevictorias.com.ng") >= 0 && !isLoginAttempt && !inGraceWindow() && !BG_IGNORE.test(bodyStr)) {
        res
          .clone()
          .json()
          .then(function (data) {
            const msg = String((data && (data.message || data.error)) || "");
            const code = String((data && (data.errorCode || data.code)) || "");
            if (
              (code === "4101" || /session expired|please login again|please sign in again/i.test(msg)) &&
              !isLoginScreenVisible() &&
              hasLiveSession() &&
              !inGraceWindow()
            ) {
              window.vicTriggerSessionExpiryCountdown();
            }
          })
          .catch(function () {});
      }
    } catch (_) {}
    return res;
  };

  document.addEventListener("click", function (e) {
    const btn = e.target && e.target.closest("button, a");
    if (btn && /sign out|logout|log out/i.test(btn.textContent || "")) {
      loggedOutState = true;
      cancelCountdown();
    }
  });

  const _setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    _setItem.apply(this, arguments);
    if (/token|Token|session/i.test(String(k)) && String(v).length > 20) {
      window.vicMarkLoginSuccess();
    }
  };

  document.addEventListener(
    "submit",
    function (e) {
      if (e.target && /login|auth/i.test(e.target.id || e.target.className || "")) {
        setTimeout(function () {
          if (hasLiveSession()) window.vicMarkLoginSuccess();
        }, 600);
      }
    },
    true
  );
})();
