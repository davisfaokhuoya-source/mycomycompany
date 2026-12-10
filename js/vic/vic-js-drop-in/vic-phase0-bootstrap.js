/**
 * The Victorias Ltd — Phase 0 bootstrap
 * Schema version: 1.0.0
 *
 * Include on every authenticated surface (and optionally public for flags):
 *   <script src="/programme/shared/js/vic-phase0-bootstrap.js"></script>
 *
 * Provides:
 *   window.VIC_SCHEMA_VERSION
 *   window.__VIC_SESSION
 *   window.vicCan(resource, action)
 *   window.vicFlag(key, defaultValue)
 *   window.vicLoadFlags()
 *   window.vicAuditBeacon(action, resourceType, resourceId, meta)
 *   window.vicAuthHeaders()
 *   window.vicNormalizeSessionFromLegacy()
 */
(function (global) {
  "use strict";

  var SCHEMA_VERSION = "1.0.0";
  global.VIC_SCHEMA_VERSION = SCHEMA_VERSION;

  global.__VIC_SESSION = global.__VIC_SESSION || {
    userId: null,
    role: null,
    token: null,
    status: null,
    workAreas: null,
    schemaVersion: SCHEMA_VERSION,
    permissions: [],
    flags: {}
  };

  global.__VIC_FLAGS = global.__VIC_FLAGS || {
    "phase0.bootstrap": true,
    "phase0.rbac_ui": true,
    "phase0.audit_beacon": true
  };

  /** Inline fallback matrix if JSON file not loaded */
  var FALLBACK_MATRIX = {
    admin: {
      party: ["read", "create", "update", "delete", "export"],
      user_account: ["read", "create", "update", "delete", "assign"],
      feature_flag: ["read", "update"],
      settings: ["read", "update"],
      audit: ["read", "export"],
      engagement: ["read", "create", "update", "delete"],
      work_item: ["read", "create", "update", "transition", "approve", "assign"],
      payment: ["read", "create", "update", "refund"],
      artifact: ["read", "create", "update", "delete"],
      campaign: ["read", "create", "update", "assign"],
      course: ["read", "create", "update", "delete"]
    },
    staff: {
      party: ["read", "create", "update"],
      user_account: ["read"],
      feature_flag: ["read"],
      settings: ["read"],
      audit: ["read"],
      engagement: ["read", "create", "update"],
      work_item: ["read", "create", "update", "transition", "approve", "assign"],
      payment: ["read", "create"],
      artifact: ["read", "create", "update"],
      campaign: ["read", "create", "update"],
      course: ["read", "update"]
    },
    partner: {
      party: ["read", "create", "update"],
      user_account: ["read", "update"],
      feature_flag: ["read"],
      work_item: ["read", "create", "update", "transition"],
      payment: ["read", "create"],
      artifact: ["read", "create"],
      campaign: ["read", "create", "update"],
      course: ["read"],
      engagement: ["read", "create"]
    },
    client: {
      party: ["read", "update"],
      user_account: ["read", "update"],
      feature_flag: ["read"],
      engagement: ["read", "update"],
      work_item: ["read", "create", "transition"],
      payment: ["read", "create"],
      artifact: ["read", "create"],
      campaign: ["read"],
      course: ["read"]
    },
    student: {
      party: ["read", "update"],
      user_account: ["read", "update"],
      feature_flag: ["read"],
      payment: ["read", "create"],
      artifact: ["read"],
      course: ["read", "create"]
    }
  };

  function getMatrix() {
    if (global.__VIC_RBAC && global.__VIC_RBAC.matrix) return global.__VIC_RBAC.matrix;
    return FALLBACK_MATRIX;
  }

  /**
   * Map legacy surface session variables into __VIC_SESSION.
   * Call after login success on each surface.
   */
  global.vicNormalizeSessionFromLegacy = function (hints) {
    hints = hints || {};
    var s = global.__VIC_SESSION;
    s.schemaVersion = SCHEMA_VERSION;

    // Token discovery
    var token =
      hints.token ||
      s.token ||
      global.SESSION_MASTER_TOKEN ||
      global.adminToken ||
      global.currentToken ||
      null;
    try {
      if (!token && global.localStorage) {
        token =
          localStorage.getItem("adminToken") ||
          localStorage.getItem("victoriasToken") ||
          localStorage.getItem("clientToken") ||
          localStorage.getItem("academyToken") ||
          token;
      }
    } catch (_) {}

    s.token = token || null;

    // Role discovery
    var role = hints.role || s.role || null;
    if (!role && hints.surface) {
      var map = {
        admin: "admin",
        staff: "staff",
        partner: "partner",
        career: "partner",
        client: "client",
        academy: "student",
        student: "student"
      };
      role = map[hints.surface] || null;
    }
    if (!role) {
      try {
        var u = hints.user || global.currentUser || null;
        if (!u && global.localStorage) {
          var raw = localStorage.getItem("victoriasUser");
          if (raw) u = JSON.parse(raw);
        }
        if (u && u.role) role = u.role;
      } catch (_) {}
    }
    s.role = role;

    if (hints.userId) s.userId = hints.userId;
    if (hints.status) s.status = hints.status;
    if (hints.workAreas) s.workAreas = hints.workAreas;
    if (hints.permissions) s.permissions = hints.permissions;

    try {
      if (global.localStorage) {
        localStorage.setItem("vicSchemaVersion", SCHEMA_VERSION);
      }
    } catch (_) {}

    return s;
  };

  /** Authorization headers for gateway calls */
  global.vicAuthHeaders = function () {
    var h = {
      "Content-Type": "application/json",
      "X-Vic-Schema-Version": SCHEMA_VERSION
    };
    var t = global.__VIC_SESSION && global.__VIC_SESSION.token;
    if (t) h.Authorization = "Bearer " + t;
    return h;
  };

  /**
   * Client-side permission check (non-authoritative).
   * vicCan("work_item", "approve")
   */
  global.vicCan = function (resource, action) {
    if (!global.vicFlag("phase0.rbac_ui", true)) return true;
    var role = (global.__VIC_SESSION && global.__VIC_SESSION.role) || null;
    if (!role) return false;
    if (role === "admin") return true;
    var matrix = getMatrix();
    var row = matrix[role] || {};
    var actions = row[resource] || [];
    return actions.indexOf(action) !== -1;
  };

  /** Partner work-area gate (Phase 1 types; safe no-op if no profile) */
  global.vicPartnerCanType = function (workItemType) {
    var role = global.__VIC_SESSION && global.__VIC_SESSION.role;
    if (role !== "partner") return true;
    var areas = (global.__VIC_SESSION && global.__VIC_SESSION.workAreas) || {};
    var map = (global.__VIC_RBAC && global.__VIC_RBAC.partnerWorkAreas) || {
      ops: ["document_generate"],
      compliance: ["compliance_submit"],
      campaigns: ["campaign_task", "social_post"],
      package_sales: ["package_sales_task"],
      lead_gen: ["lead_task"]
    };
    var allowed = false;
    Object.keys(map).forEach(function (area) {
      if (areas[area] && map[area].indexOf(workItemType) !== -1) allowed = true;
    });
    return allowed;
  };

  global.vicFlag = function (key, defaultValue) {
    if (defaultValue === undefined) defaultValue = false;
    var flags = global.__VIC_FLAGS || {};
    if (Object.prototype.hasOwnProperty.call(flags, key)) return !!flags[key];
    if (global.__VIC_SESSION && global.__VIC_SESSION.flags &&
        Object.prototype.hasOwnProperty.call(global.__VIC_SESSION.flags, key)) {
      return !!global.__VIC_SESSION.flags[key];
    }
    return defaultValue;
  };

  /**
   * Load effective flags from gateway. Safe if endpoint missing.
   * @param {function} bridgeFn - async (system, action, payload) => result
   */
  global.vicLoadFlags = async function (bridgeFn) {
    if (typeof bridgeFn !== "function") return global.__VIC_FLAGS;
    try {
      var res = await bridgeFn("platform", "platform-get-feature-flags", {});
      if (res && res.success && res.flags) {
        global.__VIC_FLAGS = Object.assign({}, global.__VIC_FLAGS, res.flags);
      } else if (res && res.success && res.data && res.data.flags) {
        global.__VIC_FLAGS = Object.assign({}, global.__VIC_FLAGS, res.data.flags);
      }
    } catch (e) {
      try { console.warn("[vic-phase0] flags load failed", e); } catch (_) {}
    }
    return global.__VIC_FLAGS;
  };

  /** Optional UI audit beacon */
  global.vicAuditBeacon = async function (action, resourceType, resourceId, meta, bridgeFn) {
    if (!global.vicFlag("phase0.audit_beacon", true)) return;
    if (typeof bridgeFn !== "function") return;
    try {
      await bridgeFn("platform", "audit-beacon", {
        action: action,
        resourceType: resourceType || "ui",
        resourceId: resourceId || "",
        meta: meta || {},
        schemaVersion: SCHEMA_VERSION
      });
    } catch (_) {}
  };

  /** Wrap fetch/bridge payloads with schema version */
  global.vicWithSchema = function (payload) {
    payload = payload || {};
    payload.schemaVersion = SCHEMA_VERSION;
    return payload;
  };

  /** Hide elements marked data-vic-can="resource:action" when not permitted */
  global.vicApplyRbacDom = function (root) {
    if (!global.vicFlag("phase0.rbac_ui", true)) return;
    root = root || document;
    var nodes = root.querySelectorAll("[data-vic-can]");
    Array.prototype.forEach.call(nodes, function (el) {
      var spec = (el.getAttribute("data-vic-can") || "").split(":");
      var resource = spec[0];
      var action = spec[1] || "read";
      var ok = global.vicCan(resource, action);
      if (!ok) {
        el.setAttribute("hidden", "hidden");
        el.setAttribute("aria-disabled", "true");
        if (el.tagName === "BUTTON" || el.tagName === "A") {
          el.style.display = "none";
        }
      }
    });
  };

  // Auto-normalize on load if possible
  try {
    global.vicNormalizeSessionFromLegacy({});
  } catch (_) {}

  try {
    if (global.document && global.document.dispatchEvent) {
      global.document.dispatchEvent(
        new CustomEvent("vic:phase0-ready", { detail: { schemaVersion: SCHEMA_VERSION } })
      );
    }
  } catch (_) {}
})(typeof window !== "undefined" ? window : globalThis);
