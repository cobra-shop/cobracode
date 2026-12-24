/* حاسبات — محرك الحسابات (JavaScript بدون مكتبات) */
(function () {
  "use strict";

  var CUR = "ر.س";

  function $(id) { return document.getElementById(id); }
  function num(id) {
    var el = $(id); if (!el) return 0;
    var v = String(el.value).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })
      .replace(/[^\d.\-]/g, "");
    var n = parseFloat(v);
    return isNaN(n) ? 0 : n;
  }
  function val(id) { var el = $(id); return el ? el.value : ""; }
  function checked(id) { var el = $(id); return !!(el && el.checked); }
  function date(id) {
    var el = $(id); if (!el || !el.value) return null;
    var p = el.value.split("-");
    if (p.length !== 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d.getTime()) ? null : d;
  }
  function fmt(x, d) {
    if (!isFinite(x)) return "—";
    d = (d === undefined) ? 2 : d;
    var r = Math.round(x * Math.pow(10, d)) / Math.pow(10, d);
    return r.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: d });
  }
  function money(x) { return fmt(x) + " " + CUR; }
  function pct(x, d) { return fmt(x, d === undefined ? 1 : d) + "%"; }

  /* طول الخدمة بين تاريخين */
  function service(s, e) {
    if (!s || !e || e <= s) return null;
    var y = e.getFullYear() - s.getFullYear();
    var m = e.getMonth() - s.getMonth();
    var d = e.getDate() - s.getDate();
    if (d < 0) { m--; d += new Date(e.getFullYear(), e.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    var days = Math.round((e.getTime() - s.getTime()) / 86400000);
    return { y: y, m: m, d: d, days: days, years: days / 365 };
  }
  function serviceText(sv) {
    if (!sv) return "—";
    var parts = [];
    if (sv.y) parts.push(sv.y + (sv.y === 1 ? " سنة" : sv.y === 2 ? " سنتان" : " سنوات"));
    if (sv.m) parts.push(sv.m + (sv.m === 1 ? " شهر" : " أشهر"));
    if (sv.d) parts.push(sv.d + (sv.d === 1 ? " يوم" : " أيام"));
    return parts.length ? parts.join(" و") : "أقل من يوم";
  }

  /* مكافأة نظام العمل السعودي — المادتان 84 و85 */
  function saudiAward(wage, years) {
    var firstYears = Math.min(years, 5), restYears = Math.max(0, years - 5);
    var first = 0.5 * wage * firstYears;
    var rest = wage * restYears;
    return { first: first, rest: rest, full: first + rest, firstYears: firstYears, restYears: restYears };
  }
  function resignFactor(years) {
    if (years < 2) return 0;
    if (years <= 5) return 1 / 3;
    if (years < 10) return 2 / 3;
    return 1;
  }
  var REASONS = {
    resign: "استقالة (المادة 85)",
    terminate: "إنهاء من صاحب العمل",
    art81: "ترك العمل لسبب يعود لصاحب العمل (المادة 81)",
    art87: "قوة قاهرة أو استثناء المادة 87",
    contract: "انتهاء عقد محدد المدة",
    art80: "فصل وفق المادة 80",
    probation: "إنهاء خلال فترة التجربة",
    retire: "بلوغ سن التقاعد"
  };
  function reasonFactor(reason, years) {
    if (reason === "resign") return resignFactor(years);
    if (reason === "art80" || reason === "probation") return 0;
    return 1;
  }

  /* عرض النتيجة */
  function show(form, data) {
    var box = form.querySelector(".result");
    if (!box) return;
    var html = "";
    if (data.title) html += "<h3>" + data.title + "</h3>";
    if (data.warn) html += '<div class="warnbox">' + data.warn + "</div>";
    html += '<div class="rows">';
    (data.rows || []).forEach(function (r) {
      html += '<div class="row ' + (r[2] || "") + '"><span class="k">' + r[0] + '</span><span class="v">' + r[1] + "</span></div>";
    });
    html += "</div>";
    if (data.table) html += '<div class="table-wrap">' + data.table + "</div>";
    if (data.note) html += '<p class="note-inline">' + data.note + "</p>";
    box.innerHTML = html;
    box.hidden = false;
  }

  function wageOf() {
    var basic = num("basic");
    var housing = num("housing");
    var other = num("other");
    var include = checked("inc-allow");
    var w = basic + (include ? housing + other : 0);
    return { basic: basic, housing: housing, other: other, wage: w, total: basic + housing + other, include: include };
  }

  /* ============ 1) نهاية الخدمة السعودية ============ */
  function calcSaudiEos(form) {
    var w = wageOf();
    var sv = service(date("start"), date("end"));
    if (!sv) { show(form, { warn: "أدخل تاريخ بداية ونهاية صحيحين (تاريخ النهاية بعد البداية)." }); return; }
    var reason = val("reason");
    var a = saudiAward(w.wage, sv.years);
    var factor = reasonFactor(reason, sv.years);
    var due = a.full * factor;
    var leaveDays = num("leave-days");
    var leavePay = leaveDays * w.wage / 30;
    var notice = 0;
    if (checked("notice")) notice = (reason === "terminate" ? 60 : 30) * w.wage / 30;
    var total = due + leavePay + notice;
    var rows = [
      ["مدة الخدمة", serviceText(sv) + " (" + fmt(sv.years, 2) + " سنة)"],
      ["الأجر الشهري المعتمد", money(w.wage)],
      ["أجر نصف شهر", money(w.wage / 2)],
      ["المكافأة عن الخمس سنوات الأولى", money(a.first)],
      ["المكافأة عن السنوات التالية", money(a.rest)],
      ["المكافأة كاملة (لو كان الإنهاء من صاحب العمل)", money(a.full), "sub"],
      ["سبب انتهاء العلاقة", REASONS[reason] || "—", "sub"],
      ["نسبة الاستحقاق", pct(factor * 100, 0), "sub"],
      ["مكافأة نهاية الخدمة المستحقة", money(due), "total"]
    ];
    if (leaveDays > 0) rows.push(["بدل الإجازات غير المستخدمة (" + fmt(leaveDays, 0) + " يوم)", money(leavePay)]);
    if (notice) rows.push(["تعويض مهلة الإشعار", money(notice)]);
    rows.push(["الإجمالي التقديري للمستحقات", money(total), "total"]);
    show(form, {
      title: "نتيجة الحساب",
      rows: rows,
      note: "المكافأة محسوبة على أساس آخر أجر شهري، وتُحتسب أجزاء السنة بنسبة المدة. النتيجة تقديرية ولا تُعد قرارًا نظاميًا."
    });
  }

  /* ============ 2) استقالة مقابل إنهاء ============ */
  function calcCompare(form) {
    var w = wageOf();
    var sv = service(date("start"), date("end"));
    if (!sv) { show(form, { warn: "أدخل تاريخ بداية ونهاية صحيحين." }); return; }
    var a = saudiAward(w.wage, sv.years);
    var f1 = resignFactor(sv.years), f2 = 1;
    var leaveDays = num("leave-days");
    var leavePay = leaveDays * w.wage / 30;
    var rows = [
      ["مدة الخدمة", serviceText(sv) + " (" + fmt(sv.years, 2) + " سنة)"],
      ["المكافأة كاملة", money(a.full)],
      ["لو استقلت: نسبة الاستحقاق", pct(f1 * 100, 0)],
      ["لو استقلت: المكافأة", money(a.full * f1), "sub"],
      ["لو أنهى صاحب العمل العقد: المكافأة", money(a.full * f2), "sub"],
      ["فرق الاستقالة عن الإنهاء", money(a.full * f2 - a.full * f1), "total"]
    ];
    if (leaveDays > 0) rows.push(["بدل الإجازات (يستحق في الحالتين)", money(leavePay), "sub"]);
    show(form, {
      title: "المقارنة",
      rows: rows,
      warn: sv.years < 2 && f1 === 0 ? "خدمتك أقل من سنتين: الاستقالة لا تستحق مكافأة وفق المادة 85، بينما الإنهاء من صاحب العمل يستحق المكافأة كاملة." : null,
      note: "إذا تركت العمل لسبب يعود لصاحب العمل (المادة 81) أو لحالة من حالات المادة 87، تُحسب لك المكافأة كاملة كما لو كان الإنهاء من صاحب العمل."
    });
  }

  /* ============ 3) الموظف الحكومي ============ */
  function calcGov(form) {
    var salary = num("salary");
    var years = num("years");
    var sys = val("system");
    if (salary <= 0 || years <= 0) { show(form, { warn: "أدخل آخر راتب وعدد سنوات الخدمة." }); return; }
    var counted = Math.min(years, 40);
    var rows, note;
    if (sys === "civil") {
      var monthly = salary * counted / 40;
      rows = [
        ["آخر راتب شهري", money(salary)],
        ["سنوات الخدمة المحسوبة", fmt(counted, 2) + " سنة"],
        ["نسبة المعاش من الراتب", pct(counted / 40 * 100, 1)],
        ["المعاش التقاعدي الشهري التقديري", money(monthly), "total"],
        ["المعاش السنوي التقديري", money(monthly * 12), "sub"]
      ];
      note = "وفق المادة 19 من نظام التقاعد المدني: جزء من أربعين من المرتب الشهري الأخير عن كل سنة خدمة، بحد أقصى 40 سنة. يحال الموظف على التقاعد عند بلوغ 60 عامًا (المادة 15).";
    } else {
      var monthly2 = 0.0225 * salary * (counted * 12) / 12;
      rows = [
        ["الأجر الخاضع للاشتراك", money(salary)],
        ["سنوات الاشتراك", fmt(counted, 2) + " سنة"],
        ["نسبة الاستحقاق السنوية", "2.25% لكل سنة"],
        ["المعاش الشهري التقديري", money(monthly2), "total"],
        ["المعاش السنوي التقديري", money(monthly2 * 12), "sub"]
      ];
      note = "وفق النظام الجديد (المرسوم الملكي م/273 لسنة 1445هـ) الذي يسري على الملتحقين الجدد بسوق العمل بعد 3 يوليو 2024: السن النظامية 65، ويُحسب المعاش بضرب 2.25% في متوسط الأجر الخاضع للاشتراك في عدد الأشهر ÷ 12.";
    }
    show(form, { title: "نتيجة الحساب", rows: rows, note: note });
  }

  /* ============ 4) مستحقات نهاية الخدمة ============ */
  function calcDues(form) {
    var w = wageOf();
    var sv = service(date("start"), date("end"));
    if (!sv) { show(form, { warn: "أدخل تاريخ بداية ونهاية صحيحين." }); return; }
    var reason = val("reason");
    var a = saudiAward(w.wage, sv.years);
    var factor = reasonFactor(reason, sv.years);
    var due = a.full * factor;
    var leaveDays = num("leave-days");
    var leavePay = leaveDays * w.wage / 30;
    var unpaid = num("unpaid");
    var ticket = num("ticket");
    var total = due + leavePay + unpaid + ticket;
    show(form, {
      title: "مستحقاتك التقديرية",
      rows: [
        ["مدة الخدمة", serviceText(sv)],
        ["مكافأة نهاية الخدمة", money(due)],
        ["بدل الإجازات غير المستخدمة", money(leavePay)],
        ["رواتب متأخرة أو مستحقة", money(unpaid)],
        ["بدل تذاكر / مستحقات أخرى", money(ticket)],
        ["إجمالي المستحقات قبل الخصم", money(total), "total"]
      ],
      note: "وفق المادة 88 يجب أن تُصفّى الحقوق خلال أسبوع من انتهاء العلاقة إذا كان الإنهاء من صاحب العمل، وخلال أسبوعين إذا كنت أنت من أنهى العقد."
    });
  }

  /* ============ 5) حاسبة قوى ============ */
  function calcQiwa(form) {
    var w = wageOf();
    var sv = service(date("start"), date("end"));
    if (!sv) { show(form, { warn: "أدخل تاريخ بداية ونهاية صحيحين." }); return; }
    var reason = val("reason");
    var a = saudiAward(w.wage, sv.years);
    var factor = reasonFactor(reason, sv.years);
    show(form, {
      title: "المبلغ التقديري وفق معادلة قوى",
      rows: [
        ["مدة الخدمة بالأيام", fmt(sv.days, 0) + " يوم"],
        ["مدة الخدمة", serviceText(sv)],
        ["الأجر الشهري المعتمد", money(w.wage)],
        ["نصف شهر", money(w.wage / 2)],
        ["شهر كامل", money(w.wage)],
        ["المكافأة قبل تطبيق نسبة الاستقالة", money(a.full)],
        ["نسبة الاستحقاق", pct(factor * 100, 0)],
        ["المكافأة المستحقة", money(a.full * factor), "total"]
      ],
      note: "حاسبة قوى الرسمية تعرض المبلغ بعد تسجيل الدخول إلى حسابك، وتعتمد على بيانات عقلك المسجل في المنصة. هذه الحاسبة تعطيك الرقم نفسه بمعادلة المادتين 84 و85."
    });
  }

  /* ============ 6) نطاقات والتوطين ============ */
  function calcNitaqat(form) {
    var s = num("saudis"), n = num("non");
    var total = s + n;
    if (total <= 0) { show(form, { warn: "أدخل عدد السعوديين وغير السعوديين." }); return; }
    var ratio = s / total * 100;
    var target = num("target");
    var need = Math.ceil(target / (100 - target) * n - s);
    if (need < 0) need = 0;
    show(form, {
      title: "نسبة التوطين الحالية",
      rows: [
        ["إجمالي العاملين", fmt(total, 0) + " موظف"],
        ["عدد السعوديين", fmt(s, 0)],
        ["عدد غير السعوديين", fmt(n, 0)],
        ["نسبة التوطين", pct(ratio, 2), "total"],
        ["الفجوة إلى " + pct(target, 0), need > 0 ? need + " موظف سعودي" : "لا توجد فجوة"],
        ["عدد السعوديين المطلوب", fmt(s + need, 0)]
      ],
      note: "نطاقات المطور يربط الحد الأدنى لنسبة التوطين بعدد العاملين في المنشأة وبالنشاط الاقتصادي، ويُحدَّث النطاق أسبوعيًا في قوى. استخدم النتيجة للاسترشاد ثم راجع نطاق منشأتك في قوى."
    });
  }

  /* ============ 7) السعودة ============ */
  function calcSaudization(form) {
    var total = num("total"), s = num("saudis"), target = num("target");
    if (total <= 0) { show(form, { warn: "أدخل إجمالي عدد العاملين." }); return; }
    var ratio = s / total * 100;
    var n = Math.max(0, total - s);
    var need = Math.ceil(target / (100 - target) * n - s);
    if (need < 0) need = 0;
    var after = (s + 1) / (total + 1) * 100;
    show(form, {
      title: "خطة التوطين",
      rows: [
        ["نسبة التوطين الحالية", pct(ratio, 2)],
        ["عدد السعوديين المطلوب للوصول إلى " + pct(target, 0), fmt(s + need, 0) + " موظف"],
        ["عدد التعيينات المطلوبة", need > 0 ? fmt(need, 0) + " موظف سعودي" : "لا تحتاج تعيينات", "total"],
        ["نسبتك بعد تعيين سعودي واحد", pct(after, 2), "sub"],
        ["نسبتك لو استبدلت وافدًا بسعودي", pct((s + 1) / total * 100, 2), "sub"]
      ],
      note: "الاستبدال (تعيين سعودي مكان وافد) يرفع النسبة أسرع من التعيين الإضافي لأنه لا يزيد المقام. بعض الفئات تُحتسب بوزن كامل وأخرى بجزئي وفق قواعد الاحتساب في نطاقات."
    });
  }

  /* ============ 8) صافي الراتب ============ */
  function calcNet(form) {
    var basic = num("basic"), housing = num("housing"), transport = num("transport"), other = num("other");
    var gross = basic + housing + transport + other;
    var nat = val("nationality");
    var base = Math.min(basic + housing, 45000);
    var sysNew = val("sys") === "new";
    var rate = sysNew ? 0.1075 : 0.0975;
    var gosi = nat === "saudi" ? base * rate : 0;
    var ded = num("deductions");
    var net = gross - gosi - ded;
    show(form, {
      title: "الراتب الصافي",
      rows: [
        ["إجمالي الراتب", money(gross)],
        ["الأجر الخاضع للاشتراك", money(base), "sub"],
        ["خصم التأمينات (حصة الموظف " + pct(rate * 100, 2) + ")", "− " + money(gosi)],
        ["خصومات أخرى", "− " + money(ded)],
        ["صافي الراتب", money(net), "total"],
        ["نسبة الاستقطاع من الراتب", pct(gross > 0 ? (gosi + ded) / gross * 100 : 0, 1), "sub"]
      ],
      note: nat !== "saudi"
        ? "غير السعودي لا يُخصم منه شيء ويقتصر اشتراكه على الأخطار المهنية التي يدفعها صاحب العمل."
        : (sysNew
          ? "النظام الجديد: حصة الموظف 10.75% من الأجر الخاضع للاشتراك (معاشات 10% + ساند 0.75%)، وهي النسبة السارية من 1 يوليو 2026 وترتفع 0.5% كل يوليو حتى 2028."
          : "النظام القديم: حصة الموظف السعودي 9.75% من الأجر الخاضع للاشتراك (معاشات 9% + ساند 0.75%).")
    });
  }

  /* ============ 9) التأمينات ============ */
  function calcGosi(form) {
    var basic = num("basic"), housing = num("housing");
    var nat = val("nationality");
    var raw = basic + housing;
    var base = Math.min(raw, 45000);
    var rows, note;
    if (nat === "saudi") {
      var sysNew = val("sys") === "new";
      var pen = sysNew ? 0.10 : 0.09;
      var empP = base * pen, empE = base * pen, hazard = base * 0.02, sanedP = base * 0.0075, sanedE = base * 0.0075;
      var totRate = pen * 2 + 0.02 + 0.015, empShare = pen + 0.0075, erShare = pen + 0.02 + 0.0075;
      rows = [
        ["الأجر الخاضع للاشتراك", money(base)],
        ["المعاشات — صاحب العمل (" + pct(pen * 100, 2) + ")", money(empP)],
        ["المعاشات — الموظف (" + pct(pen * 100, 2) + ")", money(empE)],
        ["الأخطار المهنية — صاحب العمل (2%)", money(hazard)],
        ["ساند — صاحب العمل (0.75%)", money(sanedP)],
        ["ساند — الموظف (0.75%)", money(sanedE)],
        ["إجمالي الاشتراك الشهري (" + pct(totRate * 100, 2) + ")", money(base * totRate), "total"],
        ["حصتك أنت شهريًا (" + pct(empShare * 100, 2) + ")", money(base * empShare), "sub"],
        ["تكلفة صاحب العمل شهريًا (" + pct(erShare * 100, 2) + ")", money(base * erShare), "sub"],
        ["إجمالي الاشتراك السنوي", money(base * totRate * 12), "sub"]
      ];
      note = "الأجر الخاضع للاشتراك هو الأساسي مضافًا إليه بدل السكن عادةً، وبحد أعلى 45,000 ريال شهريًا. "
        + (sysNew ? "النسبة المطبقة هي نسبة النظام الجديد السارية من 1 يوليو 2026، وترتفع 0.5% كل يوليو حتى 2028." : "النسبة المطبقة هي نسبة النظام القديم (9% معاشات + 0.75% ساند).")
        + " راجع كشف الاشتراك في التأمينات للتأكد من الأجر المسجل.";
    } else {
      var hz = base * 0.02;
      rows = [
        ["الأجر الخاضع للاشتراك", money(base)],
        ["الأخطار المهنية — صاحب العمل (2%)", money(hz)],
        ["إجمالي الاشتراك الشهري", money(hz), "total"],
        ["إجمالي الاشتراك السنوي", money(hz * 12), "sub"],
        ["خصم من راتبك", money(0), "sub"]
      ];
      note = "العامل غير السعودي لا يخضع لفرع المعاشات ولا لساند؛ يقتصر الاشتراك على الأخطار المهنية بنسبة 2% يدفعها صاحب العمل."
    }
    show(form, { title: "تفاصيل الاشتراك", rows: rows, note: note });
  }

  /* ============ 10) التقاعد ============ */
  function calcRetire(form) {
    var avg = num("avg"), months = num("months"), age = num("age");
    var sys = val("system");
    var rows = [], note = "";
    if (avg <= 0 || months <= 0) { show(form, { warn: "أدخل متوسط الأجر وعدد أشهر الاشتراك." }); return; }
    if (sys === "old") {
      var pension = Math.max(avg * months / 480, 1983.75);
      var eligible = (age >= 60 && months >= 120) || months >= 300;
      rows = [
        ["متوسط الأجر خلال آخر سنتين", money(avg)],
        ["أشهر الاشتراك", fmt(months, 0) + " شهر"],
        ["المعاش الشهري التقديري", money(pension), "total"],
        ["نسبة المعاش من الأجر", pct(pension / avg * 100, 1), "sub"],
        ["المعاش السنوي", money(pension * 12), "sub"],
        ["التقاعد المبكر (300 شهر أو أكثر)", months >= 300 ? "متحقق" : "غير متحقق بعد"]
      ];
      note = "معادلة النظام السابق: متوسط الأجر × أشهر الاشتراك ÷ 480، وبحد أدنى 1,983.75 ريال. الحد الأدنى للاستحقاق 120 شهرًا عند بلوغ 60، أو 60 شهرًا مع مدة اعتبارية مكملة. لا يشمل الحساب زيادة المعالين (10% لمعال واحد، 15% لاثنين، 20% لثلاثة أو أكثر).";
    } else {
      var p2 = 0.0225 * avg * months / 12;
      rows = [
        ["متوسط الأجر الخاضع للاشتراك", money(avg)],
        ["أشهر الاشتراك", fmt(months, 0) + " شهر"],
        ["المعاش الشهري التقديري", money(p2), "total"],
        ["نسبة المعاش من الأجر", pct(p2 / avg * 100, 1), "sub"],
        ["السن النظامية", "65 سنة"],
        ["التقاعد المبكر", months >= 360 ? "ممكن قبل السن النظامية بشرط التوقف عن العمل" : "يحتاج 360 شهرًا"]
      ];
      note = "النظام الجديد: 2.25% من متوسط الأجر الخاضع للاشتراك عن كل سنة (12 شهرًا) اشتراك، والسن النظامية 65، والحد الأدنى للاستحقاق 180 شهرًا.";
    }
    show(form, { title: "تقدير المعاش", rows: rows, note: note });
  }

  /* ============ 11) الإجازة السنوية ============ */
  function calcLeave(form) {
    var sv = service(date("start"), date("end"));
    if (!sv) { show(form, { warn: "أدخل تاريخ بداية ونهاية صحيحين." }); return; }
    var wage = num("wage");
    var taken = num("taken");
    var rate = sv.years >= 5 ? 30 : 21;
    var accrued = 21 * Math.min(sv.years, 5) + 30 * Math.max(0, sv.years - 5);
    var balance = accrued - taken;
    var daily = wage / 30;
    show(form, {
      title: "رصيد الإجازة",
      rows: [
        ["مدة الخدمة", serviceText(sv)],
        ["أيام الإجازة السنوية", rate + " يومًا في السنة"],
        ["الرصيد المستحق عن كامل المدة", fmt(accrued, 2) + " يوم"],
        ["ما تم التمتع به", fmt(taken, 0) + " يوم"],
        ["الرصيد المتبقي", fmt(balance, 2) + " يوم", "total"],
        ["قيمة اليوم", money(daily), "sub"],
        ["قيمة الرصيد نقدًا", money(balance > 0 ? balance * daily : 0), "sub"]
      ],
      note: "وفق المادة 109: 21 يومًا سنويًا، وتزيد إلى 30 يومًا بعد خمس سنوات خدمة متصلة. ووفق المادة 111 يُستحق أجر الرصيد غير المستخدم عند ترك العمل."
    });
  }

  /* ============ 12) العمل الإضافي ============ */
  function calcOvertime(form) {
    var basic = num("basic"), allow = num("allow");
    var hours = num("hours"), holiday = num("holiday");
    var wage = basic + allow;
    var hourly = wage / 240;
    var otRate = hourly * 1.5;
    var otPay = hours * otRate;
    var holPay = holiday * otRate;
    show(form, {
      title: "أجر العمل الإضافي",
      rows: [
        ["أجر الساعة العادي", money(hourly)],
        ["أجر ساعة العمل الإضافي (×1.5)", money(otRate)],
        ["ساعات إضافية عادية", fmt(hours, 1) + " ساعة"],
        ["قيمة الساعات الإضافية", money(otPay)],
        ["ساعات العطل والأعياد", fmt(holiday, 1) + " ساعة"],
        ["قيمة ساعات العطل (تُعد كلها إضافية)", money(holPay)],
        ["إجمالي أجر العمل الإضافي", money(otPay + holPay), "total"]
      ],
      note: "الحساب على أساس 240 ساعة شهريًا (30 يومًا × 8 ساعات). المادة 107 توجب أجر الساعة مضافًا إليه 50%، وتعد كل ساعات العمل في العطل والأعياد ساعات إضافية."
    });
  }

  /* ============ 13) بدل السكن ============ */
  function calcHousing(form) {
    var basic = num("basic"), rate = num("rate"), other = num("other");
    var housing = basic * rate / 100;
    var total = basic + housing + other;
    var years = num("years");
    var withH = saudiAward(total, years).full;
    var without = saudiAward(basic + other, years).full;
    show(form, {
      title: "بدل السكن",
      rows: [
        ["الراتب الأساسي", money(basic)],
        ["نسبة بدل السكن", pct(rate, 1)],
        ["قيمة بدل السكن شهريًا", money(housing)],
        ["إجمالي الأجر الشهري", money(total), "total"],
        ["نسبة بدل السكن من الأجر", pct(total > 0 ? housing / total * 100 : 0, 1), "sub"],
        ["قيمة البدل سنويًا", money(housing * 12), "sub"]
      ],
      note: years > 0 ? "أثر البدل على مكافأة نهاية الخدمة عند احتسابه في الأجر: " + money(withH) + " بدلًا من " + money(without) + " (فرق " + money(withH - without) + ") عن " + fmt(years, 1) + " سنة خدمة." : "أدخل سنوات الخدمة لمعرفة أثر البدل على مكافأة نهاية الخدمة."
    });
  }

  /* ============ 14) المخالصة النهائية ============ */
  function calcSettle(form) {
    var w = wageOf();
    var sv = service(date("start"), date("end"));
    if (!sv) { show(form, { warn: "أدخل تاريخ بداية ونهاية صحيحين." }); return; }
    var reason = val("reason");
    var a = saudiAward(w.wage, sv.years);
    var due = a.full * reasonFactor(reason, sv.years);
    var leavePay = num("leave-days") * w.wage / 30;
    var salary = num("salary-due");
    var notice = checked("notice") ? (reason === "terminate" ? 60 : 30) * w.wage / 30 : 0;
    var advances = num("advances");
    var loans = num("loans");
    var otherDed = num("other-ded");
    var gross = due + leavePay + salary + notice;
    var ded = advances + loans + otherDed;
    show(form, {
      title: "المخالصة النهائية",
      rows: [
        ["مكافأة نهاية الخدمة", money(due)],
        ["بدل الإجازات", money(leavePay)],
        ["رواتب مستحقة", money(salary)],
        ["تعويض الإشعار", money(notice)],
        ["إجمالي المستحقات", money(gross), "sub"],
        ["سلف ومسحوبات", "− " + money(advances)],
        ["أقساط قروض", "− " + money(loans)],
        ["خصومات أخرى", "− " + money(otherDed)],
        ["الصافي المستحق للموظف", money(Math.max(0, gross - ded)), "total"]
      ],
      note: "المادة 88 تجيز لصاحب العمل حسم الدين المستحق له بسبب العمل من المستحقات. احتفظ بنسخة موقعة من المخالصة، وتأكد أن كل بند فيها مطابق لما استلمته فعليًا."
    });
  }

  /* ============ 15) الكويت ============ */
  function calcKuwait(form) {
    var wage = num("wage"), years = num("years"), type = val("wtype"), reason = val("reason");
    var monthly = type === "monthly" ? wage : wage * 30;
    var first = Math.min(years, 5), rest = Math.max(0, years - 5);
    var perMonth = type === "monthly" ? 1 : 1;
    var firstDays = type === "monthly" ? 15 : 10;
    var restDays = type === "monthly" ? 30 : 15;
    var award = monthly / 30 * (firstDays * first + restDays * rest);
    var cap = monthly * (type === "monthly" ? 18 : 12);
    var capped = Math.min(award, cap);
    var factor = 1;
    if (reason === "resign") {
      factor = years < 3 ? 0 : years < 5 ? 0.5 : years < 10 ? 2 / 3 : 1;
    }
    var due = capped * factor;
    show(form, {
      title: "مكافأة نهاية الخدمة — الكويت",
      rows: [
        ["الأجر الشهري المعتمد", money(monthly)],
        ["سنوات الخدمة", fmt(years, 2) + " سنة"],
        ["نسبة الاستحقاق", pct(factor * 100, 0)],
        ["المكافأة قبل الحد الأقصى", money(award), "sub"],
        ["الحد الأقصى النظامي", money(cap), "sub"],
        ["المكافأة المستحقة", money(due), "total"]
      ],
      note: "المادة 51 من قانون العمل الكويتي: للعامل الشهري 15 يومًا عن كل سنة من الخمس الأولى وشهر عن كل سنة تالية بحد أقصى أجر سنة ونصف؛ وللعامل اليومي 10 أيام ثم 15 يومًا بحد أقصى أجر سنة. والمادة 53 تخفض الاستحقاق عند الاستقالة."
    });
  }

  /* ============ 16) الإمارات ============ */
  function calcUae(form) {
    var basic = num("basic"), years = num("years");
    var daily = basic / 30;
    var first = Math.min(years, 5), rest = Math.max(0, years - 5);
    var award = daily * (21 * first + 30 * rest);
    var cap = basic * 24;
    var due = years < 1 ? 0 : Math.min(award, cap);
    show(form, {
      title: "مكافأة نهاية الخدمة — الإمارات",
      rows: [
        ["الأجر الأساسي الشهري", money(basic)],
        ["الأجر اليومي", money(daily)],
        ["سنوات الخدمة", fmt(years, 2) + " سنة"],
        ["المكافأة قبل الحد الأقصى", money(award), "sub"],
        ["الحد الأقصى (أجر سنتين)", money(cap), "sub"],
        ["المكافأة المستحقة", money(due), "total"]
      ],
      note: "المادة 51 من المرسوم بقانون اتحادي 33/2021: 21 يومًا من الأجر الأساسي عن كل سنة من الخمس الأولى و30 يومًا عن كل سنة تالية، بحد أقصى أجر سنتين، ولا تُستحق قبل إتمام سنة خدمة متصلة."
    });
  }

  /* ============ 17) قطر والبحرين وعمان ============ */
  function calcGulf3(form) {
    var c = val("country"), wage = num("wage"), years = num("years");
    var rows = [], note = "", due = 0;
    if (c === "qa") {
      due = wage * 21 / 30 * years;
      rows = [
        ["الأجر الشهري المعتمد", money(wage)],
        ["سنوات الخدمة", fmt(years, 2) + " سنة"],
        ["الاستحقاق", "3 أسابيع (21 يومًا) عن كل سنة كحد أدنى"],
        ["المكافأة المستحقة", money(years >= 1 ? due : 0), "total"]
      ];
      note = "المادة 54 من قانون العمل القطري 14/2004: مكافأة لا تقل عن أجر ثلاثة أسابيع عن كل سنة خدمة، وتُستحق عن كسور السنة بنسبة المدة، لمن أتم سنة خدمة على الأقل، سواء انتهت العلاقة بالاستقالة أو بالإنهاء.";
    } else if (c === "bh") {
      var first3 = Math.min(years, 3), rest = Math.max(0, years - 3);
      due = wage * (0.5 * first3 + 1 * rest);
      rows = [
        ["الأجر الأساسي + العلاوة الاجتماعية", money(wage)],
        ["سنوات الخدمة", fmt(years, 2) + " سنة"],
        ["نصف شهر عن كل سنة من الثلاث الأولى", money(wage * 0.5 * first3), "sub"],
        ["شهر عن كل سنة تالية", money(wage * rest), "sub"],
        ["المكافأة المستحقة", money(due), "total"]
      ];
      note = "المادة 116 من قانون العمل البحريني 36/2012: نصف شهر عن كل سنة من السنوات الثلاث الأولى وشهر عن كل سنة تالية، ويُحسب على الأجر الأساسي الأخير مضافًا إليه العلاوة الاجتماعية (المادة 47). لغير البحرينيين المؤمن عليهم تُصرف المكافأة عبر الهيئة العامة للتأمين الاجتماعي.";
    } else {
      var pre = num("pre-years");
      var post = Math.max(0, years - pre);
      var preAward = wage * (15 / 30) * Math.min(pre, 3) + wage * Math.max(0, pre - 3);
      var postAward = wage * post;
      due = preAward + postAward;
      rows = [
        ["الأجر الأساسي الشهري", money(wage)],
        ["سنوات الخدمة", fmt(years, 2) + " سنة"],
        ["خدمة قبل 1 أغسطس 2023", fmt(pre, 2) + " سنة", "sub"],
        ["مكافأة المدة السابقة (15 يومًا لأول 3 سنوات ثم شهر)", money(preAward), "sub"],
        ["مكافأة المدة اللاحقة (شهر لكل سنة)", money(postAward), "sub"],
        ["المكافأة المستحقة", money(due), "total"]
      ];
      note = "قانون العمل العماني الصادر بالمرسوم السلطاني 53/2023 (المادة 61): أجر شهر أساسي عن كل سنة خدمة. السنوات السابقة لنفاذ القانون تُحسب بالمعدل القديم: 15 يومًا عن كل سنة من السنوات الثلاث الأولى وشهر عن كل سنة بعدها.";
    }
    show(form, { title: "نتيجة الحساب", rows: rows, note: note });
  }

  /* ============ 18) مصر ============ */
  function calcEgypt(form) {
    var wage = num("wage"), years = num("years"), mode = val("mode");
    var rows, due;
    if (mode === "stat") {
      var first5 = Math.min(years, 5), rest = Math.max(0, years - 5);
      due = wage * (0.5 * first5 + 1 * rest);
      rows = [
        ["الأجر الشهري الأخير", money(wage)],
        ["سنوات الخدمة بعد سن الستين", fmt(years, 2) + " سنة"],
        ["نصف شهر عن الخمس الأولى", money(wage * 0.5 * first5), "sub"],
        ["شهر عن كل سنة تالية", money(wage * rest), "sub"],
        ["المكافأة المستحقة", money(due), "total"]
      ];
    } else {
      var rate = num("rate");
      due = wage * rate * years;
      rows = [
        ["الأجر الشهري الأخير", money(wage)],
        ["سنوات الخدمة", fmt(years, 2) + " سنة"],
        ["المتفق عليه", fmt(rate, 2) + " شهر عن كل سنة"],
        ["المكافأة المستحقة", money(due), "total"]
      ];
    }
    show(form, {
      title: "نتيجة الحساب",
      rows: rows,
      note: "المادة 172 من قانون العمل المصري 14 لسنة 2025: تُستحق المكافأة عن مدة العمل بعد سن الستين بواقع نصف شهر عن كل سنة من الخمس الأولى وشهر عن كل سنة تالية، إذا لم تكن لك حقوق عن هذه المدة وفق قانون التأمينات. العامل المؤمن عليه تكون حقوقه الأساسية من التأمينات الاجتماعية."
    });
  }

  var CALCS = {
    saudi_eos: calcSaudiEos,
    compare: calcCompare,
    compare_cases: calcCompareCases,
    gov: calcGov,
    dues: calcDues,
    qiwa: calcQiwa,
    nitaqat: calcNitaqat,
    saudization: calcSaudization,
    net: calcNet,
    gosi: calcGosi,
    retire: calcRetire,
    leave: calcLeave,
    overtime: calcOvertime,
    housing: calcHousing,
    settle: calcSettle,
    kuwait: calcKuwait,
    uae: calcUae,
    gulf3: calcGulf3,
    egypt: calcEgypt
  };


  /* ============ حاسبة المقارنة: استقالة / إنهاء / فصل غير مشروع ============ */
  function calcCompareCases(form) {
    var w = wageOf();
    var sv = service(date("start"), date("end"));
    if (!sv) { show(form, { warn: "أدخل تاريخ بداية وتاريخ نهاية صحيحين، على أن تكون النهاية بعد البداية." }); return; }
    if (!(w.wage > 0)) { show(form, { warn: "أدخل الراتب الأساسي أولًا (رقم أكبر من صفر)." }); return; }
    var a = saudiAward(w.wage, sv.years);
    if (!isFinite(a.full)) { show(form, { warn: "تعذّر الحساب بهذه المدخلات. راجع الأرقام والتواريخ." }); return; }
    var leaveDays = num("leave-days");
    if (!(leaveDays >= 0)) leaveDays = 0;
    var leavePay = leaveDays * w.wage / 30;
    var fResign = reasonFactor("resign", sv.years);
    var aResign = a.full * fResign;
    var aTerm = a.full * reasonFactor("terminate", sv.years);
    var contract = val("contract");
    var isOpen = contract === "open";
    var art77 = isOpen ? Math.max((w.wage / 30) * 15 * sv.years, w.wage * 2) : 0;
    var aUnlawful = aTerm + art77;
    var totResign = aResign + leavePay;
    var totTerm = aTerm + leavePay;
    var totUnlawful = aUnlawful + leavePay;
    var L1 = ' data-label="استقالة"', L2 = ' data-label="إنهاء من الشركة"', L3 = ' data-label="فصل غير مشروع"';
    var table, rows, note, warn = null;
    if (isOpen) {
      table = '<table class="cmp"><thead><tr><th>البند</th><th>لو استقلت</th><th>لو أنهت الشركة العقد</th><th>لو فُصلت بدون سبب مشروع</th></tr></thead><tbody>'
        + '<tr><td>مدة الخدمة</td><td colspan="3">' + serviceText(sv) + ' (' + fmt(sv.years, 2) + ' سنة)</td></tr>'
        + '<tr><td>المكافأة كاملة (المادة 84)</td><td colspan="3">' + money(a.full) + '</td></tr>'
        + '<tr><td>نسبة الاستحقاق (المادة 85)</td><td' + L1 + '>' + pct(fResign * 100, 0) + '</td><td' + L2 + '>100%</td><td' + L3 + '>100%</td></tr>'
        + '<tr><td>مكافأة نهاية الخدمة</td><td' + L1 + '>' + money(aResign) + '</td><td' + L2 + '>' + money(aTerm) + '</td><td' + L3 + '>' + money(aTerm) + '</td></tr>'
        + '<tr><td>تعويض المادة 77 (تقديري)</td><td' + L1 + '>—</td><td' + L2 + '>—</td><td' + L3 + '>' + money(art77) + '</td></tr>'
        + '<tr><td>بدل الإجازات</td><td' + L1 + '>' + money(leavePay) + '</td><td' + L2 + '>' + money(leavePay) + '</td><td' + L3 + '>' + money(leavePay) + '</td></tr>'
        + '<tr class="cmp-total"><td>الإجمالي</td><td' + L1 + '>' + money(totResign) + '</td><td' + L2 + '>' + money(totTerm) + '</td><td' + L3 + '>' + money(totUnlawful) + '</td></tr>'
        + '</tbody></table>';
      rows = [
        ["الفرق بين الاستقالة والإنهاء", money(totTerm - totResign), "total"],
        ["الفرق بين الفصل غير المشروع والإنهاء", money(totUnlawful - totTerm), "sub"]
      ];
      note = "تعويض المادة 77 تقديري للعقود غير محددة المدة (أجر 15 يومًا عن كل سنة، بحد أدنى أجر شهرين)، ويُضاف إلى المكافأة لا بدلًا منها. النتيجة تقديرية ولا تُعد قرارًا نظاميًا.";
    } else {
      table = '<table class="cmp"><thead><tr><th>البند</th><th>لو استقلت</th><th>لو أنهت الشركة العقد</th></tr></thead><tbody>'
        + '<tr><td>مدة الخدمة</td><td colspan="2">' + serviceText(sv) + ' (' + fmt(sv.years, 2) + ' سنة)</td></tr>'
        + '<tr><td>المكافأة كاملة (المادة 84)</td><td colspan="2">' + money(a.full) + '</td></tr>'
        + '<tr><td>نسبة الاستحقاق (المادة 85)</td><td' + L1 + '>' + pct(fResign * 100, 0) + '</td><td' + L2 + '>100%</td></tr>'
        + '<tr><td>مكافأة نهاية الخدمة</td><td' + L1 + '>' + money(aResign) + '</td><td' + L2 + '>' + money(aTerm) + '</td></tr>'
        + '<tr><td>بدل الإجازات</td><td' + L1 + '>' + money(leavePay) + '</td><td' + L2 + '>' + money(leavePay) + '</td></tr>'
        + '<tr class="cmp-total"><td>الإجمالي</td><td' + L1 + '>' + money(totResign) + '</td><td' + L2 + '>' + money(totTerm) + '</td></tr>'
        + '</tbody></table>';
      rows = [["الفرق بين الاستقالة والإنهاء", money(totTerm - totResign), "total"]];
      note = contract === "fixed"
        ? "تقدير تعويض المادة 77 غير معروض وغير مضاف إلى الإجمالي، لأن في العقود محددة المدة يُحسب على أجر المدة المتبقية من العقد ويحتاج إدخال المدة المتبقية. النتيجة تقديرية ولا تُعد قرارًا نظاميًا."
        : "لم يتم اختيار نوع العقد، فلم يُعرض تقدير تعويض المادة 77 ولم يُضف إلى الإجمالي. اختر «غير محدد المدة» لعرض التقدير، واعلم أن العقد محدد المدة يُحسب تعويضه على أجر المدة المتبقية.";
    }
    if (sv.years < 2 && fResign === 0) warn = "خدمتك أقل من سنتين: الاستقالة لا تستحق مكافأة وفق المادة 85، بينما الإنهاء من صاحب العمل يستحقها كاملة.";
    show(form, {
      title: "مقارنة الحالات الثلاث",
      warn: warn,
      table: table,
      rows: rows,
      note: note
    });
  }

  function run(form) {
    var name = form.getAttribute("data-calc");
    var fn = CALCS[name];
    if (!fn) return;
    CUR = form.getAttribute("data-cur") || "ر.س";
    try { fn(form); } catch (e) { /* تجاهل */ }
    var c = form.getAttribute("data-country");
    if (name === "gulf3") {
      var pre = document.getElementById("pre-wrap");
      if (pre) pre.style.display = document.getElementById("country").value === "om" ? "" : "none";
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var forms = document.querySelectorAll("form[data-calc]");
    Array.prototype.forEach.call(forms, function (form) {
      run(form);
      form.addEventListener("submit", function (e) { e.preventDefault(); run(form); });
      form.addEventListener("input", function () { run(form); });
      form.addEventListener("change", function () { run(form); });
      var btn = form.querySelector("[data-run]");
      if (btn) btn.addEventListener("click", function (e) { e.preventDefault(); run(form); });
    });
  });
})();

