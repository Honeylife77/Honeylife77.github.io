(function () {
  "use strict";
  var K = window.Kr, UI = window.UI;
  var form = document.getElementById("hs-form");
  if (!form) return;

  function calc() {
    var base = K.parseDate(UI.inputVal("base")) || K.today();
    var start = K.parseDate(UI.inputVal("homeless"));
    var acc = K.parseDate(UI.inputVal("account"));

    var hy = start ? K.yearsMonths(start, base) : { years: 0, months: 0, totalMonths: 0 };
    var ay = acc ? K.yearsMonths(acc, base) : { years: 0, months: 0, totalMonths: 0 };

    var homelessYears = hy.years + hy.months / 12;
    var accountMonths = ay.totalMonths;

    var r = K.housingScore({
      homelessYears: start ? homelessYears : 0,
      dependents: K.num(document.getElementById("dependents").value),
      accountMonths: accountMonths,
      spouseAccountMonths: K.num(document.getElementById("spouse").value)
    });

    document.getElementById("out-total").innerHTML = r.total + '<span class="won" style="font-size:20px;margin-left:6px">/ 84점</span>';
    var msg;
    if (r.total >= 70) msg = "상위권입니다. 서울 인기 단지도 노려볼 수 있는 점수입니다.";
    else if (r.total >= 60) msg = "서울 외곽·광역시 인기 단지에서 경쟁해 볼 만한 점수입니다.";
    else if (r.total >= 50) msg = "지방 중소도시나 추첨 물량을 함께 노리는 전략이 현실적입니다.";
    else msg = "가점보다 특별공급 요건을 먼저 확인해 보세요.";
    UI.setText("out-sub", msg);

    UI.setText("out-homeless", r.homeless + "점");
    UI.setText("out-dep", r.dependents + "점");
    UI.setText("out-account", r.account + "점");
    UI.setText("out-acc-self", r.accountSelf + "점");
    UI.setText("out-acc-spouse", "+" + r.accountSpouse + "점");
    UI.setText("out-total2", r.total + "점");
    UI.setText("out-hy", hy.years + "년 " + hy.months + "개월");
    UI.setText("out-ay", ay.years + "년 " + ay.months + "개월");

    document.getElementById("gauge").style.width = Math.min(100, r.total / 84 * 100) + "%";
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); calc(); });
  form.addEventListener("input", calc);
  form.addEventListener("change", calc);
  form.addEventListener("reset", function () { setTimeout(calc, 0); });
  calc();
})();
