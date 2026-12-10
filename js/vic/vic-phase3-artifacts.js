/**
 * Phase 3 — Artifacts & AI client helpers
 */
(function (global) {
  "use strict";

  var FORMATS = ["docx", "pdf", "pptx", "md", "html"];

  var TEMPLATE_DEFAULTS = {
    nda_standard: { allowedFormats: ["docx", "pdf"], defaultFormats: ["docx", "pdf"], aiRoute: "doc_quality" },
    proposal_ops: { allowedFormats: ["docx", "pdf", "pptx"], defaultFormats: ["docx", "pdf"], aiRoute: "doc_quality" },
    monthly_report: { allowedFormats: ["docx", "pdf", "pptx"], defaultFormats: ["pdf", "pptx"], aiRoute: "doc_quality" },
    pitch_deck: { allowedFormats: ["pptx", "pdf"], defaultFormats: ["pptx"], aiRoute: "campaign_copy" },
    email_reply_body: { allowedFormats: ["md", "html"], defaultFormats: ["md"], aiRoute: "reply_fast" }
  };

  var ROUTES = [
    { routeId: "reply_fast", label: "Fast reply", hint: "DeepSeek primary when configured" },
    { routeId: "classify", label: "Classify", hint: "Triage / tags" },
    { routeId: "outline", label: "Outline", hint: "Before long doc" },
    { routeId: "doc_quality", label: "Document quality", hint: "Long-form" },
    { routeId: "campaign_copy", label: "Campaign copy", hint: "Social / ads" },
    { routeId: "training_draft", label: "Training draft", hint: "Academy materials" }
  ];

  function artOn() {
    return global.vicFlag ? global.vicFlag("phase3.artifacts", true) : true;
  }

  function multiFormatOn() {
    return global.vicFlag ? global.vicFlag("phase3.multi_format", true) : true;
  }

  global.vicTemplateMeta = function (catalogKey) {
    return TEMPLATE_DEFAULTS[catalogKey] || {
      allowedFormats: ["docx", "pdf"],
      defaultFormats: ["docx"],
      aiRoute: "doc_quality"
    };
  };

  global.vicNormalizeFormats = function (requested, catalogKey) {
    var meta = global.vicTemplateMeta(catalogKey);
    var allowed = meta.allowedFormats || ["docx", "pdf"];
    var req = Array.isArray(requested) && requested.length ? requested : (meta.defaultFormats || ["docx"]);
    var out = [];
    req.forEach(function (f) {
      f = String(f).toLowerCase();
      if (allowed.indexOf(f) >= 0 && out.indexOf(f) < 0) out.push(f);
    });
    if (!out.length) out = (meta.defaultFormats || ["docx"]).filter(function (f) {
      return allowed.indexOf(f) >= 0;
    });
    return out;
  };

  global.vicValidateFormats = function (formats, catalogKey) {
    var meta = global.vicTemplateMeta(catalogKey);
    var allowed = meta.allowedFormats || [];
    var bad = (formats || []).filter(function (f) {
      return allowed.indexOf(String(f).toLowerCase()) < 0;
    });
    if (bad.length) {
      return { ok: false, message: "Format not allowed: " + bad.join(", ") + ". Allowed: " + allowed.join(", ") };
    }
    if (!formats || !formats.length) {
      return { ok: false, message: "Select at least one output format (DOCX / PDF / PPTX)." };
    }
    return { ok: true, formats: global.vicNormalizeFormats(formats, catalogKey) };
  };

  /** Build checkbox group HTML for format picker */
  global.vicFormatPickerHtml = function (catalogKey, namePrefix) {
    namePrefix = namePrefix || "vicFmt";
    var meta = global.vicTemplateMeta(catalogKey);
    var allowed = meta.allowedFormats || ["docx", "pdf"];
    var defaults = meta.defaultFormats || [];
    return allowed.map(function (f) {
      var checked = defaults.indexOf(f) >= 0 ? " checked" : "";
      return '<label class="vic-fmt-opt" style="margin-right:10px;font-size:12px;">' +
        '<input type="checkbox" name="' + namePrefix + '" value="' + f + '"' + checked + "> " +
        f.toUpperCase() + "</label>";
    }).join("");
  };

  global.vicReadFormatPicker = function (root, namePrefix) {
    namePrefix = namePrefix || "vicFmt";
    root = root || document;
    var nodes = root.querySelectorAll('input[name="' + namePrefix + '"]:checked');
    return Array.prototype.map.call(nodes, function (n) { return n.value; });
  };

  global.vicGenerateArtifact = async function (bridgeFn, body) {
    body = body || {};
    if (!artOn()) {
      return { success: false, message: "phase3.artifacts disabled", code: "FLAG_OFF" };
    }
    if (multiFormatOn()) {
      var v = global.vicValidateFormats(body.formats, body.catalogKey || body.templateId);
      if (!v.ok) return { success: false, message: v.message, code: "FORMAT_NOT_ALLOWED" };
      body.formats = v.formats;
    }
    if (global.vicWithSchema) body = global.vicWithSchema(body);
    try {
      return await bridgeFn("artifact", "artifact-generate", body);
    } catch (e) {
      return { success: false, message: String(e && e.message || e) };
    }
  };

  global.vicRecreateArtifact = async function (bridgeFn, body) {
    body = body || {};
    if (global.vicWithSchema) body = global.vicWithSchema(body);
    return bridgeFn("artifact", "artifact-recreate", body);
  };

  global.vicListAiRoutes = function () {
    return ROUTES.slice();
  };

  global.vicArtifactVersionLabel = function (art) {
    if (!art) return "—";
    var ver = art.version != null ? ("v" + art.version) : "";
    var fmts = (art.formats || []).map(function (x) {
      return typeof x === "string" ? x : x.format;
    }).join("+");
    return (ver + " " + fmts).trim();
  };

  /** Inject format picker before generate submit if modal has data-catalog-key */
  global.vicEnsureFormatPickerIn = function (container, catalogKey) {
    if (!container || !multiFormatOn()) return;
    var host = container.querySelector("[data-vic-format-picker]") || container;
    if (host.getAttribute && host.getAttribute("data-vic-fmt-ready")) return;
    var wrap = document.createElement("div");
    wrap.className = "vic-format-picker";
    wrap.style.cssText = "margin:8px 0;padding:8px;border:1px solid #334155;border-radius:8px;";
    wrap.innerHTML = '<div style="font-size:11px;color:#94a3b8;margin-bottom:6px;">Output formats</div>' +
      global.vicFormatPickerHtml(catalogKey || "proposal_ops", "vicFmt");
    host.insertBefore(wrap, host.firstChild);
    if (host.setAttribute) host.setAttribute("data-vic-fmt-ready", "1");
  };

  global.__VIC_PHASE3 = {
    artOn: artOn,
    multiFormatOn: multiFormatOn,
    formats: FORMATS
  };

  try {
    if (global.document && global.document.dispatchEvent) {
      global.document.dispatchEvent(new CustomEvent("vic:phase3-ready", {
        detail: { multiFormat: multiFormatOn() }
      }));
    }
  } catch (_) {}
})(typeof window !== "undefined" ? window : globalThis);
