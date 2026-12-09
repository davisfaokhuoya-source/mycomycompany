/**
 * The Victorias Ltd — Phase 1 Work system client helpers
 * Requires Phase 0 bootstrap (VIC_SCHEMA_VERSION, vicFlag, vicCan, __VIC_SESSION)
 */
(function (global) {
  "use strict";

  var RULE_PACK = {
    rulePackVersion: "1.0.0",
    alwaysHumanDeliverableTypes: ["appointment", "payment_exception", "legal"],
    alwaysHumanWorkItemTypes: ["appointment"],
    flagFields: ["requireApproval", "humanGate", "needsHuman", "RequireApproval"],
    rules: [
      { id: "appointment_scheduling", reason: "appointment / scheduling", pattern: /appointment|schedul|reschedul|meeting|booking|book a|calendar invite|availability/i },
      { id: "price_exception", reason: "price exception / write-off", pattern: /price exception|pricing exception|special price|price override|price change|negotiat|waive|write-?off|discount request/i },
      { id: "refund", reason: "refund", pattern: /refund|chargeback|reimburse/i },
      { id: "deletion", reason: "deletion", pattern: /delete (my |the )?(client|account|data)|account deletion|erase my data|purge/i },
      { id: "permissions_access", reason: "permissions / access", pattern: /permission|access request|grant access|admin access|credentials|password reset/i },
      { id: "legal", reason: "legal", pattern: /legal|lawyer|attorney|lawsuit|court|contract|\bnda\b|liabilit|subpoena|defamation|regulator/i }
    ],
    emptyDraftIsHuman: true,
    emptyDraftReason: "empty draft",
    defaultWhenNoMatch: {
      email_reply: "auto",
      document_generate: "human",
      social_post: "human",
      other: "human"
    }
  };

  var TRANSITIONS = {
    draft: ["queued", "cancelled"],
    queued: ["in_progress", "blocked", "cancelled"],
    in_progress: ["pending_review", "blocked", "cancelled", "delivering"],
    pending_review: ["approved", "rejected", "in_progress", "blocked"],
    approved: ["delivering", "cancelled"],
    rejected: ["in_progress", "cancelled", "closed"],
    delivering: ["delivered", "blocked", "cancelled"],
    delivered: ["closed"],
    blocked: ["queued", "in_progress", "cancelled"],
    closed: [],
    cancelled: []
  };

  var STATUS_LABEL = {
    draft: "Draft",
    queued: "Queued",
    in_progress: "In progress",
    pending_review: "Pending review",
    approved: "Approved",
    rejected: "Rejected",
    delivering: "Delivering",
    delivered: "Delivered",
    blocked: "Blocked",
    closed: "Closed",
    cancelled: "Cancelled"
  };

  function workEnabled() {
    return global.vicFlag ? global.vicFlag("phase1.work_items", true) : true;
  }

  function policyEngineOn() {
    return global.vicFlag ? global.vicFlag("phase1.policy_engine", true) : true;
  }

  function parsePayload(p) {
    if (!p) return {};
    if (typeof p === "object") return p;
    try { return JSON.parse(p); } catch (_) { return {}; }
  }

  /**
   * Client-side policy preview (mirrors server pack). Not authoritative when policy engine is on.
   */
  global.vicPolicyPreview = function (input) {
    input = input || {};
    var type = input.type || input.workItemType || "other";
    var deliverableType = String(input.deliverableType || "").toLowerCase();
    var title = String(input.title || "");
    var body = String(input.body || "");
    var payload = parsePayload(input.payload || input.Payload);
    var text = (title + " " + body + " " + JSON.stringify(payload)).toLowerCase();

    var reasons = [];
    var i, f, rule;

    for (i = 0; i < RULE_PACK.flagFields.length; i++) {
      f = RULE_PACK.flagFields[i];
      if (payload[f] === true || payload[f] === "TRUE" || input[f] === true || input[f] === "TRUE") {
        reasons.push("flagged by API");
        break;
      }
    }

    if (RULE_PACK.alwaysHumanDeliverableTypes.indexOf(deliverableType) >= 0) {
      reasons.push("deliverable:" + deliverableType);
    }
    if (RULE_PACK.alwaysHumanWorkItemTypes.indexOf(type) >= 0) {
      reasons.push("type:" + type);
    }

    if (RULE_PACK.emptyDraftIsHuman && /email/.test(deliverableType + type) && !String(payload.body || body || "").trim()) {
      reasons.push(RULE_PACK.emptyDraftReason);
    }

    for (i = 0; i < RULE_PACK.rules.length; i++) {
      rule = RULE_PACK.rules[i];
      if (rule.pattern.test(text)) {
        reasons.push(rule.reason);
        break;
      }
    }

    var approvalPolicy;
    if (reasons.length) approvalPolicy = "human";
    else approvalPolicy = RULE_PACK.defaultWhenNoMatch[type] || RULE_PACK.defaultWhenNoMatch.other || "human";

    return {
      approvalPolicy: approvalPolicy,
      autoEligible: approvalPolicy === "auto" && reasons.length === 0,
      humanReasons: reasons,
      rulePackVersion: RULE_PACK.rulePackVersion,
      evaluatedAt: new Date().toISOString(),
      authoritative: false
    };
  };

  /** Back-compat: same idea as legacy vicNeedsHuman — returns reason string or "" */
  global.vicNeedsHuman = function (a) {
    a = a || {};
    var prev = global.vicPolicyPreview({
      type: /email/i.test(String(a.DeliverableType || a.deliverableType || "")) ? "email_reply" : "document_generate",
      deliverableType: a.DeliverableType || a.deliverableType,
      title: a.Title || a.title,
      payload: a.Payload || a.payload,
      RequireApproval: a.RequireApproval
    });
    return prev.humanReasons[0] || "";
  };

  global.vicCanTransition = function (fromStatus, toStatus) {
    var list = TRANSITIONS[fromStatus] || [];
    return list.indexOf(toStatus) >= 0;
  };

  global.vicStatusLabel = function (status) {
    return STATUS_LABEL[status] || status;
  };

  global.vicMapLegacyApprovalStatus = function (legacy) {
    var s = String(legacy || "").toLowerCase();
    if (s.indexOf("pending") >= 0) return "pending_review";
    if (s.indexOf("approve") >= 0) return "approved";
    if (s.indexOf("reject") >= 0) return "rejected";
    return "pending_review";
  };

  global.vicNormalizeLegacyApproval = function (row) {
    row = row || {};
    var id = row.ApprovalID || row.approvalId || row.id || "";
    var deliverable = row.DeliverableType || row.deliverableType || "";
    var type = /email/i.test(String(deliverable)) ? "email_reply" : "document_generate";
    var status = global.vicMapLegacyApprovalStatus(row.Status || row.status);
    var preview = global.vicPolicyPreview({
      type: type,
      deliverableType: deliverable,
      title: row.Title || row.title,
      payload: row.Payload || row.payload,
      RequireApproval: row.RequireApproval
    });
    return {
      workItemId: id ? "wi_legacy_" + id : null,
      legacyApprovalId: id || null,
      type: type,
      title: row.Title || row.title || "",
      status: status,
      owner: { ownerType: "system", ownerId: null },
      approvalPolicy: preview.approvalPolicy,
      humanGateReasons: preview.humanReasons,
      clientPartyId: row.ClientID || row.clientId || null,
      deliverableType: deliverable,
      createdAt: row.CreatedAt || row.createdAt || null,
      payload: parsePayload(row.Payload || row.payload)
    };
  };

  /**
   * Fetch staff queue via bridge; falls back to empty if flag off or API missing.
   */
  global.vicFetchStaffQueue = async function (bridgeFn, filters) {
    if (!workEnabled()) return { success: false, message: "phase1.work_items off", data: [] };
    filters = filters || {};
    try {
      var res = await bridgeFn("work", "staff-my-queue", global.vicWithSchema ? global.vicWithSchema(filters) : filters);
      if (res && res.success) return res;
      // fallback list
      res = await bridgeFn("work", "work-item-list", global.vicWithSchema ? global.vicWithSchema(Object.assign({
        status: ["queued", "in_progress", "pending_review", "blocked", "approved", "delivering"]
      }, filters)) : filters);
      return res;
    } catch (e) {
      return { success: false, message: String(e && e.message || e), data: [] };
    }
  };

  global.vicDecideApproval = async function (bridgeFn, opts) {
    opts = opts || {};
    var key = opts.idempotencyKey || ("dec_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8));
    var payload = global.vicWithSchema ? global.vicWithSchema({
      approvalId: opts.approvalId,
      workItemId: opts.workItemId,
      legacyApprovalId: opts.legacyApprovalId,
      decision: opts.decision,
      notes: opts.notes || "",
      reviewedBy: opts.reviewedBy || (global.__VIC_SESSION && global.__VIC_SESSION.userId) || "staff",
      idempotencyKey: key
    }) : opts;
    try {
      var res = await bridgeFn("work", "approval-decide", payload);
      if (res && res.success) return res;
      // legacy fallback
      return await bridgeFn("agent", "agent-approve-and-send", {
        approvalId: opts.legacyApprovalId || opts.approvalId,
        decision: opts.decision,
        reviewedBy: payload.reviewedBy,
        reviewNotes: opts.notes
      });
    } catch (e) {
      return { success: false, message: String(e && e.message || e) };
    }
  };

  /** Render simple queue table HTML (escape minimal) */
  global.vicRenderQueueRows = function (items) {
    items = items || [];
    function esc(s) {
      return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
    }
    if (!items.length) {
      return '<tr><td colspan="6" class="text-slate-500 p-3">No items in queue</td></tr>';
    }
    return items.map(function (w) {
      var policy = (w.humanGateReasons && w.humanGateReasons.length)
        ? ("Human: " + w.humanGateReasons[0])
        : (w.approvalPolicy || "—");
      return "<tr data-wi=\"" + esc(w.workItemId) + "\">" +
        "<td>" + esc(w.workItemId) + "</td>" +
        "<td>" + esc(w.type) + "</td>" +
        "<td>" + esc(w.title) + "</td>" +
        "<td>" + esc(global.vicStatusLabel(w.status)) + "</td>" +
        "<td>" + esc((w.owner && (w.owner.ownerType + (w.owner.ownerId ? ":" + w.owner.ownerId : ""))) || "—") + "</td>" +
        "<td>" + esc(policy) + "</td></tr>";
    }).join("");
  };

  global.__VIC_PHASE1 = {
    rulePackVersion: RULE_PACK.rulePackVersion,
    transitions: TRANSITIONS,
    workEnabled: workEnabled,
    policyEngineOn: policyEngineOn
  };

  try {
    if (global.document && global.document.dispatchEvent) {
      global.document.dispatchEvent(new CustomEvent("vic:phase1-ready", {
        detail: { rulePackVersion: RULE_PACK.rulePackVersion }
      }));
    }
  } catch (_) {}
})(typeof window !== "undefined" ? window : globalThis);
