(function () {
  "use strict";
  var K = window.Kr, UI = window.UI;
  var form = document.getElementById("loan-form");
  if (!form) return;

  var principalEl = document.getElementById("principal");
  var incomeEl = document.getElementById("income");
  var showAll = false;
  var last = null;

  [principalEl, incomeEl].forEach(function (el) { UI.attachThousands(el); });

  var methodHints = {
    equal: "매달 원금과 이자를 합한 금액이 같습니다. 가장 일반적인 방식입니다.",
    principal: "원금을 균등하게 나눠 갚습니다. 첫 달 부담이 가장 크고 총이자는 가장 적습니다.",
    bullet: "만기까지 이자만 내다가 마지막에 원금을 한꺼번에 갚습니다. 총이자가 가장 많습니다."
  };

  function months() {
    var term = K.num(document.getElementById("term").value) || 0;
    var unit = UI.radioVal("termunit") || "year";
    return unit === "year" ? Math.round(term * 12) : Math.round(term);
  }

  function renderTable(rows) {
    var body = document.getElementById("schedule-body");
    var list = showAll ? rows : rows.slice(0, 12);
    var html = "";
    for (var i = 0; i < list.length; i++) {
      var x = list[i];
      html += "<tr><td>" + x.no + "</td><td>" + K.fmt(x.payment) + "</td><td>" + K.fmt(x.principal) +
        "</td><td>" + K.fmt(x.interest) + "</td><td>" + K.fmt(x.balance) + "</td></tr>";
    }
    body.innerHTML = html;
    document.getElementById("schedule-note").textContent = showAll ? "1~" + rows.length + "회차" : "1~" + Math.min(12, rows.length) + "회차";
    document.getElementById("show-all").textContent = showAll ? "요약만 보기" : "전체 회차 보기";
  }

  function calc() {
    var principal = K.num(principalEl.value);
    UI.markInvalid("f-principal", !(principal > 0));
    if (!(principal > 0)) return;

    var m = months();
    var r = K.loanSchedule({
      principal: principal,
      rate: K.num(document.getElementById("rate").value),
      months: m,
      grace: K.num(document.getElementById("grace").value),
      method: UI.radioVal("method") || "equal"
    });
    last = r;

    var method = UI.radioVal("method") || "equal";
    var grace = r.grace;
    document.getElementById("out-pay-label").textContent = method === "principal" ? "월 상환액 (첫 달)" : "월 상환액";
    document.getElementById("out-pay").innerHTML = K.fmt(r.firstPayment) + '<span class="won">원</span>';
    var label = method === "equal" ? "원리금균등" : method === "principal" ? "원금균등" : "만기일시";
    UI.setText("out-sub", label + " · " + (m / 12 % 1 === 0 ? (m / 12) + "년" : m + "개월") + (grace ? " · 거치 " + grace + "개월" : ""));

    UI.setText("lg-principal", K.fmt(r.principal) + "원");
    UI.setText("lg-interest", K.fmt(r.totalInterest) + "원");
    var totalPrincipal = r.principal;
    var share = r.principal + r.totalInterest > 0 ? r.principal / (r.principal + r.totalInterest) * 100 : 50;
    document.getElementById("bar-principal").style.width = share + "%";
    document.getElementById("bar-interest").style.width = (100 - share) + "%";

    UI.setText("out-interest", K.fmt(r.totalInterest) + "원");
    UI.setText("out-total", K.fmt(r.totalPayment) + "원");
    UI.setText("out-last", K.fmt(r.lastPayment) + "원");
    UI.setText("out-months", m + "개월");
    UI.setText("out-grace", grace + "개월");
    UI.setText("out-year1", K.fmt(r.firstYearPayment) + "원");
    UI.setText("out-ratio", (r.principal > 0 ? (r.totalInterest / r.principal * 100) : 0).toFixed(1) + "%");

    var income = K.num(incomeEl.value);
    var dsrStat = document.getElementById("out-dsr").closest(".stat");
    if (income > 0) {
      var dsr = r.firstYearPayment / income * 100;
      UI.setText("out-dsr", (Math.round(dsr * 10) / 10) + "%");
      document.getElementById("dsr-label").textContent = dsr > 40 ? "DSR (은행 40% 초과)" : "DSR (이 대출)";
      dsrStat.classList.add("em");
    } else {
      UI.setText("out-dsr", "입력 시 계산");
      document.getElementById("dsr-label").textContent = "DSR";
      dsrStat.classList.remove("em");
      document.getElementById("out-dsr").style.fontSize = "13px";
    }
    if (income > 0) document.getElementById("out-dsr").style.fontSize = "";

    UI.setText("method-hint", methodHints[method]);
    renderTable(r.rows);
  }

  var timer;
  function schedule() { clearTimeout(timer); timer = setTimeout(calc, 200); }

  document.querySelectorAll('input[name="method"]').forEach(function (el) {
    el.addEventListener("change", function () { showAll = false; calc(); });
  });
  document.querySelectorAll('input[name="termunit"]').forEach(function (el) {
    el.addEventListener("change", function () {
      var input = document.getElementById("term");
      var unit = this.value;
      document.getElementById("term-unit").textContent = unit === "year" ? "년" : "개월";
      input.max = unit === "year" ? 50 : 600;
      input.value = unit === "year" ? Math.max(1, Math.round(K.num(input.value) / 12)) : Math.round(K.num(input.value) * 12);
      calc();
    });
  });

  document.getElementById("show-all").addEventListener("click", function () {
    if (!last) return;
    showAll = !showAll;
    renderTable(last.rows);
  });

  document.getElementById("download-csv").addEventListener("click", function () {
    if (!last) return;
    var lines = ["회차,상환액,원금,이자,남은원금"];
    last.rows.forEach(function (x) {
      lines.push([x.no, x.payment, x.principal, x.interest, x.balance].join(","));
    });
    var blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "대출상환스케줄.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  });

  form.addEventListener("submit", function (e) { e.preventDefault(); calc(); });
  form.addEventListener("input", schedule);
  form.addEventListener("change", schedule);
  form.addEventListener("reset", function () {
    showAll = false;
    setTimeout(function () {
      document.getElementById("term-unit").textContent = "년";
      calc();
    }, 0);
  });
  calc();
})();