/* ===== طبقة إضافات واجهة (هجري/ميلادي، طباعة ومشاركة، الشريحة الجاية، تعويض 77) ===== */
(function () {
  function el(tag, attrs, txt) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (txt) e.textContent = txt;
    return e;
  }
  function hijriToGregorian(hy, hm, hd) {
    var jd = Math.floor((11 * hy + 3) / 30) + 354 * hy + 30 * hm - Math.floor((hm - 1) / 2) + hd + 1948440 - 385;
    var l = jd + 68569;
    var n = Math.floor(4 * l / 146097); l = l - Math.floor((146097 * n + 3) / 4);
    var i = Math.floor(4000 * (l + 1) / 1461001); l = l - Math.floor(1461 * i / 4) + 31;
    var j = Math.floor(80 * l / 2447); var day = l - Math.floor(2447 * j / 80);
    l = Math.floor(j / 11); var month = j + 2 - 12 * l; var year = 100 * (n - 49) + i + l;
    return { y: year, m: month, d: day };
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function setDateField(form, id, hy, hm, hd) {
    var target = form.querySelector("#" + id);
    if (!target) return;
    if (!hy || !hm || !hd) return;
    var g = hijriToGregorian(hy, hm, hd);
    target.value = g.y + "-" + pad(g.m) + "-" + pad(g.d);
    target.dispatchEvent(new Event("input", { bubbles: true }));
    target.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function hijriRow(form, id, label) {
    var wrap = el("div", { "class": "extras-row" });
    wrap.appendChild(el("span", { "class": "extras-label" }, label + " (هجري):"));
    var vals = {};
    ["سنة", "شهر", "يوم"].forEach(function (ph, idx) {
      var inp = el("input", { type: "number", min: "1300", max: "1500", inputmode: "numeric", "class": "extras-inp", placeholder: ph });
      if (idx > 0) { inp.min = "1"; inp.max = "12"; }
      if (idx === 2) { inp.max = "30"; }
      inp.addEventListener("change", function () {
        setDateField(form, id, +vals.y.value, +vals.m.value, +vals.d.value);
      });
      vals[["y", "m", "d"][idx]] = inp;
      wrap.appendChild(inp);
    });
    wrap.appendChild(el("span", { "class": "extras-note" }, "يُحوَّل تلقائيًا؛ قد يختلف يومًا واحدًا"));
    return wrap;
  }
  function shareEncode(form) {
    var data = {};
    Array.prototype.forEach.call(form.elements, function (f) {
      if (!f.id && !f.name) return;
      if (f.type === "checkbox") data[f.id || f.name] = f.checked ? 1 : 0;
      else if (f.type !== "button" && f.type !== "submit") data[f.id || f.name] = f.value;
    });
    try { return btoa(unescape(encodeURIComponent(JSON.stringify(data)))); } catch (e) { return ""; }
  }
  function shareApply(form) {
    var m = /(?:^|[#&])s=([^&]+)/.exec(location.hash || "");
    if (!m) return false;
    var data;
    try { data = JSON.parse(decodeURIComponent(escape(atob(m[1])))); } catch (e) { return false; }
    Object.keys(data).forEach(function (k) {
      var f = form.querySelector("#" + k);
      if (!f) return;
      if (f.type === "checkbox") f.checked = !!data[k]; else f.value = data[k];
    });
    return true;
  }
  function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
  function tierInfo(form) {
    var s = form.querySelector("#start");
    if (!s || !s.value) return null;
    var start = new Date(s.value + "T00:00:00");
    if (isNaN(start)) return null;
    var e = form.querySelector("#end");
    var ref = (e && e.value) ? new Date(e.value + "T00:00:00") : new Date();
    if (isNaN(ref) || ref <= start) return null;
    var years = daysBetween(start, ref) / 365;
    var marks = [[2, "الثلث (سنتان)"], [5, "الثلثان (خمس سنوات)"], [10, "المكافأة كاملة (عشر سنوات)"]];
    for (var i = 0; i < marks.length; i++) {
      if (years < marks[i][0]) {
        var target = new Date(start.getTime());
        target.setFullYear(target.getFullYear() + marks[i][0]);
        var d = daysBetween(ref, target);
        return "شريحتك الجاية: " + marks[i][1] + " — باقي " + d + " يومًا (بتاريخ " + target.toLocaleDateString("ar-EG") + ")";
      }
    }
    return "أنت في الشريحة الأعلى: المكافأة كاملة عند الاستقالة.";
  }
  function art77Estimate(form) {
    var w = 0;
    ["basic", "housing", "inc-allow", "other"].forEach(function (id) {
      var f = form.querySelector("#" + id);
      if (f && f.value) w += parseFloat(String(f.value).replace(/[^\d.]/g, "")) || 0;
    });
    var s = form.querySelector("#start"), e = form.querySelector("#end");
    if (!w || !s || !s.value) return "";
    var start = new Date(s.value + "T00:00:00");
    var ref = (e && e.value) ? new Date(e.value + "T00:00:00") : new Date();
    if (isNaN(start) || isNaN(ref) || ref <= start) return "";
    var years = daysBetween(start, ref) / 365;
    var comp = (w / 30) * 15 * years;
    var min = w * 2;
    var val = Math.max(comp, min);
    return "تعويض المادة 77 (تقديري، غير مضاف إلى النتيجة): " + Math.round(val).toLocaleString("en-US") + " — 15 يومًا عن كل سنة، بحد أدنى أجر شهرين";
  }
  function enhance(form) {
    if (form.dataset.extrasDone) return;
    form.dataset.extrasDone = "1";
    var box = el("div", { "class": "extras" });
    var hasStart = !!form.querySelector("#start");
    if (hasStart) {
      box.appendChild(hijriRow(form, "start", "تاريخ البداية"));
      if (form.querySelector("#end")) box.appendChild(hijriRow(form, "end", "تاريخ النهاية"));
    }
    var info = el("div", { "class": "extras-info" });
    box.appendChild(info);
    var actions = el("div", { "class": "extras-actions" });
    var printBtn = el("button", { type: "button", "class": "extras-btn" }, "طباعة / حفظ PDF");
    printBtn.addEventListener("click", function () { window.print(); });
    actions.appendChild(printBtn);
    var shareBtn = el("button", { type: "button", "class": "extras-btn" }, "نسخ لينك النتيجة");
    shareBtn.addEventListener("click", function () {
      var code = shareEncode(form);
      if (!code) return;
      var url = location.origin + location.pathname + "#s=" + code;
      try { history.replaceState(null, "", "#s=" + code); } catch (e) {}
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { shareBtn.textContent = "تم نسخ اللينك"; setTimeout(function () { shareBtn.textContent = "نسخ لينك النتيجة"; }, 2000); });
      } else { shareBtn.textContent = "اللينك في شريط العنوان"; }
    });
    actions.appendChild(shareBtn);
    box.appendChild(actions);
    box.appendChild(el("div", { "class": "extras-note" }, "تنبيه: لينك النتيجة بيحتوي على الأرقام اللي كتبتها (زي الراتب والتواريخ). متشاركوش مع حد مش عايزه يشوف راتبك."));
    var art = el("div", { "class": "extras-art77" });
    if (hasStart && form.querySelector("#reason")) {
      var cb = el("input", { type: "checkbox", id: "art77toggle" });
      var lbl = el("label", { "for": "art77toggle", "class": "extras-label" }, " الإنهاء غير مشروع (تقدير تعويض المادة 77)");
      art.appendChild(cb); art.appendChild(lbl);
      var line = el("div", { "class": "extras-note" });
      art.appendChild(line);
      var upd = function () { line.textContent = cb.checked ? art77Estimate(form) : ""; };
      cb.addEventListener("change", upd);
      form.addEventListener("input", upd);
    }
    box.appendChild(art);
    form.appendChild(box);
    var out = form.querySelector("#out");
    var refresh = function () { var t = tierInfo(form); info.textContent = t || ""; };
    form.addEventListener("input", refresh);
    form.addEventListener("change", refresh);
    form.addEventListener("submit", refresh);
    refresh();
    if (shareApply(form)) {
      var btn = form.querySelector("[data-run]");
      if (btn) btn.click(); else form.dispatchEvent(new Event("submit", { bubbles: true }));
    }
  }
  function boot() {
    var hasCalc = !!document.querySelector("form[data-calc]");
    if (hasCalc) document.body.classList.add("has-calc");
    var style = el("style");
    style.textContent = "@media print{body>header,body>footer,.crumbs,.extras,.sources,.related,.faq,.ad-slot{display:none!important}"
      + "body.has-calc .prose,body.has-calc .page-head p,body.has-calc .note-inline,body.has-calc form.calc label,body.has-calc form.calc .grid2,body.has-calc form.calc .check,body.has-calc form.calc .btn{display:none!important}"
      + "#out{display:block!important;box-shadow:none!important}table.cmp{font-size:11px}table.cmp th,table.cmp td{padding:4px}}";
    document.head.appendChild(style);
    Array.prototype.forEach.call(document.querySelectorAll("form[data-calc]"), function (form) {
      try { enhance(form); } catch (e) {}
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
