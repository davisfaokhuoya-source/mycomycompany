/**
 * Phase 5 — Academy helpers
 */
(function (global) {
  "use strict";

  function flag(k, d) {
    return global.vicFlag ? global.vicFlag(k, d !== false) : true;
  }

  global.vicCourseTypeLabel = function (t) {
    t = String(t || "").toLowerCase();
    if (t === "self_paced" || t === "self-paced") return "Self-paced";
    if (t === "scheduled") return "Scheduled";
    return t || "Course";
  };

  global.vicCourseModeLabel = function (m) {
    m = String(m || "").toLowerCase();
    var map = {
      virtual: "Virtual",
      physical: "Physical",
      hybrid: "Hybrid",
      online_only: "Online only"
    };
    return map[m] || m || "—";
  };

  global.vicSessionKindLabel = function (k) {
    return String(k) === "physical" ? "Physical" : "Virtual";
  };

  /**
   * Client-side unlock preview (server is authoritative).
   */
  global.vicPreviewAssessmentUnlock = function (enrolment, course, opts) {
    opts = opts || {};
    if (!enrolment) return { unlock: false, reason: "no enrolment" };
    if (enrolment.assessmentUnlock === true) return { unlock: true, reason: "flagged unlock" };
    if (String(enrolment.status) === "pending_payment") return { unlock: false, reason: "payment pending" };

    var type = String((course && course.courseType) || "self_paced").toLowerCase();
    if (type.indexOf("self") >= 0) {
      var need = (opts.requiredModuleIds || (course && course.requiredModuleIds) || []);
      var done = (enrolment.progress && enrolment.progress.modulesCompleted) || [];
      if (!need.length) return { unlock: !!done.length || opts.allowEmptyModules === true, reason: "self-paced progress" };
      var ok = need.every(function (id) { return done.indexOf(id) >= 0; });
      return { unlock: ok, reason: ok ? "modules complete" : "modules incomplete" };
    }

    if (flag("phase5.attendance_unlock", true) && opts.presentCount != null && opts.requiredSessions != null) {
      var unlocked = opts.presentCount >= opts.requiredSessions;
      return { unlock: unlocked, reason: unlocked ? "attendance met" : "attendance incomplete" };
    }

    return { unlock: false, reason: "awaiting facilitator unlock" };
  };

  global.vicCanStartAssessment = function (enrolment, course, opts) {
    var prev = global.vicPreviewAssessmentUnlock(enrolment, course, opts);
    if (!prev.unlock) return prev;
    var max = (course && course.maxAttempts) || 4;
    var used = (enrolment && enrolment.attemptsUsed) || 0;
    if (used >= max) return { unlock: false, reason: "max attempts reached" };
    return { unlock: true, reason: "ok" };
  };

  global.vicListSessionsHtml = function (sessions) {
    sessions = sessions || [];
    function esc(s) {
      return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    }
    if (!sessions.length) return '<p class="text-muted">No sessions scheduled.</p>';
    return '<ul class="list-unstyled">' + sessions.map(function (s) {
      var when = s.startsAt ? new Date(s.startsAt).toLocaleString() : "TBA";
      var extra = s.kind === "physical"
        ? (s.venue && s.venue.name ? esc(s.venue.name) : "Venue TBA")
        : (s.virtualJoinUrl ? '<a href="' + esc(s.virtualJoinUrl) + '" target="_blank" rel="noopener">Join</a>' : "Link TBA");
      return "<li><strong>" + esc(global.vicSessionKindLabel(s.kind)) + "</strong> · " + esc(when) + " · " + extra + "</li>";
    }).join("") + "</ul>";
  };

  global.__VIC_PHASE5 = {
    modulesOn: function () { return flag("phase5.academy_modules", true); },
    cohortsOn: function () { return flag("phase5.cohorts", true); }
  };

  try {
    if (global.document && global.document.dispatchEvent) {
      global.document.dispatchEvent(new CustomEvent("vic:phase5-ready", {
        detail: { academy: true }
      }));
    }
  } catch (_) {}
})(typeof window !== "undefined" ? window : globalThis);
