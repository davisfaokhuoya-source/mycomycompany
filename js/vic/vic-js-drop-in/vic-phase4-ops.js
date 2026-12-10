/**
 * Phase 4 — Multi-actor ops helpers (campaigns, leads, tickets)
 */
(function (global) {
  "use strict";

  var LEAD_STAGES = ["new", "contacted", "qualified", "proposal", "won", "lost"];

  var LEAD_TRANSITIONS = {
    new: ["contacted", "lost"],
    contacted: ["qualified", "lost"],
    qualified: ["proposal", "lost"],
    proposal: ["won", "lost"],
    won: [],
    lost: []
  };

  var CAMPAIGN_STATUSES = ["draft", "active", "paused", "completed", "cancelled"];

  var CHILD_TYPES = ["campaign_task", "social_post", "email_reply", "lead_task"];

  function flag(k, d) {
    return global.vicFlag ? global.vicFlag(k, d !== false) : true;
  }

  global.vicLeadStages = function () {
    return LEAD_STAGES.slice();
  };

  global.vicCanLeadTransition = function (from, to) {
    var list = LEAD_TRANSITIONS[from] || [];
    return list.indexOf(to) >= 0;
  };

  global.vicCampaignStatuses = function () {
    return CAMPAIGN_STATUSES.slice();
  };

  global.vicCampaignChildTypes = function () {
    return CHILD_TYPES.slice();
  };

  global.vicOwnerLabel = function (owner) {
    if (!owner) return "Unassigned";
    var t = owner.ownerType || owner.type || "";
    var id = owner.ownerId || owner.id || "";
    if (!t && !id) return "Unassigned";
    return t + (id ? " · " + id : "");
  };

  global.vicCampaignNeedsOwner = function (c) {
    if (!c) return true;
    if (String(c.status) !== "active") return false;
    var o = c.owner || {};
    return !(o.ownerType && (o.ownerId || o.ownerType === "ai"));
  };

  global.vicPartnerCanCampaigns = function () {
    var s = global.__VIC_SESSION || {};
    if (s.role === "admin" || s.role === "staff") return true;
    if (s.role !== "partner") return false;
    var wa = s.workAreas || {};
    return !!(wa.campaigns || wa.sales);
  };

  global.vicCreateCampaign = async function (bridgeFn, body) {
    if (!flag("phase4.campaigns", true)) {
      return { success: false, message: "phase4.campaigns off", code: "FLAG_OFF" };
    }
    body = body || {};
    if (!body.owner) {
      var sess = global.__VIC_SESSION || {};
      body.owner = {
        ownerType: sess.role === "partner" ? "partner" : sess.role === "admin" ? "admin" : "staff",
        ownerId: sess.userId || null
      };
    }
    if (global.vicWithSchema) body = global.vicWithSchema(body);
    return bridgeFn("ops", "campaign-create", body);
  };

  global.vicListCampaigns = async function (bridgeFn, filters) {
    filters = global.vicWithSchema ? global.vicWithSchema(filters || {}) : (filters || {});
    return bridgeFn("ops", "campaign-list", filters);
  };

  global.vicTransitionLead = async function (bridgeFn, leadId, toStage) {
    if (!flag("phase4.leads", true)) {
      return { success: false, message: "phase4.leads off" };
    }
    var payload = global.vicWithSchema
      ? global.vicWithSchema({ leadId: leadId, toStage: toStage })
      : { leadId: leadId, toStage: toStage };
    return bridgeFn("ops", "lead-transition", payload);
  };

  global.vicCreateTicket = async function (bridgeFn, body) {
    if (!flag("phase4.tickets", true)) {
      return { success: false, message: "phase4.tickets off" };
    }
    body = global.vicWithSchema ? global.vicWithSchema(body || {}) : (body || {});
    return bridgeFn("ops", "ticket-create", body);
  };

  global.vicRenderCampaignRows = function (items) {
    items = items || [];
    function esc(s) {
      return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    }
    if (!items.length) {
      return '<tr><td colspan="5" class="p-3 text-slate-500">No campaigns</td></tr>';
    }
    return items.map(function (c) {
      var warn = global.vicCampaignNeedsOwner(c) ? " ⚠ unowned" : "";
      return "<tr data-cmp=\"" + esc(c.campaignId) + "\">" +
        "<td>" + esc(c.name) + warn + "</td>" +
        "<td>" + esc(c.channel) + "</td>" +
        "<td>" + esc(c.status) + "</td>" +
        "<td>" + esc(global.vicOwnerLabel(c.owner)) + "</td>" +
        "<td>" + esc((c.metrics && c.metrics.sent) || 0) + " sent</td></tr>";
    }).join("");
  };

  global.__VIC_PHASE4 = {
    leadStages: LEAD_STAGES,
    childTypes: CHILD_TYPES
  };

  try {
    if (global.document && global.document.dispatchEvent) {
      global.document.dispatchEvent(new CustomEvent("vic:phase4-ready", {
        detail: { campaigns: flag("phase4.campaigns", true) }
      }));
    }
  } catch (_) {}
})(typeof window !== "undefined" ? window : globalThis);
