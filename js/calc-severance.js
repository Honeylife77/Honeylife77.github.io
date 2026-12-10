(function () {
  "use strict";
  var K = window.Kr, UI = window.UI;
  var form = document.getElementById("sev-form");
  if (!form) return;

  function readNumbers() {
    ["gross3", "bonus", "leave"].forEach(function (id) {
      UI.attachThousands(document.getElementById(id));
    });
  }

  function calc() {
    var hire = UI.inputVal("hire"), exit = UI.inputVal("exit");
    var gross = K.num(UI.inputVal("gross3"));
    UI.markInvalid("f-gross", !gross);
    if (!hire || !exit) return;

    var res = K.severance({
      hireDate: hire,
      exitDate: exit,
      gross3: gross,
      annualBonus: K.num(UI.inputVal("bonus")),
      annualLeavePay: K.num(UI.inputVal("leave")),
      weeklyHours: K.num(UI.inputVal("hours"))
    });
    var rv = document.getElementById("out-pay");
    if (!res) {
      rv.innerHTML = '0<span class="won">원</span>';
      UI.setText("out-sub", "퇴사일이 입사일보다 빠릅니다. 날짜를 확인해 주세요.");
      return;
    }

    rv.innerHTML = K.fmt(res.pay) + '<span class="won">원</span>';
    if (!res.eligible) {
      UI.setText("out-sub", "재직 1년 미만 또는 주 15시간 미만이라 법정 퇴직금 지급 대상이 아닙니다. 아래 금액은 참고용 계산입니다.");
    } else {
      var ym = K.yearsMonths(K.parseDate(hire), K.parseDate(exit));
      UI.setText("out-sub", "재직 " + K.fmt(res.serviceDays) + "일 · " + ym.years + "년 " + ym.months + "개월 기준");
    }
    UI.setText("out-avg", K.fmt(res.averageDaily) + "원");
    UI.setText("out-days", K.fmt(res.serviceDays) + "일");
    UI.setText("out-tax", K.fmt(res.tax.total) + "원");
    UI.setText("out-net", K.fmt(res.net) + "원");
    UI.setText("out-window", K.iso(res.windowStart) + " ~ " + K.iso(K.parseDate(exit)) + " (" + res.windowDays + "일)");
    UI.setText("out-totalwage", K.fmt(res.totalWage) + "원");
    UI.setText("out-monthly", K.fmt(res.averageMonthly) + "원");
    UI.setText("out-years", res.yearsTax + "년");
    UI.setText("out-ded", K.fmt(res.tax.deduction) + "원");
    UI.setText("out-conv", K.fmt(res.tax.converted) + "원 / " + K.fmt(res.tax.taxable) + "원");
    UI.setText("out-taxtotal", K.fmt(res.tax.total) + "원");

    UI.setText("d-amount", K.fmt(res.pay) + "원");
    UI.setText("d-ded", K.fmt(res.tax.deduction) + "원");
    UI.setText("d-conv", K.fmt(res.tax.converted) + "원");
    UI.setText("d-cded", K.fmt(res.tax.convertedDeduction) + "원");
    UI.setText("d-taxbase", K.fmt(res.tax.taxable) + "원");
    UI.setText("d-ctax", K.fmt(res.tax.convertedTax) + "원");
    UI.setText("d-tax", K.fmt(res.tax.tax) + "원");
    UI.setText("d-local", K.fmt(res.tax.local) + "원");
  }

  var timer;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(calc, 220);
  }

  readNumbers();
  form.addEventListener("submit", function (e) { e.preventDefault(); calc(); });
  form.addEventListener("input", schedule);
  form.addEventListener("change", schedule);
  form.addEventListener("reset", function () { setTimeout(calc, 0); });
  calc();
})();
