/**
 * Master Engine → Node Ops API (Phase 1–2)
 * Place after setting window.OPS_API_BASE / OPS_LEGACY_MODE.
 *
 * <script>
 *   window.OPS_API_BASE = "https://app.thevictorias.com.ng";
 *   window.OPS_LEGACY_MODE = false;
 * </script>
 * <script src="./ops-bridge-adapter.js"></script>
 */
(function () {
  var API = String(window.OPS_API_BASE || "https://app.thevictorias.com.ng").replace(/\/$/, "");
  var USE_LEGACY_FALLBACK = window.OPS_LEGACY_MODE === true;

  function token() {
    return (
      localStorage.getItem("vos_token") ||
      localStorage.getItem("ops_token") ||
      sessionStorage.getItem("vos_token") ||
      ""
    );
  }

  window.opsBridgeLogin = async function (email, password) {
    var res = await fetch(API + "/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, password: password }),
    });
    var data = await res.json();
    if (data && data.token) {
      localStorage.setItem("vos_token", data.token);
      localStorage.setItem("ops_token", data.token);
    }
    return data;
  };

  var _orig = typeof window.executeSecureBridgeCall === "function"
    ? window.executeSecureBridgeCall.bind(window)
    : null;

  window.executeSecureBridgeCall = async function (system, action, payload) {
    payload = payload || {};
    var body = Object.assign({}, payload, {
      system: system || "agent",
      action: action,
    });

    try {
      var headers = { "Content-Type": "application/json" };
      var t = token();
      if (t) headers.Authorization = "Bearer " + t;
      if (window.OPS_BRIDGE_SECRET) {
        body.bridgeSecret = window.OPS_BRIDGE_SECRET;
        headers["X-Bridge-Secret"] = window.OPS_BRIDGE_SECRET;
      }

      var res = await fetch(API + "/v1/bridge", {
        method: "POST",
        headers: headers,
        body: JSON.stringify(body),
      });
      var data = await res.json();

      // Fall back to legacy only if explicitly allowed and Node says not ready
      if (
        USE_LEGACY_FALLBACK &&
        data &&
        data.code === "PHASE_NOT_READY" &&
        typeof _orig === "function"
      ) {
        return _orig(system, action, payload);
      }
      return data;
    } catch (e) {
      if (USE_LEGACY_FALLBACK && typeof _orig === "function") {
        return _orig(system, action, payload);
      }
      return { success: false, message: String(e.message || e), code: "4202" };
    }
  };

  // Optional: patch login form Pass 1 → opsBridgeLogin
  window.opsTryLoginFromForm = async function () {
    var email = (document.getElementById("loginEmail") || {}).value;
    var pass = (document.getElementById("loginPass1") || {}).value;
    if (!email || !pass) return { success: false, message: "email + Pass 1 required" };
    return window.opsBridgeLogin(email, pass);
  };

  console.info("[ops-bridge] API=", API, "USE_LEGACY_FALLBACK=", USE_LEGACY_FALLBACK);
})();
