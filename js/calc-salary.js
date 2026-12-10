(function () {
  "use strict";
  var K = window.Kr, UI = window.UI;
  var form = document.getElementById("sal-form");
  if (!form) return;

  var payEl = document.getElementById("pay");
  var mode = "monthly";

  UI.attachThousands(payEl);
  UI.attachThousands(document.getElementById("nontax"));

  function currentMonthly() {
    var v = K.num(payEl.value);
    return mode === "annual" ? v / 12 : v;
  }

  function calc() {
    var monthly = currentMonthly();
    var nonTax = K.num(document.getElementById("nontax").value);
    UI.markInvalid("f-pay", !(monthly > 0));
    if (!(monthly > 0)) return;

    var r = K.netSalary({
      monthlyGross: monthly,
      nonTaxable: nonTax,
      dependents: K.num(document.getElementById("dependents").value),
      children: K.num(document.getElementById("children").value)
    });

    var ins = r.insurance, tax = r.tax;

    document.getElementById("out-net").innerHTML = K.fmt(r.net) + '<span class="won">원</span>';
    UI.setText("out-sub", "세전 " + K.fmt(monthly) + "원 기준 · 월 환산");
    UI.setText("lg-net", K.fmt(r.net) + "원");
    UI.setText("lg-ded", K.fmt(ins.total + tax.monthlyTotal) + "원");

    var dedTotal = ins.total + tax.monthlyTotal;
    document.getElementById("bar-net").style.width = Math.max(2, (r.net / monthly) * 100) + "%";
    document.getElementById("bar-ded").style.width = Math.max(2, (dedTotal / monthly) * 100) + "%";

    UI.setText("out-ins", K.fmt(ins.total) + "원");
    UI.setText("out-tax", K.fmt(tax.monthlyTotal) + "원");
    UI.setText("out-ded", K.fmt(dedTotal) + "원");
    UI.setText("out-rate", (Math.round(r.takeHomeRate * 10) / 10) + "%");

    UI.setText("out-pension", K.fmt(ins.pension) + "원");
    UI.setText("out-health", K.fmt(ins.health) + "원");
    UI.setText("out-ltc", K.fmt(ins.ltc) + "원");
    UI.setText("out-emp", K.fmt(ins.employment) + "원");
    UI.setText("out-income", K.fmt(tax.monthlyIncomeTax) + "원");
    UI.setText("out-local", K.fmt(tax.monthlyLocalTax) + "원");
    UI.setText("out-ded2", K.fmt(dedTotal) + "원");

    var stability = K.floorRate(r.taxable, 25, 10000);
    var injury = K.floorRate(r.taxable, 147, 10000);
    var employerBase = ins.pension + ins.health + ins.ltc;
    var employerEmp = ins.employment + stability;
    UI.setText("out-gross", K.fmt(monthly) + "원");
    UI.setText("out-employer-base", K.fmt(employerBase) + "원");
    UI.setText("out-emp-ins", K.fmt(employerEmp) + "원");
    UI.setText("out-injury", K.fmt(injury) + "원");
    UI.setText("out-totalcost", K.fmt(monthly + ins.employer) + "원");
  }

  var timer;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(calc, 200);
  }

  document.querySelectorAll('input[name="mode"]').forEach(function (el) {
    el.addEventListener("change", function () {
      var next = el.value;
      if (next === mode) return;
      var v = K.num(payEl.value);
      if (next === "annual") {
        payEl.value = K.fmt(v * 12);
        document.getElementById("pay-label").textContent = "연봉 (세전)";
        document.getElementById("pay-hint").textContent = "연봉 계약서의 세전 총액입니다. 월 환산액(÷12)으로 계산합니다.";
      } else {
        payEl.value = K.fmt(Math.round(v / 12));
        document.getElementById("pay-label").textContent = "월급 (세전)";
        document.getElementById("pay-hint").textContent = "매달 받는 세전 급여입니다. 상여금을 매달 나눠 받는다면 포함해서 넣으세요.";
      }
      mode = next;
      calc();
    });
  });

  form.addEventListener("submit", function (e) { e.preventDefault(); calc(); });
  form.addEventListener("input", schedule);
  form.addEventListener("change", schedule);
  form.addEventListener("reset", function () {
    mode = "monthly";
    setTimeout(function () {
      document.getElementById("pay-label").textContent = "월급 (세전)";
      document.getElementById("pay-hint").textContent = "매달 받는 세전 급여입니다. 상여금을 매달 나눠 받는다면 포함해서 넣으세요.";
      calc();
    }, 0);
  });
  calc();
})();
