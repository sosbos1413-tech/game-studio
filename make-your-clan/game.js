/* ============================================================
   اصنع كلانك — منطق اللعبة
   كل الأرقام في data.js — هذا الملف للمنطق فقط.
   ============================================================ */
(function () {
  'use strict';

  var D = GAME_DATA;
  var $ = function (id) { return document.getElementById(id); };

  /* ========== الحالة ========== */
  var state = null;
  var lastTick = Date.now();
  var lastSave = 0;
  var lastPanelPatch = 0;
  var pendingGoals = [];
  var builtPanel = '';

  function freshState() {
    var members = {};
    D.members.forEach(function (m) { members[m.id] = { owned: false, level: 0 }; });
    var rivalSubs = {};
    D.rivals.forEach(function (r) { rivalSubs[r.id] = r.subs; });
    return {
      clanName: 'كلاني',
      colorId: D.clanColors[0].id,
      logoId: D.logos[0].id,
      money: 0,
      subs: 0,
      members: members,
      equipmentIndex: 0,
      houseIndex: 0,
      goalsClaimed: {},
      rivalSubs: rivalSubs,
      trendSpecialty: null,
      trendEndsAt: 0,
      trendNextAt: Date.now() + D.trend.intervalMs,
      soundOn: true,
      perks: { income: 0, click: 0, trendDuration: 0, offline: 0, subs: 0 },
      buffs: [],
      pendingDecision: null,
      lastDecisionId: null,
      decisionsDone: {},
      decisionLog: [],
      nextDecisionAt: Date.now() + D.decisions.firstDelayMs,
      savedAt: Date.now()
    };
  }

  /* ========== تنسيق الأرقام ========== */
  var UNITS = [[1e12, 'تريليون'], [1e9, 'مليار'], [1e6, 'مليون'], [1e3, 'ألف']];

  function fmt(n) {
    if (!isFinite(n)) return '0';
    n = Math.floor(n);
    if (n < 1000) return String(n);
    for (var i = 0; i < UNITS.length; i++) {
      if (n >= UNITS[i][0]) {
        var v = n / UNITS[i][0];
        var s = v >= 100 ? v.toFixed(0) : v.toFixed(1);
        if (s.slice(-2) === '.0') s = s.slice(0, -2);
        return s + ' ' + UNITS[i][1];
      }
    }
    return String(n);
  }

  /* يعزل نصًا ليُقرأ من اليسار لليمين داخل جملة عربية.
     بدونه "+1" تظهر "1+" و "×3" تظهر "3×" لأن الإشارة محايدة اتجاهيًا. */
  function ltr(s) { return '⁦' + s + '⁩'; }

  // جمع عربي صحيح: ساعة / ساعتين / ٣-١٠ ساعات / ١١+ ساعة
  function plural(n, one, two, few) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return n + ' ' + few;
    return n + ' ' + one;
  }

  // للأرقام الصغيرة التي قد تكون كسرية (الدخل في الثانية)
  function fmtRate(n) {
    if (n > 0 && n < 10) {
      var s = n.toFixed(1);
      return s.slice(-2) === '.0' ? s.slice(0, -2) : s;
    }
    return fmt(n);
  }

  /* ========== الحسابات ========== */
  function memberById(id) {
    for (var i = 0; i < D.members.length; i++) if (D.members[i].id === id) return D.members[i];
    return null;
  }

  // مضاعف دخل العضو حسب مستواه
  function levelMultiplier(level) {
    if (level < 1) return 0;
    var linear = 1 + D.upgrade.perLevelIncrease * (level - 1);
    var doubles = Math.pow(2, Math.floor(level / D.upgrade.doubleEvery));
    return linear * doubles;
  }

  function upgradeCost(def, level) {
    return def.cost * Math.pow(D.upgrade.costGrowth, level);
  }

  // مزايا القرارات الدائمة (قد تكون سالبة). لا ينزل العامل عن 0.1
  function perk(key) { return state.perks[key] || 0; }
  function perkFactor(key) { return Math.max(0.1, 1 + perk(key)); }

  // تأثيرات القرارات المؤقتة: نجمع كل التأثيرات الفعّالة
  function buffFactor(key) {
    var now = Date.now();
    var sum = 0;
    state.buffs.forEach(function (b) { if (b.endsAt > now) sum += (b[key] || 0); });
    return Math.max(0.1, 1 + sum);
  }

  // مضاعف عام: بونص البيت + بونص الأهداف الدائم + ميزة دخل القرارات
  // (مشترك بين دخل الأعضاء وقيمة الضغطة)
  function globalMultiplier() {
    var m = 1 + D.house[state.houseIndex].incomeBonus;
    var bonus = 0;
    D.goals.forEach(function (g) {
      if (state.goalsClaimed[g.id]) bonus += g.permanentIncomeBonus;
    });
    return m * (1 + bonus) * perkFactor('income');
  }

  function trendActive() {
    return state.trendSpecialty && Date.now() < state.trendEndsAt;
  }

  function memberRates(def) {
    var s = state.members[def.id];
    if (!s || !s.owned) return { money: 0, subs: 0 };
    var mult = levelMultiplier(s.level);
    if (trendActive() && def.specialty === state.trendSpecialty) mult *= D.trend.multiplier;
    return { money: def.incomePerSec * mult, subs: def.subsPerSec * mult };
  }

  function totalRates() {
    var g = globalMultiplier() * buffFactor('income');
    var money = 0, subs = 0;
    D.members.forEach(function (def) {
      var r = memberRates(def);
      money += r.money;
      subs += r.subs;
    });
    return { money: money * g, subs: subs * g * perkFactor('subs') };
  }

  function clickMultiplier() {
    var m = 1;
    for (var i = 0; i <= state.equipmentIndex; i++) m *= D.equipment[i].clickMultiplier;
    return m;
  }

  function clickValue() {
    var m = clickMultiplier() * globalMultiplier() * perkFactor('click') * buffFactor('click');
    return { money: D.baseClick.money * m, subs: D.baseClick.subs * m };
  }

  function slotsUsed() {
    var n = 0;
    D.members.forEach(function (d) { if (state.members[d.id].owned) n++; });
    return n;
  }

  function slotsTotal() { return D.house[state.houseIndex].slots; }

  // سبب قفل العضو، أو null إذا متاح
  function memberLock(def) {
    if (state.houseIndex < def.requiresHouse) {
      return 'يحتاج ترقية البيت إلى ' + D.house[def.requiresHouse].name;
    }
    if (slotsUsed() >= slotsTotal()) return 'ما فيه خانات فاضية في البيت';
    return null;
  }

  /* ========== الحفظ والتحميل ========== */
  function save() {
    try {
      state.savedAt = Date.now();
      localStorage.setItem(D.saveKey, JSON.stringify(state));
    } catch (e) {
      /* التخزين ممتلئ أو محظور — اللعبة تكمل بدون حفظ */
    }
  }

  function load() {
    try {
      var raw = localStorage.getItem(D.saveKey);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;

      // دمج مع حالة جديدة حتى لا تنكسر الحفظات القديمة عند إضافة حقول
      var base = freshState();
      Object.keys(base).forEach(function (k) {
        if (parsed[k] !== undefined && parsed[k] !== null) base[k] = parsed[k];
      });
      D.members.forEach(function (m) {
        if (!base.members[m.id]) base.members[m.id] = { owned: false, level: 0 };
      });
      D.rivals.forEach(function (r) {
        if (typeof base.rivalSubs[r.id] !== 'number') base.rivalSubs[r.id] = r.subs;
      });
      if (!base.goalsClaimed) base.goalsClaimed = {};
      // حقول القرارات: حفظات قديمة ما فيها هذي الحقول
      Object.keys(freshState().perks).forEach(function (k) {
        if (typeof base.perks[k] !== 'number') base.perks[k] = 0;
      });
      if (!Array.isArray(base.buffs)) base.buffs = [];
      if (!Array.isArray(base.decisionLog)) base.decisionLog = [];
      if (!base.decisionsDone || typeof base.decisionsDone !== 'object') base.decisionsDone = {};
      if (base.pendingDecision && !eventById(base.pendingDecision)) base.pendingDecision = null;
      return base;
    } catch (e) {
      return null;
    }
  }

  function wipe() {
    try { localStorage.removeItem(D.saveKey); } catch (e) {}
  }

  /* ========== الصوت ========== */
  var audioCtx = null;

  function beep(freq, dur, type, vol) {
    if (!state || !state.soundOn) return;
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol || 0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (e) {
      /* الصوت ليس ضروريًا للعب */
    }
  }

  var sfx = {
    click:    function () { beep(420 + Math.random() * 60, 0.07, 'triangle', 0.05); },
    buy:      function () { beep(620, 0.12, 'square', 0.05); setTimeout(function () { beep(880, 0.14, 'square', 0.05); }, 90); },
    goal:     function () { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { beep(f, 0.26, 'sine', 0.07); }, i * 130); }); },
    trend:    function () { beep(300, 0.2, 'sawtooth', 0.04); setTimeout(function () { beep(500, 0.25, 'sawtooth', 0.04); }, 150); },
    decision: function () { beep(660, 0.1, 'sine', 0.06); setTimeout(function () { beep(990, 0.18, 'sine', 0.06); }, 110); }
  };

  /* ========== النوافذ ========== */
  var MODALS = ['offlineModal', 'goalModal', 'settingsModal', 'confirmModal', 'decisionModal'];

  function openModal(id) {
    $('modalRoot').hidden = false;
    MODALS.forEach(function (m) {
      $(m).hidden = (m !== id);
    });
  }

  function closeModal() {
    $('modalRoot').hidden = true;
    MODALS.forEach(function (m) {
      $(m).hidden = true;
    });
    if (pendingGoals.length) showNextGoal();
  }

  /* ========== شاشة البداية ========== */
  var setupChoice = { colorId: D.clanColors[0].id, logoId: D.logos[0].id };

  function buildSetup() {
    var cp = $('colorPicker');
    cp.innerHTML = '';
    D.clanColors.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.style.background = c.value;
      b.setAttribute('aria-label', c.name);
      b.setAttribute('aria-pressed', String(c.id === setupChoice.colorId));
      b.addEventListener('click', function () {
        setupChoice.colorId = c.id;
        document.documentElement.style.setProperty('--clan', c.value);
        Array.prototype.forEach.call(cp.children, function (el, i) {
          el.setAttribute('aria-pressed', String(D.clanColors[i].id === c.id));
        });
      });
      cp.appendChild(b);
    });

    var lp = $('logoPicker');
    lp.innerHTML = '';
    D.logos.forEach(function (l) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'logo-opt';
      b.setAttribute('aria-label', l.name);
      b.setAttribute('aria-pressed', String(l.id === setupChoice.logoId));
      b.innerHTML = '<svg viewBox="0 0 100 100"><use href="#logo-' + l.id + '"/></svg>';
      b.addEventListener('click', function () {
        setupChoice.logoId = l.id;
        Array.prototype.forEach.call(lp.children, function (el, i) {
          el.setAttribute('aria-pressed', String(D.logos[i].id === l.id));
        });
      });
      lp.appendChild(b);
    });

    document.documentElement.style.setProperty('--clan', D.clanColors[0].value);
  }

  function startNewGame() {
    var name = $('clanNameInput').value.trim();
    if (!name) {
      $('nameError').hidden = false;
      $('clanNameInput').focus();
      return;
    }
    $('nameError').hidden = true;
    state = freshState();
    state.clanName = name;
    state.colorId = setupChoice.colorId;
    state.logoId = setupChoice.logoId;
    state.trendNextAt = Date.now() + D.trend.intervalMs;
    save();
    enterGame();
    sfx.buy();
  }

  /* ========== الدخول للعبة ========== */
  function applyIdentity() {
    var color = D.clanColors.filter(function (c) { return c.id === state.colorId; })[0] || D.clanColors[0];
    document.documentElement.style.setProperty('--clan', color.value);
    $('clanLogoUse').setAttribute('href', '#logo-' + state.logoId);
    $('clanNameOut').textContent = state.clanName;
    $('houseUse').setAttribute('href', state.houseIndex >= 1 ? '#house-studio' : '#house-room');
  }

  function enterGame() {
    $('setupScreen').classList.remove('is-active');
    $('gameScreen').classList.add('is-active');
    applyIdentity();
    buildPanel(activeTab());
    updateHeader();
    lastTick = Date.now();
  }

  /* ========== الأرباح وأنت طالع ========== */
  function applyOffline() {
    var away = (Date.now() - state.savedAt) / 1000;
    if (away < 60) return;                      // أقل من دقيقة: لا داعي لنافذة
    var capped = Math.min(away, D.offline.maxHours * 3600);

    // الترند لا يُحتسب وأنت غايب
    // والتأثيرات المؤقتة (بنوس/عقوبات القرارات) كذلك
    var saved = state.trendSpecialty;
    var savedBuffs = state.buffs;
    state.trendSpecialty = null;
    state.buffs = [];
    var rates = totalRates();
    state.trendSpecialty = saved;
    state.buffs = savedBuffs;

    var rate = Math.max(0, D.offline.rate + perk('offline'));
    var money = rates.money * capped * rate;
    var subs = rates.subs * capped * rate;
    if (money < 1 && subs < 1) return;

    state.money += money;
    state.subs += subs;

    $('offlineMoney').textContent = fmt(money);
    $('offlineSubs').textContent = fmt(subs);
    var hrs = Math.floor(capped / 3600);
    var mins = Math.floor((capped % 3600) / 60);
    var hText = plural(hrs, 'ساعة', 'ساعتين', 'ساعات');
    var mText = plural(mins, 'دقيقة', 'دقيقتين', 'دقائق');
    var span = hrs > 0 ? (hText + (mins ? ' و' + mText : '')) : mText;
    var hitCap = away > D.offline.maxHours * 3600;
    var capText = plural(D.offline.maxHours, 'ساعة', 'ساعتين', 'ساعات');
    $('offlineTime').textContent = 'غبت ' + span + (hitCap ? ' (الحد الأقصى ' + capText + ')' : '');
    openModal('offlineModal');
  }

  /* ========== الترند ========== */
  function updateTrend() {
    var now = Date.now();

    // ١) انتهى الترند الحالي؟
    if (state.trendSpecialty && now >= state.trendEndsAt) {
      state.trendSpecialty = null;
      builtPanel = '';
    }

    // ٢) حان وقت ترند جديد؟
    if (!state.trendSpecialty && now >= state.trendNextAt) {
      var specialties = D.members.map(function (m) { return m.specialty; });
      state.trendSpecialty = specialties[Math.floor(Math.random() * specialties.length)];
      state.trendEndsAt = now + D.trend.durationMs * perkFactor('trendDuration');
      state.trendNextAt = now + D.trend.intervalMs;
      builtPanel = '';
      sfx.trend();
    }

    // ٣) ارسم في نفس النبضة — حتى يظهر البانر فور بدء الترند
    if (state.trendSpecialty && now < state.trendEndsAt) {
      $('trendBanner').hidden = false;
      $('trendText').textContent = '🔥 ترند: ' + state.trendSpecialty + ' ' + ltr('×' + D.trend.multiplier);
      $('trendTimer').textContent = Math.ceil((state.trendEndsAt - now) / 1000);
    } else {
      $('trendBanner').hidden = true;
    }
  }

  /* ========== القرارات ========== */
  function eventById(id) {
    var list = D.decisions.events;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // "ثواني الدخل": كم فلوس تساوي X ثانية من دخلك. لو ما عندك أعضاء بعد، نفترض ضغطتين بالثانية
  function refIncome() {
    return Math.max(totalRates().money, clickValue().money * 2);
  }

  function choiceCost(ch) {
    return ch.cost ? Math.ceil(refIncome() * ch.cost.incomeSecs) : 0;
  }

  function pct(n) { return ltr((n >= 0 ? '+' : '-') + Math.round(Math.abs(n) * 100) + '%'); }

  function durText(ms) {
    if (ms % 60000 === 0) return plural(ms / 60000, 'دقيقة', 'دقيقتين', 'دقائق');
    return Math.round(ms / 1000) + ' ثانية';
  }

  function eligibleDecisions() {
    return D.decisions.events.filter(function (e) {
      if (e.once && state.decisionsDone[e.id]) return false;
      if (state.subs < (e.minSubs || 0)) return false;
      if (e.needsMember && slotsUsed() === 0) return false;
      return true;
    });
  }

  function pickDecision() {
    var list = eligibleDecisions();
    if (!list.length) return null;
    // قرارات الطريق تتقدم على غيرها
    var paths = list.filter(function (e) { return e.path; });
    if (paths.length) return paths[0];
    // لا نكرر نفس القرار مرتين ورا بعض
    var pool = list.filter(function (e) { return e.id !== state.lastDecisionId; });
    if (!pool.length) pool = list;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function scheduleNextDecision() {
    var d = D.decisions;
    state.nextDecisionAt = Date.now() + d.minGapMs + Math.random() * (d.maxGapMs - d.minGapMs);
  }

  function updateDecisions() {
    var now = Date.now();

    // نظّف التأثيرات المنتهية
    var live = state.buffs.filter(function (b) { return b.endsAt > now; });
    if (live.length !== state.buffs.length) state.buffs = live;

    if (!state.pendingDecision && now >= state.nextDecisionAt) {
      var ev = pickDecision();
      if (ev) {
        state.pendingDecision = ev.id;
        state.lastDecisionId = ev.id;
        builtPanel = '';
        sfx.decision();
      } else {
        state.nextDecisionAt = now + 15000;   // ما فيه قرار مناسب الحين، جرّب بعد شوي
      }
    }

    renderDecisionBanner();
    renderBuffStrip();
    var tabEl = document.querySelector('.tab[data-tab="decisions"]');
    if (tabEl) tabEl.classList.toggle('has-pending', !!state.pendingDecision);
    if (!$('decisionModal').hidden && !$('decisionChoices').hidden) refreshDecisionChoices();
  }

  function renderDecisionBanner() {
    var ev = state.pendingDecision ? eventById(state.pendingDecision) : null;
    $('decisionBanner').hidden = !ev;
    if (ev) $('decisionBannerText').textContent = ev.emoji + ' قرار ينتظرك: ' + ev.title;
  }

  var lastBuffKey = '';
  function renderBuffStrip() {
    var now = Date.now();
    var strip = $('buffStrip');
    var html = '';
    state.buffs.forEach(function (b) {
      if (b.endsAt <= now) return;
      var good = ((b.income || 0) + (b.click || 0)) >= 0;
      html += '<span class="buff-chip ' + (good ? 'is-good' : 'is-bad') + '">' +
        (good ? '⬆️ ' : '⬇️ ') + esc(b.name) + ' · ' + Math.ceil((b.endsAt - now) / 1000) + '</span>';
    });
    if (html !== lastBuffKey) {
      lastBuffKey = html;
      strip.innerHTML = html;
    }
    strip.hidden = !html;
  }

  function openDecision() {
    var ev = state.pendingDecision ? eventById(state.pendingDecision) : null;
    if (!ev) return;
    $('decisionEmoji').textContent = ev.emoji;
    $('decisionTitle').textContent = ev.title;
    $('decisionText').textContent = ev.text;
    $('decisionResult').hidden = true;
    $('decisionChoices').hidden = false;
    $('decisionLater').hidden = false;

    var box = $('decisionChoices');
    box.innerHTML = '';
    ev.choices.forEach(function (ch, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice-btn';
      b.innerHTML = '<span class="choice-label"></span><span class="choice-desc"></span><span class="choice-cost" hidden></span>';
      b.querySelector('.choice-label').textContent = ch.label;
      b.querySelector('.choice-desc').textContent = ch.desc || '';
      b.addEventListener('click', function () { resolveDecision(i); });
      box.appendChild(b);
    });
    refreshDecisionChoices();
    openModal('decisionModal');
  }

  // السعر يتغير مع دخلك، والزر يقفل إذا فلوسك ما تكفي
  function refreshDecisionChoices() {
    var ev = state.pendingDecision ? eventById(state.pendingDecision) : null;
    if (!ev) return;
    var btns = $('decisionChoices').children;
    ev.choices.forEach(function (ch, i) {
      var b = btns[i];
      if (!b) return;
      var cost = choiceCost(ch);
      var costEl = b.querySelector('.choice-cost');
      var short = cost > state.money;
      costEl.hidden = cost <= 0;
      costEl.textContent = '💰 يكلّفك ' + fmt(cost) + (short ? ' — فلوسك ما تكفي' : '');
      b.disabled = short;
    });
  }

  function rollOutcome(outcomes) {
    var r = Math.random();
    var acc = 0;
    for (var i = 0; i < outcomes.length; i++) {
      acc += outcomes[i].chance;
      if (r < acc) return outcomes[i];
    }
    return outcomes[outcomes.length - 1];
  }

  // يطبّق التأثيرات ويرجّع أسطر تشرح للاعب وش صار بالضبط
  function applyEffects(fx) {
    var lines = [];
    var ref = refIncome();

    if (fx.incomeSecs) {
      var before = state.money;
      state.money = Math.max(0, state.money + ref * fx.incomeSecs);
      var d1 = state.money - before;
      if (Math.abs(d1) >= 1) lines.push('💰 ' + ltr((d1 >= 0 ? '+' : '-') + fmt(Math.abs(d1))));
    }
    if (fx.moneyPct) {
      var b2 = state.money;
      state.money = Math.max(0, state.money * (1 + fx.moneyPct));
      var d2 = state.money - b2;
      if (Math.abs(d2) >= 1) lines.push('💰 ' + ltr((d2 >= 0 ? '+' : '-') + fmt(Math.abs(d2))));
    }
    if (fx.subsPct) {
      var b3 = state.subs;
      state.subs = Math.max(0, state.subs * (1 + fx.subsPct));
      lines.push('👥 ' + pct(fx.subsPct) + ' مشتركين' +
        (Math.abs(state.subs - b3) >= 1 ? ' (' + ltr((state.subs >= b3 ? '+' : '-') + fmt(Math.abs(state.subs - b3))) + ')' : ''));
    }
    if (fx.buff) {
      var bf = fx.buff;
      var entry = { name: bf.name, income: bf.income || 0, click: bf.click || 0, endsAt: Date.now() + bf.ms };
      // نفس التأثير مرتين = نجدّد مدته بدل ما نكدّسه
      state.buffs = state.buffs.filter(function (x) { return x.name !== bf.name; });
      state.buffs.push(entry);
      var parts = [];
      if (bf.income) parts.push('دخل الأعضاء ' + pct(bf.income));
      if (bf.click) parts.push('الضغطة ' + pct(bf.click));
      lines.push('⏱️ ' + bf.name + ': ' + parts.join('، ') + ' لمدة ' + durText(bf.ms));
    }
    if (fx.perk) {
      Object.keys(fx.perk).forEach(function (k) {
        state.perks[k] = (state.perks[k] || 0) + fx.perk[k];
        lines.push('⭐ ' + D.decisions.perkLabels[k] + ' ' + pct(fx.perk[k]) + ' دائمًا');
      });
    }
    return lines;
  }

  function resolveDecision(i) {
    var ev = state.pendingDecision ? eventById(state.pendingDecision) : null;
    if (!ev) return;
    var ch = ev.choices[i];
    if (!ch) return;
    var cost = choiceCost(ch);
    if (cost > state.money) return;        // لا نخصم أكثر من اللي عنده

    var lines = [];
    if (cost > 0) {
      state.money -= cost;
      lines.push('💰 ' + ltr('-' + fmt(cost)));
    }
    var out = rollOutcome(ch.outcomes);
    lines = lines.concat(applyEffects(out.effects || {}));

    state.decisionsDone[ev.id] = (state.decisionsDone[ev.id] || 0) + 1;
    state.pendingDecision = null;
    scheduleNextDecision();
    state.decisionLog.unshift({ title: ev.title, emoji: ev.emoji, choice: ch.label, text: out.text, fx: lines });
    if (state.decisionLog.length > D.decisions.historyLimit) state.decisionLog.length = D.decisions.historyLimit;

    // اعرض النتيجة
    $('decisionChoices').hidden = true;
    $('decisionLater').hidden = true;
    $('decisionOutcome').textContent = out.text;
    var ul = $('decisionEffects');
    ul.innerHTML = '';
    if (!lines.length) lines.push('ما تغيّر شي');
    lines.forEach(function (l) {
      var li = document.createElement('li');
      li.textContent = l;
      ul.appendChild(li);
    });
    $('decisionResult').hidden = false;

    sfx.buy();
    builtPanel = '';
    updateHeader();
    renderDecisionBanner();
    renderBuffStrip();
    checkGoals();
    save();
  }

  /* ----- تبويب "قراراتي" ----- */
  var lastDecisionsHtml = '';

  function buildDecisions() {
    lastDecisionsHtml = '';
    $('panel-decisions').innerHTML = '';
    patchDecisions();
  }

  function patchDecisions() {
    var p = $('panel-decisions');
    var html = '';

    var ev = state.pendingDecision ? eventById(state.pendingDecision) : null;
    if (ev) {
      html += '<div class="card pending-card"><div class="card-head">' +
        '<div class="card-emoji">' + ev.emoji + '</div>' +
        '<div class="card-info"><div class="card-name">' + esc(ev.title) + '</div>' +
        '<div class="card-note">ينتظر قرارك</div></div>' +
        '<button class="card-action" data-open-decision>افتح</button></div></div>';
    } else {
      var wait = Math.max(0, Math.ceil((state.nextDecisionAt - Date.now()) / 1000));
      html += '<p class="empty-note">القرار الجاي بعد حوالي ' + wait + ' ثانية…</p>';
    }

    // طريقك: المزايا الدائمة
    var perkRows = '';
    Object.keys(D.decisions.perkLabels).forEach(function (k) {
      var v = state.perks[k] || 0;
      if (Math.abs(v) < 0.0005) return;
      perkRows += '<li class="' + (v >= 0 ? 'is-good' : 'is-bad') + '"><span>' +
        esc(D.decisions.perkLabels[k]) + '</span><strong>' + pct(v) + '</strong></li>';
    });
    var nextPath = D.decisions.events.filter(function (e) { return e.path && !state.decisionsDone[e.id]; })[0];
    html += '<div class="card"><div class="card-name">🧭 طريق كلانك</div>' +
      (perkRows ? '<ul class="perk-list">' + perkRows + '</ul>'
                : '<div class="card-note" style="margin-top:6px">ما اخترت طريق بعد.</div>') +
      (nextPath ? '<div class="card-note" style="margin-top:8px">القرار الكبير الجاي: «' + esc(nextPath.title) +
        '» عند ' + fmt(nextPath.minSubs) + ' مشترك</div>' : '') +
      '</div>';

    // السجل
    html += '<div class="card"><div class="card-name">📜 سجل القرارات</div>';
    if (!state.decisionLog.length) {
      html += '<div class="card-note" style="margin-top:6px">ما عندك قرارات سابقة.</div>';
    } else {
      html += '<ul class="log-list">';
      state.decisionLog.forEach(function (e) {
        html += '<li><strong>' + esc(e.emoji || '') + ' ' + esc(e.title) + '</strong>' +
          '<span class="log-choice">اخترت: ' + esc(e.choice) + '</span>' +
          '<span class="log-text">' + esc(e.text) + '</span>' +
          '<span class="log-fx">' + esc((e.fx || []).join('  ·  ')) + '</span></li>';
      });
      html += '</ul>';
    }
    html += '</div>';

    if (html !== lastDecisionsHtml) {
      lastDecisionsHtml = html;
      p.innerHTML = html;
    }
  }

  /* ========== الأهداف ========== */
  function checkGoals() {
    D.goals.forEach(function (g) {
      if (!state.goalsClaimed[g.id] && state.subs >= g.subs) {
        state.goalsClaimed[g.id] = true;
        state.money += g.rewardMoney;
        pendingGoals.push(g);
      }
    });
    if (pendingGoals.length && $('modalRoot').hidden) showNextGoal();
  }

  function showNextGoal() {
    var g = pendingGoals.shift();
    if (!g) return;
    var card = $('goalModal').querySelector('.goal-card');
    card.classList.remove('is-silver', 'is-gold');
    card.classList.add(g.id === 'gold' ? 'is-gold' : 'is-silver');
    $('goalTitle').textContent = '🎉 ' + g.name;
    var body = 'وصلت ' + fmt(g.subs) + ' مشترك! مكافأتك ' + fmt(g.rewardMoney) + ' فلوس';
    if (g.permanentIncomeBonus > 0) {
      body += '، وزيادة دائمة ' + ltr('+' + Math.round(g.permanentIncomeBonus * 100) + '%') + ' على كل الدخل';
    }
    $('goalBody').textContent = body + '.';
    openModal('goalModal');
    sfx.goal();
  }

  /* ========== الترتيب ========== */
  function rankList() {
    var rows = D.rivals.map(function (r) {
      return { name: r.name, subs: state.rivalSubs[r.id], you: false };
    });
    rows.push({ name: state.clanName, subs: state.subs, you: true });
    rows.sort(function (a, b) { return b.subs - a.subs; });
    return rows;
  }

  function myRank() {
    var rows = rankList();
    for (var i = 0; i < rows.length; i++) if (rows[i].you) return i + 1;
    return rows.length;
  }

  /* ========== الرسم: الرأس ========== */
  function updateHeader() {
    var r = totalRates();
    $('moneyOut').textContent = fmt(state.money);
    $('subsOut').textContent = fmt(state.subs);
    $('rateOut').textContent = fmtRate(r.money);
    $('clanRankOut').textContent = 'المركز ' + myRank() + ' من ' + (D.rivals.length + 1);
    var cv = clickValue();
    $('perClickOut').textContent = ltr('+' + fmtRate(cv.money)) + ' 💰';
  }

  /* ========== الرسم: اللوحات ========== */
  function activeTab() {
    var el = document.querySelector('.tab.is-active');
    return el ? el.dataset.tab : 'members';
  }

  function buildPanel(tab) {
    builtPanel = tab;
    if (tab === 'members') buildMembers();
    else if (tab === 'equipment') buildEquipment();
    else if (tab === 'house') buildHouse();
    else if (tab === 'rank') buildRank();
    else if (tab === 'decisions') buildDecisions();
  }

  function cardEl(emoji, name, noteId, actionId) {
    var card = document.createElement('div');
    card.className = 'card';
    card.innerHTML =
      '<div class="card-head">' +
        '<div class="card-emoji">' + emoji + '</div>' +
        '<div class="card-info">' +
          '<div class="card-name"></div>' +
          '<div class="card-note" id="' + noteId + '"></div>' +
        '</div>' +
        '<button class="card-action" id="' + actionId + '"></button>' +
      '</div>';
    card.querySelector('.card-name').textContent = name;
    return card;
  }

  function buildMembers() {
    var p = $('panel-members');
    p.innerHTML = '';

    var head = document.createElement('p');
    head.className = 'empty-note';
    head.id = 'slotsNote';
    p.appendChild(head);

    D.members.forEach(function (def) {
      var card = cardEl(def.emoji, def.name + ' · ' + def.specialty, 'note-' + def.id, 'btn-' + def.id);
      card.id = 'card-' + def.id;

      var bar = document.createElement('div');
      bar.className = 'level-bar';
      bar.innerHTML = '<div class="level-fill" id="fill-' + def.id + '" style="width:0%"></div>';
      card.appendChild(bar);

      card.querySelector('#btn-' + def.id).addEventListener('click', function () {
        onMemberAction(def);
      });
      p.appendChild(card);
    });
    patchMembers();
  }

  function patchMembers() {
    var note = $('slotsNote');
    if (note) {
      note.textContent = 'الخانات: ' + slotsUsed() + ' من ' + slotsTotal() +
        (state.houseIndex === 0 ? ' — رقّ البيت لفتح خانات أكثر' : '');
    }

    D.members.forEach(function (def) {
      var s = state.members[def.id];
      var card = $('card-' + def.id);
      var btn = $('btn-' + def.id);
      var noteEl = $('note-' + def.id);
      var fill = $('fill-' + def.id);
      if (!card || !btn) return;

      var hot = trendActive() && state.trendSpecialty === def.specialty;

      if (!s.owned) {
        var lock = memberLock(def);
        card.classList.toggle('is-locked', !!lock);
        if (lock) {
          noteEl.textContent = '🔒 ' + lock;
          noteEl.classList.remove('is-hot');
          btn.textContent = fmt(def.cost) + ' 💰';
          btn.disabled = true;
        } else {
          noteEl.textContent = 'يجيب ' + fmtRate(def.incomePerSec) + ' فلوس و' +
            fmtRate(def.subsPerSec) + ' مشترك بالثانية';
          noteEl.classList.remove('is-hot');
          btn.textContent = 'وقّع · ' + fmt(def.cost) + ' 💰';
          btn.disabled = state.money < def.cost;
        }
        btn.classList.remove('is-owned');
        fill.style.width = '0%';
        return;
      }

      card.classList.remove('is-locked');
      var rates = memberRates(def);
      var g = globalMultiplier() * buffFactor('income');
      noteEl.textContent = 'مستوى ' + s.level + ' · ' +
        fmtRate(rates.money * g) + ' فلوس و' + fmtRate(rates.subs * g * perkFactor('subs')) + ' مشترك بالثانية' +
        (hot ? '  🔥 ترند ' + ltr('×' + D.trend.multiplier) : '');
      noteEl.classList.toggle('is-hot', hot);
      fill.style.width = (s.level / D.upgrade.maxLevel * 100) + '%';

      if (s.level >= D.upgrade.maxLevel) {
        btn.textContent = 'الأقصى ⭐';
        btn.disabled = true;
        btn.classList.add('is-owned');
      } else {
        var cost = upgradeCost(def, s.level);
        btn.textContent = 'رقّي · ' + fmt(cost) + ' 💰';
        btn.disabled = state.money < cost;
        btn.classList.remove('is-owned');
      }
    });
  }

  function onMemberAction(def) {
    var s = state.members[def.id];
    if (!s.owned) {
      if (memberLock(def) || state.money < def.cost) return;
      state.money -= def.cost;
      s.owned = true;
      s.level = 1;
    } else {
      if (s.level >= D.upgrade.maxLevel) return;
      var cost = upgradeCost(def, s.level);
      if (state.money < cost) return;
      state.money -= cost;
      s.level++;
    }
    sfx.buy();
    patchMembers();
    updateHeader();
    save();
  }

  function buildEquipment() {
    var p = $('panel-equipment');
    p.innerHTML = '';
    var emojis = ['📱', '📷', '💡', '🖥️'];

    D.equipment.forEach(function (eq, i) {
      var card = cardEl(emojis[i] || '🎛️', eq.name, 'eqnote-' + eq.id, 'eqbtn-' + eq.id);
      card.id = 'eqcard-' + eq.id;
      card.querySelector('#eqbtn-' + eq.id).addEventListener('click', function () {
        buyEquipment(i);
      });
      p.appendChild(card);
    });
    patchEquipment();
  }

  function patchEquipment() {
    D.equipment.forEach(function (eq, i) {
      var card = $('eqcard-' + eq.id);
      var btn = $('eqbtn-' + eq.id);
      var note = $('eqnote-' + eq.id);
      if (!card || !btn) return;

      if (i <= state.equipmentIndex) {
        note.textContent = i === 0 ? 'معدتك الأساسية' : 'ضغطتك ' + ltr('×' + eq.clickMultiplier);
        btn.textContent = 'عندك ✓';
        btn.disabled = true;
        btn.classList.add('is-owned');
        card.classList.remove('is-locked');
      } else if (i === state.equipmentIndex + 1) {
        note.textContent = 'يضرب قيمة الضغطة ' + ltr('×' + eq.clickMultiplier);
        btn.textContent = 'اشترِ · ' + fmt(eq.cost) + ' 💰';
        btn.disabled = state.money < eq.cost;
        btn.classList.remove('is-owned');
        card.classList.remove('is-locked');
      } else {
        note.textContent = '🔒 اشترِ ' + D.equipment[state.equipmentIndex + 1].name + ' أولًا';
        btn.textContent = fmt(eq.cost) + ' 💰';
        btn.disabled = true;
        btn.classList.remove('is-owned');
        card.classList.add('is-locked');
      }
    });
  }

  function buyEquipment(i) {
    if (i !== state.equipmentIndex + 1) return;
    var eq = D.equipment[i];
    if (state.money < eq.cost) return;
    state.money -= eq.cost;
    state.equipmentIndex = i;
    sfx.buy();
    patchEquipment();
    updateHeader();
    save();
  }

  function buildHouse() {
    var p = $('panel-house');
    p.innerHTML = '';

    var art = document.createElement('div');
    art.className = 'card';
    art.innerHTML = '<svg viewBox="0 0 320 150" style="width:100%;border-radius:10px;display:block">' +
      '<use id="housePanelUse" href="#house-room"/></svg>' +
      '<div class="card-note" id="houseNow" style="text-align:center;margin-top:10px"></div>';
    p.appendChild(art);

    D.house.forEach(function (h, i) {
      var card = cardEl(i === 0 ? '🚪' : '🎬', h.name, 'hnote-' + h.id, 'hbtn-' + h.id);
      card.id = 'hcard-' + h.id;
      card.querySelector('#hbtn-' + h.id).addEventListener('click', function () {
        buyHouse(i);
      });
      p.appendChild(card);
    });
    patchHouse();
  }

  function patchHouse() {
    var use = $('housePanelUse');
    if (use) use.setAttribute('href', state.houseIndex >= 1 ? '#house-studio' : '#house-room');
    var now = $('houseNow');
    if (now) now.textContent = 'بيتك الحالي: ' + D.house[state.houseIndex].name +
      ' · ' + slotsTotal() + ' خانات أعضاء';

    D.house.forEach(function (h, i) {
      var btn = $('hbtn-' + h.id);
      var note = $('hnote-' + h.id);
      var card = $('hcard-' + h.id);
      if (!btn || !card) return;

      var desc = h.slots + ' خانات' +
        (h.incomeBonus > 0 ? ' · ' + ltr('+' + Math.round(h.incomeBonus * 100) + '%') + ' على كل الدخل' : '');

      if (i <= state.houseIndex) {
        note.textContent = desc;
        btn.textContent = 'عندك ✓';
        btn.disabled = true;
        btn.classList.add('is-owned');
        card.classList.remove('is-locked');
      } else {
        note.textContent = desc;
        btn.textContent = 'رقّي · ' + fmt(h.cost) + ' 💰';
        btn.disabled = state.money < h.cost;
        btn.classList.remove('is-owned');
        card.classList.remove('is-locked');
      }
    });
  }

  function buyHouse(i) {
    if (i !== state.houseIndex + 1) return;
    var h = D.house[i];
    if (state.money < h.cost) return;
    state.money -= h.cost;
    state.houseIndex = i;
    sfx.buy();
    $('houseUse').setAttribute('href', state.houseIndex >= 1 ? '#house-studio' : '#house-room');
    patchHouse();
    updateHeader();
    save();
  }

  function buildRank() {
    var p = $('panel-rank');
    p.innerHTML = '<div id="rankRows"></div>' +
      '<p class="empty-note">الكلانات الثانية تكبر مع الوقت — لا تتأخر.</p>';
    patchRank();
  }

  function patchRank() {
    var holder = $('rankRows');
    if (!holder) return;
    var rows = rankList();
    var html = '';
    rows.forEach(function (r, i) {
      html += '<div class="rank-row' + (r.you ? ' is-you' : '') + '">' +
        '<div class="rank-pos">' + (i + 1) + '</div>' +
        '<div class="rank-name"></div>' +
        '<div class="rank-subs">' + fmt(r.subs) + ' 👥</div>' +
      '</div>';
    });
    holder.innerHTML = html;
    // الأسماء تُكتب كنص حتى لا يُفسَّر اسم الكلان كـ HTML
    var nameEls = holder.querySelectorAll('.rank-name');
    rows.forEach(function (r, i) {
      if (nameEls[i]) nameEls[i].textContent = r.name + (r.you ? ' (أنت)' : '');
    });
  }

  function patchActivePanel() {
    var tab = activeTab();
    if (builtPanel !== tab) { buildPanel(tab); return; }
    if (tab === 'members') patchMembers();
    else if (tab === 'equipment') patchEquipment();
    else if (tab === 'house') patchHouse();
    else if (tab === 'rank') patchRank();
    else if (tab === 'decisions') patchDecisions();
  }

  /* ========== الضغط على زر التصوير ========== */
  function onRecord(ev) {
    var cv = clickValue();
    state.money += cv.money;
    state.subs += cv.subs;

    var layer = $('clickLayer');
    var el = document.createElement('div');
    el.className = 'float-num';
    el.textContent = ltr('+' + fmtRate(cv.money)) + ' 💰';

    var rect = layer.getBoundingClientRect();
    var x = rect.width / 2;
    var y = rect.height / 2;
    if (ev && ev.clientX) {
      x = ev.clientX - rect.left;
      y = ev.clientY - rect.top;
    }
    el.style.left = (x + (Math.random() * 40 - 20)) + 'px';
    el.style.top = (y - 20) + 'px';
    layer.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 950);

    sfx.click();
    updateHeader();
    checkGoals();
  }

  /* ========== الحلقة الرئيسية ========== */
  function tick() {
    var now = Date.now();
    var dt = (now - lastTick) / 1000;
    lastTick = now;
    if (dt <= 0) return;
    if (dt > 60) dt = 60;   // تبويب كان نائمًا: لا تعطِ دفعة ضخمة هنا

    var r = totalRates();
    state.money += r.money * dt;
    state.subs += r.subs * dt;

    D.rivals.forEach(function (rv) {
      state.rivalSubs[rv.id] += rv.growthPerSec * dt;
    });

    updateTrend();
    updateDecisions();
    checkGoals();
    updateHeader();

    if (now - lastPanelPatch > 250) {
      lastPanelPatch = now;
      patchActivePanel();
    }
    if (now - lastSave > D.autosaveMs) {
      lastSave = now;
      save();
    }
  }

  /* ========== ربط الأحداث ========== */
  function wire() {
    $('startBtn').addEventListener('click', startNewGame);
    $('clanNameInput').addEventListener('input', function () { $('nameError').hidden = true; });
    $('clanNameInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') startNewGame();
    });

    $('recordBtn').addEventListener('click', onRecord);

    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (tab) {
      tab.addEventListener('click', function () {
        document.querySelectorAll('.tab').forEach(function (t) { t.classList.remove('is-active'); });
        document.querySelectorAll('.panel').forEach(function (p) { p.classList.remove('is-active'); });
        tab.classList.add('is-active');
        $('panel-' + tab.dataset.tab).classList.add('is-active');
        buildPanel(tab.dataset.tab);
      });
    });

    $('settingsBtn').addEventListener('click', function () { openModal('settingsModal'); });

    $('decisionBanner').addEventListener('click', openDecision);
    // زر "افتح" داخل تبويب قراراتي (المحتوى يتجدد، فنربطه من فوق)
    $('panel-decisions').addEventListener('click', function (e) {
      if (e.target.closest('[data-open-decision]')) openDecision();
    });

    $('soundToggle').addEventListener('click', function () {
      state.soundOn = !state.soundOn;
      $('soundState').textContent = state.soundOn ? 'مشغّل' : 'مطفي';
      if (state.soundOn) sfx.click();
      save();
    });

    $('resetBtn').addEventListener('click', function () { openModal('confirmModal'); });

    $('confirmResetBtn').addEventListener('click', function () {
      wipe();
      closeModal();
      state = null;
      $('gameScreen').classList.remove('is-active');
      $('setupScreen').classList.add('is-active');
      $('clanNameInput').value = '';
      setupChoice = { colorId: D.clanColors[0].id, logoId: D.logos[0].id };
      buildSetup();
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) {
      b.addEventListener('click', closeModal);
    });

    function saveNow() { if (state) save(); }
    window.addEventListener('pagehide', saveNow);
    window.addEventListener('beforeunload', saveNow);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') saveNow();
      else lastTick = Date.now();
    });
  }

  /* ========== الإقلاع ========== */
  function boot() {
    buildSetup();
    wire();

    var loaded = load();
    if (loaded) {
      state = loaded;
      $('soundState').textContent = state.soundOn ? 'مشغّل' : 'مطفي';
      enterGame();
      applyOffline();
    }

    lastTick = Date.now();
    lastSave = Date.now();
    setInterval(function () { if (state) tick(); }, D.tickMs);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* للاختبار الآلي فقط */
  window.__game = {
    getState: function () { return state; },
    setState: function (patch) { Object.keys(patch).forEach(function (k) { state[k] = patch[k]; }); },
    totalRates: totalRates,
    clickValue: clickValue,
    fmt: fmt,
    save: save,
    refIncome: refIncome,
    clickFactor: function () { return buffFactor('click'); },
    incomeFactor: function () { return buffFactor('income'); }
  };
})();
