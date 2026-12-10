/**
 * Phase 2 — Billing helpers (SKU catalog, region, PaymentIntent create, flags)
 * Requires Phase 0 bootstrap.
 */
(function (global) {
  "use strict";

  var CATALOG = {
    catalogVersion: "1.0.0",
    skus: [
      { skuId: "sku_ops_lite", code: "ops_lite", name: "Ops Lite", family: "ops",
        prices: { local: { amountMinor: 15000000, currency: "NGN" }, offshore: { amountMinor: 9900, currency: "USD" } },
        featureFlagKey: "sku.ops_lite" },
      { skuId: "sku_ops_grow", code: "ops_grow", name: "Ops Grow", family: "ops",
        prices: { local: { amountMinor: 28000000, currency: "NGN" }, offshore: { amountMinor: 19900, currency: "USD" } },
        featureFlagKey: "sku.ops_grow" },
      { skuId: "sku_ops_firm", code: "ops_firm", name: "Ops Firm", family: "ops",
        prices: { local: { amountMinor: 45000000, currency: "NGN" }, offshore: { amountMinor: 34900, currency: "USD" } },
        featureFlagKey: "sku.ops_firm" },
      { skuId: "sku_digital_start", code: "digital_start", name: "Digital Start", family: "digital",
        prices: { local: { amountMinor: 12000000, currency: "NGN" }, offshore: { amountMinor: 7900, currency: "USD" } },
        featureFlagKey: "sku.digital_start" },
      { skuId: "sku_digital_steady", code: "digital_steady", name: "Digital Steady", family: "digital",
        prices: { local: { amountMinor: 22000000, currency: "NGN" }, offshore: { amountMinor: 14900, currency: "USD" } },
        featureFlagKey: "sku.digital_steady" },
      { skuId: "sku_digital_push", code: "digital_push", name: "Digital Push", family: "digital",
        prices: { local: { amountMinor: 38000000, currency: "NGN" }, offshore: { amountMinor: 27900, currency: "USD" } },
        featureFlagKey: "sku.digital_push" }
    ],
    aliases: {
      ops_lite: "sku_ops_lite", ops_grow: "sku_ops_grow", ops_firm: "sku_ops_firm",
      digital_start: "sku_digital_start", digital_steady: "sku_digital_steady", digital_push: "sku_digital_push",
      starter_ops: "sku_ops_lite", growth_ops: "sku_ops_grow", enterprise_ops: "sku_ops_firm",
      digital_launch: "sku_digital_start", digital_accelerate: "sku_digital_steady", digital_scale: "sku_digital_push"
    }
  };

  function billingOn() {
    return global.vicFlag ? global.vicFlag("phase2.payment_intent", true) : true;
  }

  function skuSourceOn() {
    return global.vicFlag ? global.vicFlag("phase2.sku_source_of_truth", true) : true;
  }

  global.vicIsLocalRegion = function (country) {
    return String(country || "").trim().toLowerCase() === "nigeria";
  };

  global.vicResolveSku = function (codeOrId) {
    var key = String(codeOrId || "").trim();
    if (!key) return null;
    if (CATALOG.aliases[key]) key = CATALOG.aliases[key];
    var i, s;
    for (i = 0; i < CATALOG.skus.length; i++) {
      s = CATALOG.skus[i];
      if (s.skuId === key || s.code === key) return s;
    }
    return null;
  };

  global.vicSkuAvailable = function (codeOrId) {
    var s = global.vicResolveSku(codeOrId);
    if (!s) return false;
    if (global.vicFlag && s.featureFlagKey && global.vicFlag(s.featureFlagKey, true) === false) return false;
    return true;
  };

  global.vicSkuUnitPrice = function (codeOrId, country) {
    var s = global.vicResolveSku(codeOrId);
    if (!s) return null;
    var local = global.vicIsLocalRegion(country);
    return local ? s.prices.local : s.prices.offshore;
  };

  global.vicFormatMinor = function (amountMinor, currency) {
    var n = Math.round(Number(amountMinor) || 0);
    var major = n / 100;
    if (String(currency).toUpperCase() === "NGN") {
      return "₦" + major.toLocaleString("en-NG", { maximumFractionDigits: 0 });
    }
    return "$" + major.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  };

  global.vicFormatSkuBoth = function (codeOrId) {
    var s = global.vicResolveSku(codeOrId);
    if (!s) return "—";
    return global.vicFormatMinor(s.prices.local.amountMinor, "NGN") + " · " +
      global.vicFormatMinor(s.prices.offshore.amountMinor, "USD") + "/mo";
  };

  /**
   * Build package line totals from ops/digital codes + months + country.
   */
  global.vicQuotePackage = function (opts) {
    opts = opts || {};
    var months = Math.max(1, Number(opts.months) || 1);
    var country = opts.country || "Nigeria";
    var local = global.vicIsLocalRegion(country);
    var lines = [];
    var subMinor = 0;
    var currency = local ? "NGN" : "USD";

    function addCode(code) {
      if (!code) return;
      if (!global.vicSkuAvailable(code)) {
        lines.push({ code: code, error: "unavailable" });
        return;
      }
      var unit = global.vicSkuUnitPrice(code, country);
      if (!unit) return;
      var lineMinor = unit.amountMinor * months;
      subMinor += lineMinor;
      lines.push({
        code: code,
        skuId: (global.vicResolveSku(code) || {}).skuId,
        unitMinor: unit.amountMinor,
        months: months,
        lineMinor: lineMinor,
        currency: unit.currency
      });
    }
    addCode(opts.opsTier || opts.ops);
    addCode(opts.digitalTier || opts.digital);

    var discountPercent = Number(opts.discountPercent);
    if (isNaN(discountPercent)) discountPercent = 0;
    var discountMinor = Math.round(subMinor * (discountPercent / 100));
    var totalMinor = subMinor - discountMinor;

    return {
      region: local ? "local" : "offshore",
      currency: currency,
      months: months,
      lines: lines,
      subtotalMinor: subMinor,
      discountMinor: discountMinor,
      discountPercent: discountPercent,
      totalMinor: totalMinor
    };
  };

  global.vicCreatePaymentIntent = async function (bridgeFn, body) {
    body = body || {};
    if (!body.idempotencyKey) {
      body.idempotencyKey = "pay_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
    }
    if (global.vicWithSchema) body = global.vicWithSchema(body);

    if (!billingOn()) {
      return { success: false, message: "phase2.payment_intent disabled", code: "FLAG_OFF" };
    }

    try {
      var res = await bridgeFn("billing", "payment-intent-create", body);
      if (res && res.success) return res;
      // legacy: some gateways return paymentLink on agent actions
      return res || { success: false, message: "No response" };
    } catch (e) {
      return { success: false, message: String(e && e.message || e) };
    }
  };

  global.vicRetryPaymentFallback = async function (bridgeFn, paymentIntentId) {
    var payload = global.vicWithSchema
      ? global.vicWithSchema({ paymentIntentId: paymentIntentId })
      : { paymentIntentId: paymentIntentId };
    return bridgeFn("billing", "payment-intent-retry-fallback", payload);
  };

  /** Guard client purchase paths — aligns with existing clientGuardPurchase idea */
  global.vicGuardSkuPurchase = function (codeOrId, surface) {
    surface = surface || "purchase";
    if (surface === "renew" && global.vicFlag && !global.vicFlag("billing.renew", true)) {
      return { ok: false, message: "Subscription renewals are not currently available." };
    }
    if (surface === "purchaseAddon" && global.vicFlag && !global.vicFlag("billing.purchaseAddon", true)) {
      return { ok: false, message: "Add-on purchases are not currently available." };
    }
    if (codeOrId && !global.vicSkuAvailable(codeOrId)) {
      return { ok: false, message: "This service is not currently available (" + codeOrId + ")." };
    }
    return { ok: true };
  };

  global.vicGetSkuCatalog = function () {
    return CATALOG;
  };

  /**
   * Sync interest form select labels from catalog when sku source flag on.
   */
  global.vicApplySkuCatalogToInterestForm = function (formRoot) {
    if (!skuSourceOn()) return;
    formRoot = formRoot || document;
    var ops = formRoot.querySelector("#opsTier") || formRoot.querySelector('[name="opsTier"]');
    var dig = formRoot.querySelector("#digitalTier") || formRoot.querySelector('[name="digitalTier"]');
    function relabel(sel) {
      if (!sel) return;
      Array.prototype.forEach.call(sel.options || [], function (opt) {
        if (!opt.value) return;
        var s = global.vicResolveSku(opt.value);
        if (!s) return;
        opt.textContent = s.name + " — " + global.vicFormatSkuBoth(s.code);
        if (!global.vicSkuAvailable(s.code)) {
          opt.disabled = true;
          if (opt.textContent.indexOf("unavailable") < 0) opt.textContent += " (unavailable)";
        }
      });
    }
    relabel(ops);
    relabel(dig);
  };

  global.__VIC_PHASE2 = {
    catalogVersion: CATALOG.catalogVersion,
    billingOn: billingOn,
    skuSourceOn: skuSourceOn
  };

  try {
    if (global.document && global.document.dispatchEvent) {
      global.document.dispatchEvent(new CustomEvent("vic:phase2-ready", {
        detail: { catalogVersion: CATALOG.catalogVersion }
      }));
    }
  } catch (_) {}
})(typeof window !== "undefined" ? window : globalThis);
