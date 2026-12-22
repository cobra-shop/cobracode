/* حاسبات — محرك حاسبات الدفعة الثانية (JavaScript بدون مكتبات) */
(function () {
  "use strict";
  var CUR = "ر.س";
  function $(id) { return document.getElementById(id); }
  function num(id) {
    var el = $(id); if (!el) return 0;
    var v = String(el.value).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(/[^\d.\-]/g, "");
    var n = parseFloat(v); return isNaN(n) ? 0 : n;
  }
  function val(id) { var el = $(id); return el ? el.value : ""; }
  function checked(id) { var el = $(id); return !!(el && el.checked); }
  function d(id) {
    var el = $(id); if (!el || !el.value) return null;
    var p = el.value.split("-"); if (p.length !== 3) return null;
    var dt = new Date(+p[0], +p[1] - 1, +p[2]); return isNaN(dt.getTime()) ? null : dt;
  }
  function fmt(x, dd) {
    if (!isFinite(x)) return "—";
    dd = (dd === undefined) ? 2 : dd;
    var r = Math.round(x * Math.pow(10, dd)) / Math.pow(10, dd);
    return r.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: dd });
  }
  function money(x) { return fmt(x) + " " + CUR; }
  function pct(x, dd) { return fmt(x, dd === undefined ? 1 : dd) + "%"; }
  function daysBetween(a, b) { return Math.round((b.getTime() - a.getTime()) / 86400000); }
  function arDate(dt) { return dt ? dt.toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" }) : "—"; }
  function sv(s, e) {
    if (!s || !e || e <= s) return null;
    var y = e.getFullYear() - s.getFullYear(), m = e.getMonth() - s.getMonth(), dd = e.getDate() - s.getDate();
    if (dd < 0) { m--; dd += new Date(e.getFullYear(), e.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    if (dd >= 28) { m += 1; dd = 0; }
    if (m >= 12) { y += 1; m -= 12; }
    var days = daysBetween(s, e);
    return { y: y, m: m, d: dd, days: days, years: days / 365.25 };
  }
  function svText(v) {
    if (!v) return "—";
    var p = [];
    if (v.y) p.push(v.y + (v.y === 1 ? " سنة" : v.y === 2 ? " سنتان" : " سنوات"));
    if (v.m) p.push(v.m + (v.m === 1 ? " شهر" : " أشهر"));
    if (v.d) p.push(v.d + (v.d === 1 ? " يوم" : " أيام"));
    return p.length ? p.join(" و") : "أقل من يوم";
  }
  function award(wage, years) {
    var first = 0.5 * wage * Math.min(years, 5);
    var rest = wage * Math.max(0, years - 5);
    return { first: first, rest: rest, full: first + rest };
  }
  function resignFactor(y) { if (y < 2) return 0; if (y <= 5) return 1 / 3; if (y < 10) return 2 / 3; return 1; }
  function show(form, data) {
    var box = form.querySelector(".result"); if (!box) return;
    var html = "";
    if (data.title) html += "<h3>" + data.title + "</h3>";
    if (data.warn) html += '<div class="warnbox">' + data.warn + "</div>";
    html += '<div class="rows">';
    (data.rows || []).forEach(function (r) {
      html += '<div class="row ' + (r[2] || "") + '"><span class="k">' + r[0] + '</span><span class="v">' + r[1] + "</span></div>";
    });
    html += "</div>";
    if (data.note) html += '<p class="note-inline">' + data.note + "</p>";
    box.innerHTML = html; box.hidden = false;
  }

  /* 1 — تعويض الفصل التعسفي (المادة 77) */
  function calcUnfair(form) {
    var wage = num("wage"), s = d("start"), e = d("end");
    var v = sv(s, e);
    if (!v) { show(form, { warn: "أدخل تاريخ بداية ونهاية صحيحين (النهاية بعد البداية)." }); return; }
    var type = val("type"), remain = num("remain");
    var fifteen = wage / 2 * v.years;
    var remaining = wage * remain;
    var min = wage * 2;
    var comp, basis;
    if (type === "fixed") { comp = Math.max(remaining, min); basis = "أجر المدة الباقية من العقد (المادة 77/2)"; }
    else { comp = Math.max(fifteen, min); basis = "أجر 15 يومًا عن كل سنة خدمة (المادة 77/1)"; }
    var eos = award(wage, v.years).full;
    var notice = wage / 30 * 60;
    var rows = [
      ["مدة الخدمة", svText(v) + " (" + fmt(v.years, 2) + " سنة)"],
      ["الأجر الشهري الأخير", money(wage)],
      ["أساس الحساب", basis, "sub"],
      ["التعويض قبل تطبيق الحد الأدنى", money(type === "fixed" ? remaining : fifteen), "sub"],
      ["الحد الأدنى النظامي (أجر شهرين)", money(min), "sub"],
      ["تعويض الإنهاء غير المشروع المستحق", money(comp), "total"],
      ["مكافأة نهاية الخدمة (تُستحق كاملة عند الإنهاء)", money(eos)],
      ["بدل الإشعار (60 يومًا إذا لم تُراعَ المهلة)", money(notice)],
      ["الإجمالي التقديري المطالب به", money(comp + eos + notice), "total"]
    ];
    if (checked("clause")) rows.push(["شرط تعويض في العقد", "انتبه: التعويض الاتفاقي قد يحل محل تعويض المادة 77", "sub"]);
    show(form, {
      title: "نتيجة الحساب", rows: rows,
      note: "المادة 77 تمنح التعويض للطرف المتضرر ولا تُطبَّق تلقائيًا: تحتاج إثبات أن الإنهاء وقع بغير سبب مشروع، ويقدّرها القاضي أو اتفاق التسوية. الأرقام هنا تقديرية."
    });
  }

  /* 2 — بدل الإشعار (المادتان 75 و76) */
  function calcNotice(form) {
    var wage = num("wage"), who = val("who"), pay = val("pay");
    var required = (pay === "monthly") ? (who === "employer" ? 60 : 30) : 30;
    var nd = d("notice-date"), ld = d("last-day");
    var actual = (nd && ld && ld > nd) ? daysBetween(nd, ld) : 0;
    var shortDays = Math.max(0, required - actual);
    var daily = wage / 30;
    var rows = [
      ["نوع الأجر", pay === "monthly" ? "أجر شهري" : "أجر غير شهري", "sub"],
      ["الطرف الذي أنهى العقد", who === "employer" ? "صاحب العمل" : "العامل", "sub"],
      ["المهلة النظامية المطلوبة", fmt(required, 0) + " يومًا"],
      ["المهلة التي أُعطيت فعلًا", fmt(actual, 0) + " يومًا"],
      ["أجر اليوم", money(daily), "sub"],
      ["قيمة المدة الناقصة", money(daily * shortDays)],
      ["بدل الإشعار المستحق", money(daily * shortDays), "total"]
    ];
    if (!nd || !ld) rows.push(["ملاحظة", "أدخل تاريخ الإشعار وتاريخ آخر يوم عمل لحساب المدة الفعلية", "sub"]);
    show(form, {
      title: "نتيجة الحساب", rows: rows,
      note: "المادة 75 (بعد تعديل المرسوم الملكي م/44): الإشعار 30 يومًا إذا كان الإنهاء من العامل و60 يومًا إذا كان من صاحب العمل لمن يتقاضى أجرًا شهريًا، و30 يومًا لمن يتقاضى أجرًا غير شهري. والمادة 76 توجب دفع أجر المهلة كاملة إذا لم يُراعَ الإشعار."
    });
  }

  /* 3 — خصم الغياب والتأخير */
  function calcAbsence(form) {
    var wage = num("wage"), mdays = num("month-days") || 30, hours = num("work-hours") || 8;
    var abs = num("absence-days"), late = num("late-hours"), other = num("other");
    var daily = wage / mdays, hourly = daily / hours;
    var absDed = daily * abs, lateDed = hourly * late;
    var total = absDed + lateDed + other;
    var cap = wage / 2;
    var rows = [
      ["أجر اليوم", money(daily)],
      ["أجر الساعة", money(hourly), "sub"],
      ["خصم أيام الغياب (" + fmt(abs, 0) + " يوم)", money(absDed)],
      ["خصم ساعات التأخير (" + fmt(late, 1) + " ساعة)", money(lateDed)],
      ["خصومات أخرى (سلف، جزاءات)", money(other), "sub"],
      ["إجمالي المحسوم", money(total), "total"],
      ["الراتب المستحق بعد الخصم", money(Math.max(0, wage - total)), "total"],
      ["الحد الأعلى للمحسوم (نصف الأجر — المادة 93)", money(cap), "sub"]
    ];
    var warn = total > cap ? "إجمالي المحسوم يتجاوز نصف أجرك الشهري. المادة 93 تمنع تجاوز هذه النسبة إلا بموافقة أو حكم." : "";
    show(form, {
      title: "نتيجة الحساب", rows: rows, warn: warn,
      note: "خصم الغياب ليس جزاءً تأديبيًا بل عدم استحقاق أجر عن أيام لم تُعمل فيها، ويُحسب عادةً بقسمة الراتب على 30 يومًا. أما الجزاءات (المادة 66) والخصومات الاختيارية فتحكمها المواد 92 و93."
    });
  }

  /* 4 — إجازة الوضع (المادة 151) */
  function calcMaternity(form) {
    var wage = num("wage"), due = d("due");
    if (!due) { show(form, { warn: "أدخل التاريخ المتوقع للوضع." }); return; }
    var earliest = new Date(due.getTime() - 28 * 86400000);
    var paidEnd = new Date(due.getTime() + 42 * 86400000);
    var totalDays = 84;
    var extra = checked("extra") ? wage : 0;
    var sick = checked("sick") ? wage : 0;
    var rows = [
      ["أقصى بداية للإجازة (4 أسابيع قبل الوضع)", arDate(earliest)],
      ["التاريخ المتوقع للوضع", arDate(due), "sub"],
      ["نهاية الأسابيع الستة الوجوبية بعد الوضع", arDate(paidEnd)],
      ["مدة الإجازة المدفوعة", "12 أسبوعًا (" + totalDays + " يومًا) بأجر كامل"],
      ["قيمة أجر الإجازة المدفوعة", money(wage / 30 * totalDays)],
      ["التمديد شهرًا بدون أجر (اختياري)", money(extra), "sub"],
      ["إجازة الطفل المريض أو من ذوي الإعاقة (شهر بأجر)", money(sick), "sub"],
      ["إجمالي المدفوع عن فترة الإجازة", money(wage / 30 * totalDays + extra + sick), "total"]
    ];
    show(form, {
      title: "نتيجة الحساب", rows: rows,
      note: "المادة 151: إجازة وضع 12 أسبوعًا بأجر كامل، منها ستة أسابيع وجوبية بعد الوضع، وتوزّع الستة الأخرى بحد أقصى أربعة أسابيع قبل التاريخ المرجح للوضع. الإجازة لا تقطع الخدمة ولا تُخصم من الإجازة السنوية."
    });
  }

  /* 5 — العمالة المنزلية (لائحة 1434، المادة 22) */
  function calcDomestic(form) {
    var wage = num("wage"), s = d("start"), e = d("end");
    var v = sv(s, e);
    if (!v) { show(form, { warn: "أدخل تاريخ بداية ونهاية العلاقة التعاقدية." }); return; }
    var blocks = Math.floor(v.years / 4);
    var full = blocks * wage;
    var prorata = (v.years / 4) * wage;
    var rows = [
      ["مدة الخدمة", svText(v) + " (" + fmt(v.years, 2) + " سنة)"],
      ["الأجر الشهري الأخير", money(wage)],
      ["عدد دورات الأربع سنوات الكاملة", fmt(blocks, 0) + " دورة", "sub"],
      ["المكافأة عن الدورات الكاملة (أجر شهر لكل 4 سنوات)", money(full), "total"],
      ["تقدير نسبي لكسور المدة (غير منصوص عليه صراحة)", money(prorata), "sub"],
      ["أجر الشهر الأخير + المكافأة (تقديري)", money(wage + full), "total"]
    ];
    show(form, {
      title: "نتيجة الحساب", rows: rows,
      note: "المادة 22 من لائحة عمال الخدمة المنزلية: مكافأة نهاية الخدمة أجر شهر عن كل أربع سنوات متتالية، ويُتخذ الأجر الأخير أساسًا، وتُؤدى عند انتهاء العلاقة. النص لا يفصّل كسور المدة، لذلك اعتُبر التقدير النسبي تقديرًا لا حقًا مؤكدًا."
    });
  }

  /* 6 — بدل النقل */
  function calcTransport(form) {
    var basic = num("basic"), allow = num("allowance"), wd = num("work-days") || 22, cost = num("daily-cost");
    var monthly = wd * cost;
    var diff = allow - monthly;
    var year = diff * 12;
    var rows = [
      ["تكلفة المواصلات الشهرية التقديرية", money(monthly)],
      ["بدل النقل المدفوع", money(allow), "sub"],
      ["الفرق الشهري", money(diff), "total"],
      ["الفرق السنوي", money(year), "sub"],
      ["الراتب الإجمالي (أساسي + بدل النقل)", money(basic + allow)]
    ];
    show(form, {
      title: "نتيجة الحساب", rows: rows,
      note: "المادة 148 توجب على صاحب العمل توفير وسيلة الانتقال من السكن أو نقطة التجمع إلى العمل وإعادته يوميًا إذا لم تكن المواصلات المنتظمة تصل إلى مكان العمل في مواعيد مناسبة. ولا تحدد نسبة ثابتة لبدل النقل في القطاع الخاص."
    });
  }

  /* 7 — أجر الساعة والأجر اليومي */
  function calcHourly(form) {
    var wage = num("wage"), md = num("month-days") || 30, wh = num("work-hours") || 8, ot = num("ot-hours");
    var daily = wage / md, hourly = daily / wh;
    var otPay = hourly * 1.5 * ot;
    var rows = [
      ["أجر اليوم", money(daily)],
      ["أجر الساعة العادية", money(hourly), "total"],
      ["أجر الساعة الإضافية (×1.5)", money(hourly * 1.5)],
      ["قيمة الساعات الإضافية (" + fmt(ot, 1) + " ساعة)", money(otPay)],
      ["الراتب مع الساعات الإضافية", money(wage + otPay), "total"]
    ];
    show(form, {
      title: "نتيجة الحساب", rows: rows,
      note: "التحويل الشائع: الراتب الشهري ÷ 30 = أجر اليوم، ثم ÷ 8 ساعات = أجر الساعة، وفق ساعات العمل النظامية (المادة 98). والساعة الإضافية تُحسب بأجر الساعة مضافًا إليه 50%."
    });
  }

  /* 8 — فترة التجربة (المادتان 53 و54) */
  function calcProbation(form) {
    var s = d("start"), pd = num("probation-days") || 90, e = d("end");
    if (!s) { show(form, { warn: "أدخل تاريخ المباشرة." }); return; }
    var endP = new Date(s.getTime() + pd * 86400000);
    var rows = [["تاريخ المباشرة", arDate(s)], ["مدة التجربة المتفق عليها", fmt(pd, 0) + " يومًا"], ["نهاية فترة التجربة", arDate(endP)]];
    if (e) {
      var inProb = e <= endP;
      rows.push(["تاريخ إنهاء العقد", arDate(e)]);
      rows.push(["هل الإنهاء داخل التجربة؟", inProb ? "نعم" : "لا", "sub"]);
      rows.push(["مكافأة نهاية الخدمة", inProb ? "لا تُستحق عن مدة التجربة" : "تُحسب عن كامل مدة الخدمة", inProb ? "" : "total"]);
      rows.push(["تعويض الإنهاء أو الإشعار", inProb ? "لا يُستحق (المادة 54)" : "تسري القواعد العامة", "sub"]);
    } else {
      rows.push(["الأيام المتبقية من التجربة", "أدخل تاريخ الإنهاء لحساب الحالة", "sub"]);
    }
    show(form, {
      title: "نتيجة الحساب", rows: rows,
      note: "المادة 53: لا تزيد فترة التجربة في جميع الأحوال على 180 يومًا، ويجب النص عليها صراحة في العقد. والمادة 54: لا تُكرر التجربة عند صاحب العمل نفسه إلا في مهنة أخرى أو بعد ستة أشهر، وإذا أُنهي العقد خلالها فلا تعويض ولا مكافأة نهاية خدمة."
    });
  }

  /* 9 — المعلمون */
  function calcTeachers(form) {
    var wage = num("wage"), s = d("start"), e = d("end"), sector = val("sector"), reason = val("reason");
    var v = sv(s, e);
    if (!v) { show(form, { warn: "أدخل تاريخ بداية ونهاية الخدمة." }); return; }
    if (sector === "gov") {
      show(form, {
        title: "نتيجة الحساب",
        rows: [
          ["مدة الخدمة", svText(v) + " (" + fmt(v.years, 2) + " سنة)"],
          ["القطاع", "التعليم الحكومي", "sub"],
          ["الحق النظامي", "معاش تقاعدي وفق نظام التقاعد، لا مكافأة نهاية خدمة"],
          ["مكافأة نهاية الخدمة", "لا تُستحق", "total"]
        ],
        note: "موظف التعليم الحكومي خاضع لنظام التقاعد المدني، وحقّه عند نهاية الخدمة معاش تقاعدي (أو تعويض دفعة واحدة في حالات محددة)، وليس مكافأة نهاية خدمة بنظام العمل. استخدم حاسبة التقاعد لتقدير المعاش."
      });
      return;
    }
    var a = award(wage, v.years);
    var factor = reason === "resign" ? resignFactor(v.years) : 1;
    var rows = [
      ["مدة الخدمة", svText(v) + " (" + fmt(v.years, 2) + " سنة)"],
      ["الأجر الشهري المعتمد", money(wage), "sub"],
      ["المكافأة عن الخمس سنوات الأولى", money(a.first), "sub"],
      ["المكافأة عن السنوات التالية", money(a.rest), "sub"],
      ["المكافأة كاملة", money(a.full), "sub"],
      ["نسبة الاستحقاق", reason === "resign" ? pct(factor * 100, 0) + " (استقالة)" : "100% (إنهاء من صاحب العمل)"],
      ["مكافأة نهاية الخدمة المستحقة", money(a.full * factor), "total"]
    ];
    show(form, {
      title: "نتيجة الحساب", rows: rows,
      note: "معلم المدرسة الأهلية أو العالمية خاضع لنظام العمل، فتُحسب مكافأته وفق المادتين 84 و85. أما معلم التعليم الحكومي فحقّه معاش تقاعدي."
    });
  }

  /* 10 — البحرين (المادة 116) */
  function calcBahrain(form) {
    var wage = num("wage"), s = d("start"), e = d("end");
    var v = sv(s, e);
    if (!v) { show(form, { warn: "أدخل تاريخ البداية والنهاية." }); return; }
    var y = v.years;
    var first = Math.min(y, 3) * 0.5 * wage;
    var rest = Math.max(0, y - 3) * wage;
    var rows = [
      ["مدة الخدمة", svText(v) + " (" + fmt(y, 2) + " سنة)"],
      ["الأجر الأساسي + العلاوة الاجتماعية", money(wage)],
      ["نصف شهر × السنوات الثلاث الأولى", money(first), "sub"],
      ["شهر × السنوات التالية", money(rest), "sub"],
      ["مكافأة نهاية الخدمة المستحقة", money(first + rest), "total"]
    ];
    show(form, {
      title: "نتيجة الحساب", rows: rows,
      note: "المادة 116 من قانون العمل البحريني 36/2012: نصف شهر عن كل سنة من السنوات الثلاث الأولى وشهر عن كل سنة تالية، مع احتساب كسور السنة نسبيًا، والأساس آخر أجر أساسي مضافًا إليه العلاوة الاجتماعية (المادة 47)."
    });
  }

  /* 11 — قطر (المادة 54) */
  function calcQatar(form) {
    var wage = num("wage"), s = d("start"), e = d("end");
    var v = sv(s, e);
    if (!v) { show(form, { warn: "أدخل تاريخ البداية والنهاية." }); return; }
    var perYear = wage / 30 * 21;
    var rows = [
      ["مدة الخدمة", svText(v) + " (" + fmt(v.years, 2) + " سنة)"],
      ["الأجر الأساسي الشهري", money(wage)],
      ["قيمة ثلاثة أسابيع", money(perYear), "sub"],
      ["مكافأة نهاية الخدمة (الحد الأدنى النظامي)", money(perYear * v.years), "total"]
    ];
    show(form, {
      title: "نتيجة الحساب", rows: rows,
      note: "المادة 54 من قانون العمل القطري 14/2004: مكافأة لا تقل عن أجر ثلاثة أسابيع عن كل سنة خدمة، تُحدد بالاتفاق، وتُحتسب على أساس الأجر الأساسي الأخير، وتستحق عن كسور السنة نسبيًا."
    });
  }

  /* 12 — عمان (المادة 61) */
  function calcOman(form) {
    var wage = num("wage"), s = d("start"), e = d("end");
    var v = sv(s, e);
    if (!v) { show(form, { warn: "أدخل تاريخ البداية والنهاية." }); return; }
    var rows = [
      ["مدة الخدمة", svText(v) + " (" + fmt(v.years, 2) + " سنة)"],
      ["الأجر الأساسي الشهري", money(wage)],
      ["أجر أساسي عن كل سنة", money(wage), "sub"],
      ["مكافأة نهاية الخدمة المستحقة", money(wage * v.years), "total"]
    ];
    show(form, {
      title: "نتيجة الحساب", rows: rows,
      note: "المادة 61 من قانون العمل العماني 53/2023: العامل غير المشمول بقانون الحماية الاجتماعية يستحق عند انتهاء خدمته مكافأة لا تقل عن أجر أساسي عن كل سنة، وتُحتسب كسور السنة نسبيًا على أساس الأجر الأساسي الأخير، وتُحسب مدة الخدمة السابقة لنفاذ القانون."
    });
  }

  /* 13 — الأردن (المادتان 32 و25) */
  function calcJordan(form) {
    var wage = num("wage"), s = d("start"), e = d("end");
    var v = sv(s, e);
    if (!v) { show(form, { warn: "أدخل تاريخ البداية والنهاية." }); return; }
    var base = wage * v.years;
    var arb = Math.max(wage * 0.5 * v.years, wage * 2);
    var notice = wage;
    var rows = [
      ["مدة الخدمة", svText(v) + " (" + fmt(v.years, 2) + " سنة)"],
      ["الأجر الشهري الأخير", money(wage)],
      ["مكافأة نهاية الخدمة (شهر عن كل سنة)", money(base), checked("arb") ? "sub" : "total"]
    ];
    if (checked("arb")) {
      rows.push(["تعويض الفصل التعسفي (نصف شهر × السنة، بحد أدنى شهرين)", money(arb)]);
      rows.push(["بدل الإشعار (شهر)", money(notice), "sub"]);
      rows.push(["الإجمالي التقديري", money(base + arb + notice), "total"]);
    }
    show(form, {
      title: "نتيجة الحساب", rows: rows,
      note: "المادة 32 من قانون العمل الأردني 8/1996 تمنح العامل غير الخاضع لقانون الضمان الاجتماعي أجر شهر عن كل سنة خدمة. والمادة 25 تجيز للمحكمة الحكم بتعويض عن الفصل التعسفي بنصف شهر عن كل سنة بحد أدنى أجر شهرين، إضافة إلى بدل الإشعار وحقوق المادة 32."
    });
  }

  var CALCS = {
    unfair: calcUnfair, notice: calcNotice, absence: calcAbsence, maternity: calcMaternity,
    domestic: calcDomestic, transport: calcTransport, hourly: calcHourly, probation: calcProbation,
    teachers: calcTeachers, bahrain: calcBahrain, qatar: calcQatar, oman: calcOman, jordan: calcJordan
  };

  function run(form) {
    var fn = CALCS[form.getAttribute("data-calc")];
    if (!fn) return;
    CUR = form.getAttribute("data-cur") || "ر.س";
    try { fn(form); } catch (e) { /* تجاهل */ }
  }
  document.addEventListener("DOMContentLoaded", function () {
    Array.prototype.forEach.call(document.querySelectorAll("form[data-calc]"), function (form) {
      if (!CALCS[form.getAttribute("data-calc")]) return;
      run(form);
      form.addEventListener("submit", function (e) { e.preventDefault(); run(form); });
      form.addEventListener("input", function () { run(form); });
      form.addEventListener("change", function () { run(form); });
      var btn = form.querySelector("[data-run]");
      if (btn) btn.addEventListener("click", function (e) { e.preventDefault(); run(form); });
    });
  });
})();
