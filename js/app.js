/* =============================================================
   생활금융 계산기 — 공통 UI 스크립트
   ============================================================= */
(function () {
  "use strict";

  /* ----- 모바일 내비게이션 ----- */
  var toggle = document.querySelector(".nav-toggle");
  var mobileNav = document.getElementById("mobile-nav");
  if (toggle && mobileNav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      mobileNav.classList.toggle("open", !open);
    });
    mobileNav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        toggle.setAttribute("aria-expanded", "false");
        mobileNav.classList.remove("open");
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        toggle.setAttribute("aria-expanded", "false");
        mobileNav.classList.remove("open");
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 860) {
        toggle.setAttribute("aria-expanded", "false");
        mobileNav.classList.remove("open");
      }
    });
  }

  /* ----- 계산기 드롭다운: 바깥 클릭 시 닫기 ----- */
  var dropdowns = document.querySelectorAll("details.dropdown");
  document.addEventListener("click", function (e) {
    dropdowns.forEach(function (d) {
      if (d.open && !d.contains(e.target)) d.open = false;
    });
  });

  /* ----- 공통 헬퍼 ----- */
  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
    return el;
  }
  function flash(el) {
    if (!el) return;
    el.classList.remove("is-flash");
    void el.offsetWidth;
    el.classList.add("is-flash");
    setTimeout(function () { el.classList.remove("is-flash"); }, 700);
  }
  function markInvalid(fieldId, on) {
    var f = document.getElementById(fieldId);
    if (f && f.closest(".field")) f.closest(".field").classList.toggle("invalid", !!on);
  }
  function inputVal(id) {
    var el = document.getElementById(id);
    return el ? el.value : "";
  }
  function checked(id) {
    var el = document.getElementById(id);
    return !!(el && el.checked);
  }
  function radioVal(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : "";
  }

  /* ----- 금액 입력: 실시간 콤마 포맷 (커서 위치 유지) ----- */
  function attachThousands(input) {
    if (!input || input.dataset.thousands === "1") return;
    input.dataset.thousands = "1";
    function format() {
      var caret = input.selectionStart === null ? input.value.length : input.selectionStart;
      var rightDigits = input.value.slice(caret).replace(/\D/g, "").length;
      var raw = input.value.replace(/\D/g, "").slice(0, 15);
      if (raw === "") { input.value = ""; return; }
      var out = String(parseInt(raw, 10)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      input.value = out;
      var pos = out.length, seen = 0;
      if (rightDigits > 0) {
        for (var i = out.length - 1; i >= 0; i--) {
          if (/\d/.test(out.charAt(i))) seen++;
          if (seen === rightDigits) { pos = i; break; }
        }
      }
      try { input.setSelectionRange(pos, pos); } catch (e) { /* noop */ }
    }
    input.addEventListener("input", format);
    input.addEventListener("blur", format);
  }

  window.UI = {
    setText: setText,
    flash: flash,
    markInvalid: markInvalid,
    inputVal: inputVal,
    checked: checked,
    radioVal: radioVal,
    attachThousands: attachThousands
  };

  /* ----- 푸터 연도 ----- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ----- FAQ: 한 번에 하나만 열기(선택) ----- */
  document.querySelectorAll(".faq").forEach(function (group) {
    group.addEventListener("toggle", function (e) {
      if (!e.target.open) return;
      group.querySelectorAll("details[open]").forEach(function (d) {
        if (d !== e.target) d.open = false;
      });
    }, true);
  });
})();
