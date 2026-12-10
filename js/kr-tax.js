/* =============================================================
   생활금융 계산기 — 2026년 기준 계산 엔진
   모든 수치는 2026년 12월 기준 법령·고시를 반영합니다.
   ============================================================= */
(function (global) {
  "use strict";

  var YEAR = 2026;

  /* ---------- 2026년 기준 상수 ---------- */
  var CONST = {
    minWage: 10320,            // 2026년 최저임금 시간급 (고용노동부 고시 제2025-47호)
    minWageMonthly: 2156880,   // 월 209시간 환산
    pensionRate: 0.095,        // 국민연금 총 요율
    pensionEmployee: 0.0475,
    pensionMin: 410000,        // 기준소득월액 하한 (2026.7.1~2027.6.30)
    pensionMax: 6590000,       // 기준소득월액 상한
    healthRate: 0.0719,        // 건강보험 총 요율
    healthEmployee: 0.03595,
    ltcRatio: 0.1314,          // 장기요양 = 건강보험료 × 13.14%
    employmentRate: 0.018,     // 고용보험(실업급여) 총 요율
    employmentEmployee: 0.009,
    employmentStability: 0.0025, // 고용안정·직업능력개발 (150인 미만)
    injuryRate: 0.0147,        // 산재보험 업종 평균
    // 실업급여 (2026.1.1 이후 이직자)
    uiCapBase2026: 113500,
    uiDailyCap2026: 68100,
    uiCapBase2025: 110000,
    uiDailyCap2025: 66000,
    // 청약가점
    scoreMax: 84
  };

  /* ---------- 숫자·날짜 도우미 ---------- */
  function num(v) {
    if (typeof v === "number") return isFinite(v) ? v : 0;
    if (v === null || v === undefined) return 0;
    var n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
    return isFinite(n) ? n : 0;
  }
  function floorTo(n, unit) { return Math.floor(n / unit) * unit; }
  /* 정수 나눗셈으로 요율을 적용해 부동소수점 오차(1원)를 없앱니다. */
  function floorRate(base, numerator, denominator) {
    return Math.floor((base * numerator) / denominator + 1e-9);
  }
  function fmt(n) {
    n = Math.round(num(n));
    return n.toLocaleString("ko-KR");
  }
  function won(n) { return fmt(n) + "원"; }
  function pct(n, digits) {
    return (Math.round(n * Math.pow(10, digits || 1)) / Math.pow(10, digits || 1)) + "%";
  }
  function parseDate(str) {
    if (!str) return null;
    var m = String(str).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return isNaN(d.getTime()) ? null : d;
  }
  function iso(d) {
    function p(x) { return (x < 10 ? "0" : "") + x; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function daysBetween(a, b) {
    var A = new Date(a.getFullYear(), a.getMonth(), a.getDate());
    var B = new Date(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((B - A) / 86400000);
  }
  function addMonths(d, m) {
    var y = d.getFullYear(), mo = d.getMonth() + m, day = d.getDate();
    var t = new Date(y, mo, 1);
    var last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
    return new Date(t.getFullYear(), t.getMonth(), Math.min(day, last));
  }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function today() {
    var d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  function yearsMonths(from, to) {
    if (!from || !to || to < from) return { years: 0, months: 0, days: 0, totalMonths: 0 };
    var years = to.getFullYear() - from.getFullYear();
    var months = to.getMonth() - from.getMonth();
    var days = to.getDate() - from.getDate();
    if (days < 0) {
      months -= 1;
      days += new Date(to.getFullYear(), to.getMonth(), 0).getDate();
    }
    if (months < 0) { years -= 1; months += 12; }
    return { years: years, months: months, days: days, totalMonths: years * 12 + months };
  }

  /* ---------- 4대보험 (근로자 부담) ---------- */
  function insurance(monthlyTaxable, monthlyPensionBase) {
    var base = num(monthlyTaxable);
    var pbase = monthlyPensionBase === undefined || monthlyPensionBase === null || monthlyPensionBase === ""
      ? base : num(monthlyPensionBase);
    pbase = floorTo(pbase, 1000);
    if (pbase < CONST.pensionMin) pbase = CONST.pensionMin;
    if (pbase > CONST.pensionMax) pbase = CONST.pensionMax;
    if (pbase > base && base > 0 && (monthlyPensionBase === undefined || monthlyPensionBase === "")) {
      pbase = Math.max(base, CONST.pensionMin);
    }
    var pension = floorTo(floorRate(pbase, 475, 10000), 10);
    var health = floorRate(base, 3595, 100000);
    var ltc = floorRate(health, 1314, 10000);
    var employ = floorRate(base, 90, 10000);
    var total = pension + health + ltc + employ;
    return {
      pensionBase: pbase,
      pension: pension,
      health: health,
      ltc: ltc,
      employment: employ,
      total: total,
      employer: pension + health + ltc + employ
        + floorRate(base, 25, 10000)
        + floorRate(base, 147, 10000)
    };
  }

  /* ---------- 종합소득 기본세율 ---------- */
  var BRACKETS = [
    [14000000, 0.06, 0],
    [50000000, 0.15, 1260000],
    [88000000, 0.24, 5760000],
    [150000000, 0.35, 15440000],
    [300000000, 0.38, 19940000],
    [500000000, 0.40, 25940000],
    [1000000000, 0.42, 35940000],
    [Infinity, 0.45, 65940000]
  ];
  function bracketTax(taxable) {
    if (taxable <= 0) return 0;
    for (var i = 0; i < BRACKETS.length; i++) {
      if (taxable <= BRACKETS[i][0]) {
        return Math.max(0, taxable * BRACKETS[i][1] - BRACKETS[i][2]);
      }
    }
    return 0;
  }

  /* ---------- 근로소득공제 ---------- */
  function earnedIncomeDeduction(gross) {
    var d;
    if (gross <= 5000000) d = gross * 0.7;
    else if (gross <= 15000000) d = 3500000 + (gross - 5000000) * 0.4;
    else if (gross <= 45000000) d = 7500000 + (gross - 15000000) * 0.15;
    else if (gross <= 100000000) d = 12000000 + (gross - 45000000) * 0.05;
    else d = 14750000 + (gross - 100000000) * 0.02;
    return Math.min(d, 20000000, gross);
  }

  /* ---------- 근로소득세액공제 한도 ---------- */
  function earnedTaxCreditCap(gross) {
    if (gross <= 33000000) return 740000;
    if (gross <= 70000000) return Math.max(660000, 740000 - (gross - 33000000) * 0.008);
    if (gross <= 120000000) return Math.max(500000, 660000 - (gross - 70000000) * 0.5);
    return Math.max(200000, 500000 - (gross - 120000000) * 0.5);
  }

  /* ---------- 소득세 추정 (연간 환산 방식) ---------- */
  function incomeTax(opts) {
    var monthlyTaxable = num(opts.monthlyTaxable);
    var dependents = Math.max(0, Math.round(num(opts.dependents)));  // 본인 제외
    var children = Math.max(0, Math.round(num(opts.children)));
    var ins = opts.insurance || insurance(monthlyTaxable);

    var gross = monthlyTaxable * 12;
    var earnedDed = earnedIncomeDeduction(gross);
    var personal = 1500000 * (1 + dependents);
    var pensionDed = ins.pension * 12;
    var healthDed = (ins.health + ins.ltc) * 12;
    var employDed = ins.employment * 12;
    var taxable = gross - earnedDed - personal - pensionDed - healthDed - employDed;
    taxable = taxable > 0 ? floorTo(taxable, 1000) : 0;

    var calculated = bracketTax(taxable);
    var creditBase = calculated <= 1300000
      ? calculated * 0.55
      : 715000 + (calculated - 1300000) * 0.3;
    var cap = earnedTaxCreditCap(gross);
    var earnedCredit = Math.min(creditBase, cap);
    var childCredit = children <= 0 ? 0
      : children === 1 ? 250000
      : children === 2 ? 550000
      : 550000 + (children - 2) * 400000;
    var standardCredit = 130000;
    var decided = Math.max(0, calculated - earnedCredit - childCredit - standardCredit);

    var monthlyIncomeTax = floorTo(decided / 12, 10);
    var monthlyLocalTax = floorTo(monthlyIncomeTax * 0.1, 10);

    return {
      gross: gross,
      earnedDeduction: earnedDed,
      personalDeduction: personal,
      insuranceDeduction: pensionDed + healthDed + employDed,
      taxable: taxable,
      calculated: calculated,
      earnedCredit: earnedCredit,
      childCredit: childCredit,
      standardCredit: standardCredit,
      decided: decided,
      monthlyIncomeTax: monthlyIncomeTax,
      monthlyLocalTax: monthlyLocalTax,
      monthlyTotal: monthlyIncomeTax + monthlyLocalTax,
      effectiveRate: gross > 0 ? (decided / gross) * 100 : 0
    };
  }

  /* ---------- 실수령액 ---------- */
  function netSalary(opts) {
    var monthly = num(opts.monthlyGross);
    var nonTaxable = Math.min(num(opts.nonTaxable), monthly);
    var taxable = monthly - nonTaxable;
    var ins = insurance(taxable, opts.pensionBase ? num(opts.pensionBase) : taxable);
    var tax = incomeTax({
      monthlyTaxable: taxable,
      dependents: opts.dependents,
      children: opts.children,
      insurance: ins
    });
    var net = monthly - ins.total - tax.monthlyTotal;
    return {
      monthlyGross: monthly,
      nonTaxable: nonTaxable,
      taxable: taxable,
      insurance: ins,
      tax: tax,
      net: net,
      takeHomeRate: monthly > 0 ? (net / monthly) * 100 : 0
    };
  }

  /* ---------- 퇴직금 ---------- */
  function severance(opts) {
    var hire = parseDate(opts.hireDate);
    var exit = parseDate(opts.exitDate);
    if (!hire || !exit || exit <= hire) return null;
    var serviceDays = daysBetween(hire, exit) + 1;
    var windowStart = addDays(addMonths(exit, -3), 1);
    var windowDays = daysBetween(windowStart, exit) + 1;
    var gross3 = num(opts.gross3);
    var bonus = num(opts.annualBonus);
    var leavePay = num(opts.annualLeavePay);
    var totalWage = gross3 + bonus * 3 / 12 + leavePay * 3 / 12;
    var averageDaily = totalWage / windowDays;
    var pay = Math.floor(averageDaily * 30 * serviceDays / 365);
    var yearsTax = Math.max(1, Math.ceil(serviceDays / 365));
    var tax = severanceTax(pay, yearsTax);
    var eligible = serviceDays >= 365 && num(opts.weeklyHours ? opts.weeklyHours : 40) >= 15;
    return {
      serviceDays: serviceDays,
      serviceYears: serviceDays / 365,
      windowStart: windowStart,
      windowDays: windowDays,
      totalWage: totalWage,
      averageDaily: averageDaily,
      averageMonthly: averageDaily * 30,
      pay: pay,
      yearsTax: yearsTax,
      tax: tax,
      net: pay - tax.total,
      eligible: eligible
    };
  }

  /* ---------- 퇴직소득세 ---------- */
  function severanceTax(amount, years) {
    amount = Math.max(0, num(amount));
    years = Math.max(1, Math.ceil(num(years)));
    var deduction;
    if (years <= 5) deduction = 1000000 * years;
    else if (years <= 10) deduction = 5000000 + 2000000 * (years - 5);
    else if (years <= 20) deduction = 15000000 + 2500000 * (years - 10);
    else deduction = 40000000 + 3000000 * (years - 20);
    var base = Math.max(0, amount - deduction);
    var converted = base / years * 12;
    var cDed;
    if (converted <= 8000000) cDed = converted;
    else if (converted <= 70000000) cDed = 8000000 + (converted - 8000000) * 0.6;
    else if (converted <= 100000000) cDed = 45200000 + (converted - 70000000) * 0.55;
    else if (converted <= 300000000) cDed = 61700000 + (converted - 100000000) * 0.45;
    else cDed = 151700000 + (converted - 300000000) * 0.35;
    var taxable = Math.max(0, converted - cDed);
    var convertedTax = bracketTax(taxable);
    var tax = Math.floor(convertedTax / 12 * years);
    var local = Math.floor(tax * 0.1);
    return {
      deduction: deduction,
      base: base,
      converted: converted,
      convertedDeduction: cDed,
      taxable: taxable,
      convertedTax: convertedTax,
      tax: tax,
      local: local,
      total: tax + local,
      effectiveRate: amount > 0 ? ((tax + local) / amount) * 100 : 0
    };
  }

  /* ---------- 실업급여 ---------- */
  function unemploymentPeriods(age, insuredYears, disabled) {
    var senior = age >= 50 || !!disabled;
    var y = insuredYears;
    if (y < 1) return 120;
    if (y < 3) return senior ? 180 : 150;
    if (y < 5) return senior ? 210 : 180;
    if (y < 10) return senior ? 240 : 210;
    return senior ? 270 : 240;
  }

  function unemployment(opts) {
    var exit = parseDate(opts.exitDate) || today();
    var policy = daysBetween(new Date(2026, 0, 1), exit) >= 0
      ? { capBase: CONST.uiCapBase2026, dailyCap: CONST.uiDailyCap2026, minWage: CONST.minWage }
      : { capBase: CONST.uiCapBase2025, dailyCap: CONST.uiDailyCap2025, minWage: 10030 };
    var hours = num(opts.dailyHours) || 8;
    var windowStart = addDays(addMonths(exit, -3), 1);
    var windowDays = daysBetween(windowStart, exit) + 1;
    var gross3 = num(opts.gross3);
    var baseDaily = gross3 / windowDays;
    var cappedBase = Math.min(baseDaily, policy.capBase);
    var raw = Math.floor(cappedBase * 0.6);
    var lower = Math.floor(policy.minWage * hours * 0.8);
    var daily = Math.min(policy.dailyCap, Math.max(raw, lower));
    var age = num(opts.age);
    var insuredYears = num(opts.insuredYears) + num(opts.insuredMonths) / 12;
    var days = unemploymentPeriods(age, insuredYears, opts.disabled);
    return {
      policy: policy,
      windowDays: windowDays,
      baseDaily: baseDaily,
      cappedBase: cappedBase,
      rate60: raw,
      lower: lower,
      dailyCap: policy.dailyCap,
      daily: daily,
      applies: raw >= policy.dailyCap ? "상한액" : (raw <= lower ? "하한액" : "평균임금의 60%"),
      benefitDays: days,
      total: daily * days,
      monthly30: daily * 30
    };
  }

  /* ---------- 대출 상환 스케줄 ---------- */
  function loanSchedule(opts) {
    var principal = Math.max(0, num(opts.principal));
    var annualRate = Math.max(0, num(opts.rate)) / 100;
    var months = Math.max(1, Math.round(num(opts.months)));
    var grace = Math.min(Math.max(0, Math.round(num(opts.grace))), months - 1);
    var method = opts.method || "equal";
    var r = annualRate / 12;
    var rows = [];
    var balance = principal;
    var totalInterest = 0;
    var totalPayment = 0;
    var n = months - grace;

    if (method === "bullet") {
      for (var i = 1; i <= months; i++) {
        var interest = Math.floor(balance * r);
        var pay = i === months ? balance + interest : interest;
        var princ = i === months ? balance : 0;
        rows.push({ no: i, payment: pay, principal: princ, interest: interest, balance: balance - princ });
        totalInterest += interest; totalPayment += pay;
        balance -= princ;
      }
    } else if (method === "principal") {
      var perPrincipal = principal / n;
      for (var j = 1; j <= months; j++) {
        var it = Math.floor(balance * r);
        var pr = j <= grace ? 0 : perPrincipal;
        var pm = (j <= grace ? 0 : Math.floor(perPrincipal)) + it;
        if (j === months) {
          pr = balance;
          pm = balance + it;
        }
        rows.push({ no: j, payment: pm, principal: pr, interest: it, balance: Math.max(0, balance - pr) });
        totalInterest += it; totalPayment += pm;
        balance -= pr;
      }
    } else {
      var monthly = r === 0 ? principal / n
        : principal * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
      for (var k = 1; k <= months; k++) {
        var inte = Math.floor(balance * r);
        var prin = k <= grace ? 0 : Math.floor(monthly - inte);
        var paym = k <= grace ? inte : Math.floor(monthly);
        if (k === months) {
          prin = balance;
          paym = balance + inte;
        }
        rows.push({ no: k, payment: paym, principal: prin, interest: inte, balance: Math.max(0, balance - prin) });
        totalInterest += inte; totalPayment += paym;
        balance -= prin;
      }
    }

    var firstYearPayment = 0;
    for (var q = 0; q < Math.min(12, rows.length); q++) firstYearPayment += rows[q].payment;

    return {
      rows: rows,
      principal: principal,
      totalInterest: totalInterest,
      totalPayment: totalPayment,
      firstPayment: rows[0] ? rows[0].payment : 0,
      lastPayment: rows.length ? rows[rows.length - 1].payment : 0,
      firstYearPayment: firstYearPayment,
      monthlyEqual: method === "equal" && grace === 0 && rows[0] ? rows[0].payment : null,
      months: months,
      grace: grace
    };
  }

  /* ---------- 청약가점 ---------- */
  function housingScoreYears(years) {
    if (years <= 0) return 0;
    if (years < 1) return 2;
    if (years >= 15) return 32;
    return Math.min(32, Math.floor(years) * 2 + 2);
  }
  function housingScoreDependents(n) {
    if (n <= 0) return 5;
    if (n >= 6) return 35;
    return 5 + n * 5;
  }
  function housingScoreAccount(months) {
    if (months < 6) return 1;
    if (months < 12) return 2;
    if (months >= 180) return 17;
    return 2 + Math.floor(months / 12);
  }
  function spouseAccountPoints(months) {
    if (!months || months < 6) return 0;
    return months < 12 ? 1 : months < 24 ? 2 : 3;
  }
  function housingScore(opts) {
    var house = housingScoreYears(num(opts.homelessYears));
    var dep = housingScoreDependents(num(opts.dependents));
    var self = housingScoreAccount(num(opts.accountMonths));
    var spouse = Math.min(3, spouseAccountPoints(num(opts.spouseAccountMonths || 0)));
    var account = Math.min(17, self + spouse);
    return {
      homeless: house,
      dependents: dep,
      accountSelf: self,
      accountSpouse: spouse,
      account: account,
      total: house + dep + account,
      max: CONST.scoreMax
    };
  }

  global.Kr = {
    YEAR: YEAR,
    CONST: CONST,
    num: num,
    fmt: fmt,
    won: won,
    pct: pct,
    floorTo: floorTo,
    floorRate: floorRate,
    parseDate: parseDate,
    iso: iso,
    today: today,
    daysBetween: daysBetween,
    addMonths: addMonths,
    addDays: addDays,
    yearsMonths: yearsMonths,
    insurance: insurance,
    incomeTax: incomeTax,
    netSalary: netSalary,
    severance: severance,
    severanceTax: severanceTax,
    unemployment: unemployment,
    unemploymentPeriods: unemploymentPeriods,
    loanSchedule: loanSchedule,
    housingScore: housingScore,
    bracketTax: bracketTax
  };
})(typeof window !== "undefined" ? window : globalThis);
