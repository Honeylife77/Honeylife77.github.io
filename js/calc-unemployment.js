(function () {
  "use strict";
  var K = window.Kr, UI = window.UI;
  var form = document.getElementById("unemp-form");
  if (!form) return;

  var grossEl = document.getElementById("gross3");
  UI.attachThousands(grossEl);

  function calc() {
    var gross = K.num(grossEl.value);
    UI.markInvalid("f-gross", !(gross > 0));
    if (!(gross > 0)) return;

    var r = K.unemployment({
      exitDate: UI.inputVal("exit"),
      age: K.num(UI.inputVal("age")),
      insuredYears: K.num(UI.inputVal("years")),
      insuredMonths: K.num(UI.inputVal("months")),
      gross3: gross,
      dailyHours: K.num(UI.inputVal("hours")),
      disabled: UI.checked("disabled")
    });

    document.getElementById("out-daily").innerHTML = K.fmt(r.daily) + '<span class="won">원</span>';
    var is2026 = r.policy.dailyCap === K.CONST.uiDailyCap2026;
    UI.setText("out-sub", (is2026 ? "2026년 이직 기준" : "2025년 이직 기준(종전 규정)") + " · " + r.applies + " 적용");

    UI.setText("out-days", r.benefitDays + "일");
    UI.setText("out-total", K.fmt(r.total) + "원");
    UI.setText("out-month", K.fmt(r.monthly30) + "원");
    UI.setText("out-apply", r.applies);

    UI.setText("out-window", r.windowDays + "일");
    UI.setText("out-avg", K.fmt(r.baseDaily) + "원");
    UI.setText("out-base", K.fmt(r.cappedBase) + "원");
    UI.setText("out-rate60", K.fmt(r.rate60) + "원");
    UI.setText("out-lower", K.fmt(r.lower) + "원");
    UI.setText("out-cap", K.fmt(r.dailyCap) + "원");
    UI.setText("out-daily2", K.fmt(r.daily) + "원");
  }

  var timer;
  function schedule() { clearTimeout(timer); timer = setTimeout(calc, 180); }

  form.addEventListener("submit", function (e) { e.preventDefault(); calc(); });
  form.addEventListener("input", schedule);
  form.addEventListener("change", schedule);
  form.addEventListener("reset", function () { setTimeout(calc, 0); });
  calc();
})();
