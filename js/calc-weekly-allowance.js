(function () {
  "use strict";
  var K = window.Kr, UI = window.UI;
  var form = document.getElementById("wk-form");
  if (!form) return;

  var wageEl = document.getElementById("wage");
  wageEl.addEventListener("focus", function () { wageEl.value = wageEl.value.replace(/,/g, ""); });
  wageEl.addEventListener("blur", function () { wageEl.value = wageEl.value.trim() === "" ? "" : K.fmt(K.num(wageEl.value)); });

  function calc() {
    var wage = K.num(wageEl.value);
    UI.markInvalid("f-wage", !(wage > 0));
    if (!(wage > 0)) return;

    var hours = K.num(document.getElementById("hours").value) || 0;
    var days = K.num(document.getElementById("days").value) || 0;
    var weeks = Math.max(1, K.num(document.getElementById("weeks").value) || 1);
    var ot = K.num(document.getElementById("overtime").value);
    var over5 = UI.checked("over5");
    var withInsurance = UI.checked("insurance");

    var weekHours = hours * days;
    var holidayHours = weekHours >= 15 ? Math.min(8, weekHours / 40 * 8) : 0;
    var basePay = Math.floor(weekHours * wage);
    var holidayPay = Math.floor(holidayHours * wage);
    var otPay = Math.floor(ot * wage * (over5 ? 1.5 : 1));
    var weekTotal = basePay + holidayPay + otPay;
    var month = Math.round(weekTotal * 4.345);
    var period = weekTotal * weeks;

    document.getElementById("out-week").innerHTML = K.fmt(weekTotal) + '<span class="won">원</span>';
    UI.setText("out-sub", holidayHours > 0
      ? "주 " + weekHours + "시간 · 주휴 " + (Math.round(holidayHours * 10) / 10) + "시간 포함"
      : "주 " + weekHours + "시간 · 주 15시간 미만이라 주휴수당 없음");

    UI.setText("out-holidayh", (Math.round(holidayHours * 10) / 10) + "시간");
    UI.setText("out-holiday", K.fmt(holidayPay) + "원");
    UI.setText("out-month", K.fmt(month) + "원");
    UI.setText("out-total", K.fmt(period) + "원");

    UI.setText("out-weekhours", weekHours + "시간");
    UI.setText("out-basepay", K.fmt(basePay) + "원");
    UI.setText("out-holiday2", K.fmt(holidayPay) + "원");
    UI.setText("out-overtime", K.fmt(otPay) + "원");
    UI.setText("out-weektotal", K.fmt(weekTotal) + "원");

    UI.setText("out-month2", K.fmt(month) + "원");

    if (withInsurance && weekHours >= 15) {
      var net = K.netSalary({ monthlyGross: month, nonTaxable: 0, dependents: 0, children: 0 });
      UI.setText("out-ins", K.fmt(net.insurance.total) + "원");
      UI.setText("out-tax", K.fmt(net.tax.monthlyTotal) + "원");
      UI.setText("out-net", K.fmt(net.net) + "원");
      UI.setText("out-note", "주 15시간 이상 · 월 환산 " + K.fmt(month) + "원 기준 4대보험과 소득세를 적용했습니다.");
    } else {
      UI.setText("out-ins", "-");
      UI.setText("out-tax", "-");
      UI.setText("out-net", K.fmt(month) + "원");
      UI.setText("out-note", weekHours < 15
        ? "주 15시간 미만이라 4대보험 가입 대상이 아닙니다(고용보험 등 일부 예외)."
        : "4대보험 공제를 계산하려면 위 항목을 체크해 주세요.");
    }

    var warn = document.getElementById("minwage-warn");
    if (wage < K.CONST.minWage) {
      warn.style.display = "flex";
      UI.setText("minwage-text", "입력한 시급 " + K.fmt(wage) + "원은 2026년 최저임금 10,320원보다 " + K.fmt(K.CONST.minWage - wage) + "원 낮습니다. 수습 감액(90%)을 적용해도 9,288원 이상이어야 합니다.");
    } else {
      warn.style.display = "none";
    }
  }

  var timer;
  function schedule() { clearTimeout(timer); timer = setTimeout(calc, 180); }

  form.addEventListener("submit", function (e) { e.preventDefault(); calc(); });
  form.addEventListener("input", schedule);
  form.addEventListener("change", schedule);
  form.addEventListener("reset", function () { setTimeout(calc, 0); });
  calc();
})();
