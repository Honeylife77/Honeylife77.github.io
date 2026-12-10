(function () {
  "use strict";
  var K = window.Kr;
  if (!K) return;
  var r = K.netSalary({ monthlyGross: 3000000, nonTaxable: 200000, dependents: 0, children: 0 });
  function set(id, v) {
    var el = document.getElementById(id);
    if (el) el.textContent = v;
  }
  set("hc-net", K.fmt(r.net));
  set("hc-net2", K.fmt(r.net) + "원");
  set("hc-gross", K.fmt(r.monthlyGross) + "원");
  set("hc-ins", "-" + K.fmt(r.insurance.total) + "원");
  set("hc-tax", "-" + K.fmt(r.tax.monthlyTotal) + "원");
  var netPct = (r.net / r.monthlyGross) * 100;
  var a = document.getElementById("hc-bar-a");
  var b = document.getElementById("hc-bar-b");
  if (a) a.style.width = netPct.toFixed(1) + "%";
  if (b) b.style.width = (100 - netPct).toFixed(1) + "%";
})();
