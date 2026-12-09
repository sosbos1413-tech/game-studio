/* ============================================================
   اصنع كلانك — ملف الإعدادات والأرقام
   كل رقم في اللعبة موجود هنا. عدّل القيم واحفظ وحدّث الصفحة.
   ============================================================ */

var GAME_DATA = {

  /* ---------- عام ---------- */
  saveKey: 'make-your-clan-save-v1', // مفتاح الحفظ في المتصفح
  autosaveMs: 5000,                  // كل كم ميلي ثانية يحفظ تلقائيًا (5000 = 5 ثوانٍ)
  tickMs: 100,                       // نبضة اللعبة (كل كم ميلي ثانية يُحسب الدخل)

  /* ---------- ألوان الكلان (٦ ألوان) ---------- */
  clanColors: [
    { id: 'red',    name: 'أحمر',  value: '#e23b3b' },
    { id: 'blue',   name: 'أزرق',  value: '#3b82f6' },
    { id: 'green',  name: 'أخضر',  value: '#22c55e' },
    { id: 'purple', name: 'بنفسجي', value: '#a855f7' },
    { id: 'orange', name: 'برتقالي', value: '#f97316' },
    { id: 'cyan',   name: 'سماوي', value: '#06b6d4' }
  ],

  /* ---------- الشعارات (٦ شعارات SVG) ---------- */
  logos: [
    { id: 'shield', name: 'درع' },
    { id: 'crown',  name: 'تاج' },
    { id: 'star',   name: 'نجمة' },
    { id: 'bolt',   name: 'برق' },
    { id: 'fire',   name: 'نار' },
    { id: 'falcon', name: 'صقر' }
  ],

  /* ---------- قيمة الضغطة الأساسية (بجوال فقط) ---------- */
  baseClick: {
    money: 1,    // فلوس لكل ضغطة
    subs: 0.2    // مشتركين لكل ضغطة
  },

  /* ---------- المعدات (ترفع قيمة الضغطة، تُشترى بالترتيب) ----------
     قيمة الضغطة = الأساس × حاصل ضرب مضاعفات كل المعدات المملوكة.
     جوال ×1 ثم كاميرا ×3 ثم إضاءة ×3 ثم استوديو مونتاج ×4  =  ×36 بالنهاية */
  equipment: [
    { id: 'phone',       name: 'جوال',            cost: 0,      clickMultiplier: 1 },
    { id: 'camera',      name: 'كاميرا',          cost: 1000,   clickMultiplier: 3 },
    { id: 'lights',      name: 'إضاءة',           cost: 15000,  clickMultiplier: 3 },
    { id: 'editStudio',  name: 'استوديو مونتاج',  cost: 150000, clickMultiplier: 4 }
  ],

  /* ---------- بيت الكلان ----------
     slots = كم عضو يقدر يوقّع. incomeBonus = زيادة على كل الدخل (0.5 = +50%) */
  house: [
    { id: 'room',   name: 'غرفة',    cost: 0,     slots: 2, incomeBonus: 0 },
    { id: 'studio', name: 'استوديو', cost: 25000, slots: 4, incomeBonus: 0.5 }
  ],

  /* ---------- الأعضاء (الدخل التلقائي) ----------
     cost          = سعر التوقيع، وهو أيضًا أساس حساب سعر الترقية
     incomePerSec  = فلوس في الثانية عند المستوى ١
     subsPerSec    = مشتركين في الثانية عند المستوى ١
     requiresHouse = رقم مستوى البيت المطلوب (0 = غرفة، 1 = استوديو) */
  members: [
    { id: 'abusaud', name: 'أبو سعود', specialty: 'قيمنق',  emoji: '🎮', cost: 50,    incomePerSec: 1,   subsPerSec: 0.1,  requiresHouse: 0 },
    { id: 'nouf',    name: 'نوف',      specialty: 'طبخ',    emoji: '🍳', cost: 600,   incomePerSec: 8,   subsPerSec: 0.5,  requiresHouse: 0 },
    { id: 'fahd',    name: 'فهد',      specialty: 'مقالب',  emoji: '🎭', cost: 7000,  incomePerSec: 50,  subsPerSec: 3,    requiresHouse: 1 },
    { id: 'reem',    name: 'ريم',      specialty: 'تحديات', emoji: '🏆', cost: 80000, incomePerSec: 300, subsPerSec: 15,   requiresHouse: 1 }
  ],

  /* ---------- ترقية الأعضاء ----------
     سعر الترقية     = سعر التوقيع × costGrowth ^ المستوى الحالي
     مضاعف الدخل     = (1 + perLevelIncrease × (المستوى-1)) × 2 ^ (المستوى ÷ doubleEvery)
     perLevelIncrease = زيادة كل مستوى (0.10 = +10% من الدخل الأساسي لكل مستوى)
                        خلّها 0 إذا تبي الدخل يزيد فقط كل ٢٥ مستوى */
  upgrade: {
    costGrowth: 1.10,
    perLevelIncrease: 0.10,
    doubleEvery: 25,
    maxLevel: 100
  },

  /* ---------- الترند ----------
     كل intervalMs يطلع ترند لتخصص عشوائي، يستمر durationMs، ويضرب دخل التخصص × multiplier */
  trend: {
    intervalMs: 180000,  // كل ٣ دقائق
    durationMs: 60000,   // يستمر ٦٠ ثانية
    multiplier: 3        // ×٣ دخل
  },

  /* ---------- أهداف أزرار يوتيوب ----------
     permanentIncomeBonus = زيادة دائمة على كل الدخل (0.25 = +25%) */
  goals: [
    { id: 'silver', name: 'الزر الفضي',  subs: 100000,  rewardMoney: 10000,  permanentIncomeBonus: 0 },
    { id: 'gold',   name: 'الزر الذهبي', subs: 1000000, rewardMoney: 200000, permanentIncomeBonus: 0.25 }
  ],

  /* ---------- الكلانات المنافسة في الترتيب ----------
     subs = مشتركينهم في البداية، growthPerSec = كم يزيدون في الثانية */
  rivals: [
    { id: 'r1', name: 'كلان الصقور',   subs: 2500,    growthPerSec: 0.4 },
    { id: 'r2', name: 'شباب المجرة',   subs: 48000,   growthPerSec: 1.8 },
    { id: 'r3', name: 'فريق الرعد',    subs: 260000,  growthPerSec: 6 },
    { id: 'r4', name: 'نجوم الديرة',   subs: 900000,  growthPerSec: 18 },
    { id: 'r5', name: 'عيال الاستوديو', subs: 3200000, growthPerSec: 45 },
    { id: 'r6', name: 'إمبراطورية ليل', subs: 9500000, growthPerSec: 90 }
  ],

  /* ---------- الأرباح وأنت طالع ----------
     maxHours = أقصى عدد ساعات تُحتسب، rate = نسبة الدخل (0.5 = 50%) */
  offline: {
    maxHours: 8,
    rate: 0.5
  },

  /* ============================================================
     القرارات
     ------------------------------------------------------------
     كل فترة يطلع قرار ينتظر اللاعب (ما يختفي لين يختار).
     نوعان:
       • قرارات عادية: تتكرر، لها ثمن أو مخاطرة، ومفعولها مؤقت غالبًا.
       • قرارات الطريق (once:true): تطلع مرة وحدة عند عدد مشتركين معيّن،
         ومفعولها دائم — هذي اللي تحدد "شخصية" كلانك.

     الخيار (choice):
       label    = نص الزر
       desc     = سطر يشرح المخاطرة/المكسب للاعب
       cost     = { incomeSecs } يُدفع فورًا. ويقفل الزر إذا ما عنده فلوس
       outcomes = قائمة نتائج، كل نتيجة لها chance (مجموعها 1)

     التأثيرات (effects) داخل كل نتيجة:
       incomeSecs = فلوس بقيمة كذا ثانية من دخلك (سالب = خسارة)
       moneyPct   = نسبة من فلوسك الحالية (0.1 = +10%)
       subsPct    = نسبة من مشتركينك الحاليين
       buff       = { name, income, click, ms }  تأثير مؤقت
                    income/click: 0.3 = +30%، -0.3 = -30%
       perk       = { income, click, trendDuration, offline, subs }  دائم
     ============================================================ */
  decisions: {
    firstDelayMs: 60000,   // أول قرار بعد كم من بداية اللعب
    minGapMs: 90000,       // أقل فاصل بين قرار وقرار
    maxGapMs: 150000,      // أطول فاصل
    historyLimit: 12,      // كم قرار يتذكّر في السجل

    /* أسماء المزايا الدائمة كما تظهر للاعب */
    perkLabels: {
      income: 'دخل الأعضاء',
      click: 'قيمة الضغطة',
      trendDuration: 'مدة الترند',
      offline: 'أرباح الغياب',
      subs: 'نمو المشتركين'
    },

    events: [

      /* ---------- قرارات الطريق (مرة وحدة، أثرها دائم) ---------- */
      {
        id: 'identity', once: true, path: true, minSubs: 3000, emoji: '🧭',
        title: 'اختر هوية كلانك',
        text: 'كلانك بدأ يكبر، والناس تسأل: وش نوع المحتوى اللي تقدّمه؟ اختيارك هذا يلازمك بقية اللعبة.',
        choices: [
          { label: '🎯 جودة عالية', desc: 'دخل الأعضاء +10% دائمًا',
            outcomes: [{ chance: 1, text: 'كلانك صار يعرف بالجودة.', effects: { perk: { income: 0.10 } } }] },
          { label: '📈 كمية وسرعة', desc: 'قيمة الضغطة +50% دائمًا',
            outcomes: [{ chance: 1, text: 'كلانك ينزّل فيديوهات أكثر من الكل.', effects: { perk: { click: 0.5 } } }] },
          { label: '🔥 ملوك الترند', desc: 'الترند يستمر أطول بـ 50% دائمًا',
            outcomes: [{ chance: 1, text: 'كلانك يلحق كل موجة قبل غيره.', effects: { perk: { trendDuration: 0.5 } } }] }
        ]
      },
      {
        id: 'direction', once: true, path: true, minSubs: 40000, emoji: '🛤️',
        title: 'وين توصّل كلانك؟',
        text: 'كلانك صار اسم معروف. كل طريق له مكسب… وله ثمن.',
        choices: [
          { label: '🏢 شركة إنتاج', desc: 'أرباح الغياب +25%، لكن قيمة الضغطة -20%',
            outcomes: [{ chance: 1, text: 'كلانك صار يشتغل حتى وأنت نايم.', effects: { perk: { offline: 0.25, click: -0.2 } } }] },
          { label: '🎪 مجتمع المعجبين', desc: 'نمو المشتركين +30%، لكن دخل الأعضاء -5%',
            outcomes: [{ chance: 1, text: 'جمهورك صار عيلة وحدة.', effects: { perk: { subs: 0.30, income: -0.05 } } }] },
          { label: '💎 علامة تجارية', desc: 'دخل الأعضاء +15%، لكن نمو المشتركين -10%',
            outcomes: [{ chance: 1, text: 'اسم كلانك صار يسوّى فلوس.', effects: { perk: { income: 0.15, subs: -0.10 } } }] }
        ]
      },
      {
        id: 'legacy', once: true, path: true, minSubs: 400000, emoji: '🏛️',
        title: 'وش الإرث اللي تتركه؟',
        text: 'أنت الحين بين الكبار. هذا آخر قرار كبير في طريقك.',
        choices: [
          { label: '👑 الهيمنة', desc: 'دخل الأعضاء +20%، لكن أرباح الغياب -15%',
            outcomes: [{ chance: 1, text: 'ما أحد ينافسك على القمة.', effects: { perk: { income: 0.20, offline: -0.15 } } }] },
          { label: '🌍 الانتشار', desc: 'نمو المشتركين +35%، ودخل الأعضاء +5%',
            outcomes: [{ chance: 1, text: 'كلانك صار معروف بكل مكان.', effects: { perk: { subs: 0.35, income: 0.05 } } }] },
          { label: '🧘 الاستقرار', desc: 'أرباح الغياب +35%، وقيمة الضغطة +30%',
            outcomes: [{ chance: 1, text: 'كلانك ثابت مهما تغيّر السوق.', effects: { perk: { offline: 0.35, click: 0.3 } } }] }
        ]
      },

      /* ---------- قرارات عادية (تتكرر) ---------- */
      {
        id: 'sponsor', minSubs: 0, emoji: '💼',
        title: 'عرض راعي',
        text: 'شركة مشروبات طاقة تبي تعلن عندك. الفلوس حلوة، بس جمهورك يكره الإعلانات الكثيرة.',
        choices: [
          { label: 'اقبل العرض', desc: 'فلوس فورية، بس بعض المشتركين يزعلون',
            outcomes: [{ chance: 1, text: 'استلمت المبلغ، وطلع لك كم تعليق زعلان.', effects: { incomeSecs: 180, subsPct: -0.03 } }] },
          { label: 'ارفض', desc: 'ما تكسب شي، بس جمهورك يحترم قرارك',
            outcomes: [{ chance: 1, text: 'الناس شافت إنك ما تبيع نفسك.', effects: { buff: { name: 'احترام الجمهور', income: 0.15, ms: 120000 } } }] },
          { label: 'فاوضهم على سعر أعلى', desc: 'مخاطرة: يا ضعف المبلغ، يا يسحبون العرض',
            outcomes: [
              { chance: 0.55, text: 'فاوضتهم ودفعوا ضعف المبلغ!', effects: { incomeSecs: 360 } },
              { chance: 0.45, text: 'زعلوا من الطلب وسحبوا العرض.', effects: {} }
            ] }
        ]
      },
      {
        id: 'idea', minSubs: 500, emoji: '💡',
        title: 'فكرة مجنونة',
        text: 'خطرت ببالك فكرة تحدي غريبة. ممكن تنجح وممكن تضيّع وقتك.',
        choices: [
          { label: 'صوّرها فورًا', desc: 'مخاطرة: ربح كبير أو خسارة بسيطة',
            outcomes: [
              { chance: 0.45, text: 'الفكرة انتشرت وأعجبت الناس!', effects: { incomeSecs: 150, subsPct: 0.05 } },
              { chance: 0.55, text: 'ما تفاعل معها أحد، ضاع الوقت.', effects: { incomeSecs: -30 } }
            ] },
          { label: 'خلّها لوقت ثاني', desc: 'بدون مخاطرة ولا مكسب',
            outcomes: [{ chance: 1, text: 'حفظت الفكرة في الدفتر.', effects: {} }] }
        ]
      },
      {
        id: 'controversy', minSubs: 2000, emoji: '🔥',
        title: 'فيديو مثير للجدل',
        text: 'عندك فكرة فيديو جريئة ممكن تفجّر الدنيا… أو تنقلب عليك.',
        choices: [
          { label: 'انشره كما هو', desc: 'مخاطرة عالية: انتشار ضخم أو هجوم',
            outcomes: [
              { chance: 0.5, text: 'انفجر الفيديو وصار ترند!', effects: { subsPct: 0.10, buff: { name: 'انتشار', income: 0.4, ms: 120000 } } },
              { chance: 0.5, text: 'الجمهور هاجمك والتعليقات سودا.', effects: { subsPct: -0.05, incomeSecs: -60 } }
            ] },
          { label: 'خفّف حدّته وانشره', desc: 'أأمن: مكسب أقل وبدون خسارة',
            outcomes: [{ chance: 1, text: 'نزل الفيديو وعجب الناس.', effects: { subsPct: 0.02 } }] },
          { label: 'احذفه', desc: 'بدون مخاطرة ولا مكسب',
            outcomes: [{ chance: 1, text: 'حذفت الفكرة وكملت يومك.', effects: {} }] }
        ]
      },
      {
        id: 'raise', minSubs: 1000, needsMember: true, emoji: '💵',
        title: 'عضو يطلب زيادة',
        text: 'أحد أعضاء الفريق يقول إنه يستاهل أكثر، وإلا بيروح يشتغل مع كلان ثاني.',
        choices: [
          { label: 'وافق على الزيادة', desc: 'تدفع الحين، ودخل الأعضاء +3% دائمًا', cost: { incomeSecs: 120 },
            outcomes: [{ chance: 1, text: 'الفريق حماسه ارتفع.', effects: { perk: { income: 0.03 } } }] },
          { label: 'فاوضه', desc: 'مخاطرة: يتفاهم معك أو يتضايق',
            outcomes: [
              { chance: 0.6, text: 'اتفقتوا على نص الطريق.', effects: { buff: { name: 'فريق راضي', income: 0.10, ms: 180000 } } },
              { chance: 0.4, text: 'طلع من المكتب معصّب.', effects: { buff: { name: 'فريق متضايق', income: -0.20, ms: 180000 } } }
            ] },
          { label: 'ارفض', desc: 'توفّر فلوس، بس المعنويات تنزل',
            outcomes: [{ chance: 1, text: 'الجو في الفريق صار ثقيل.', effects: { buff: { name: 'معنويات واطية', income: -0.15, ms: 180000 } } }] }
        ]
      },
      {
        id: 'marathon', minSubs: 1000, emoji: '🎥',
        title: 'ماراثون بث مباشر',
        text: 'جمهورك يبي بث طويل. تقدر تقوده بنفسك، أو تخلي الفريق يشتغل وأنت ترتاح.',
        choices: [
          { label: 'قدّم البث بنفسك', desc: 'الضغطة ×2، لكن دخل الأعضاء -30% دقيقتين',
            outcomes: [{ chance: 1, text: 'بدأ البث… والدردشة مشتعلة!', effects: { buff: { name: 'ماراثون البث', click: 1.0, income: -0.30, ms: 120000 } } }] },
          { label: 'خل الفريق يقدّم', desc: 'دخل الأعضاء +30%، لكن الضغطة -50% دقيقتين',
            outcomes: [{ chance: 1, text: 'الفريق ماسك الشاشة وأنت تراقب.', effects: { buff: { name: 'الفريق يقود', income: 0.30, click: -0.5, ms: 120000 } } }] },
          { label: 'تجاهل الطلب', desc: 'بدون مخاطرة ولا مكسب',
            outcomes: [{ chance: 1, text: 'الجمهور فهم وراح.', effects: {} }] }
        ]
      },
      {
        id: 'broken', minSubs: 3000, emoji: '🛠️',
        title: 'المعدات تعطلت',
        text: 'الكاميرا بدأت تهنج قبل تصوير مهم.',
        choices: [
          { label: 'صلّحها بسرعة', desc: 'تدفع، وتصوير ممتاز دقيقتين (دخل +20%)', cost: { incomeSecs: 90 },
            outcomes: [{ chance: 1, text: 'رجعت الكاميرا زي الجديدة.', effects: { buff: { name: 'تصوير ممتاز', income: 0.20, ms: 120000 } } }] },
          { label: 'ارتجل بجوالك', desc: 'مخاطرة: عفوية تعجب الناس أو جودة تنفّرهم',
            outcomes: [
              { chance: 0.5, text: 'طلع الفيديو عفوي وحبّه الناس.', effects: { subsPct: 0.03 } },
              { chance: 0.5, text: 'الجودة ضعيفة والناس انتبهت.', effects: { subsPct: -0.02 } }
            ] }
        ]
      },
      {
        id: 'hate', minSubs: 5000, emoji: '💬',
        title: 'موجة تعليقات سلبية',
        text: 'مجموعة حسابات تهاجم كلانك. تتجاهلهم؟ ولا ترد؟',
        choices: [
          { label: 'تجاهلها', desc: 'بدون خسارة فلوس، بس ضغط نفسي',
            outcomes: [{ chance: 1, text: 'مرّت الموجة، بس أثّرت على الفريق.', effects: { buff: { name: 'ضغط نفسي', income: -0.10, ms: 120000 } } }] },
          { label: 'رد بفيديو', desc: 'تدفع، ومخاطرة: تعاطف أو تصعيد', cost: { incomeSecs: 60 },
            outcomes: [
              { chance: 0.65, text: 'ردّك انتشر وكسبت تعاطف.', effects: { subsPct: 0.04 } },
              { chance: 0.35, text: 'الرد زاد الطين بلّة.', effects: { subsPct: -0.02 } }
            ] }
        ]
      },
      {
        id: 'collab', minSubs: 8000, emoji: '🤝',
        title: 'كولاب مع يوتيوبر كبير',
        text: 'يوتيوبر أكبر منك يعرض عليك كولاب… وله شروطه.',
        choices: [
          { label: 'اقبل كولاب عادي', desc: 'تدفع، ومشتركين جدد غالبًا', cost: { incomeSecs: 180 },
            outcomes: [
              { chance: 0.7, text: 'جمهوره دخل قناتك!', effects: { subsPct: 0.08 } },
              { chance: 0.3, text: 'الكولاب ما حرّك الأرقام كثير.', effects: { subsPct: 0.01 } }
            ] },
          { label: 'اطلب نسبة من أرباحه', desc: 'مخاطرة: يوافق ويعطيك، أو يرفض',
            outcomes: [
              { chance: 0.4, text: 'وافق، وجاك مشتركين وفلوس!', effects: { subsPct: 0.12, incomeSecs: 90 } },
              { chance: 0.6, text: 'انحرج ورفض الكولاب كله.', effects: {} }
            ] },
          { label: 'ارفض', desc: 'تحافظ على فلوسك',
            outcomes: [{ chance: 1, text: 'شكرته واعتذرت بأدب.', effects: {} }] }
        ]
      },
      {
        id: 'festival', minSubs: 20000, emoji: '🎪',
        title: 'مهرجان صنّاع المحتوى',
        text: 'مهرجان كبير بيجمع الكل. السفر غالي، بس العلاقات تفتح أبواب.',
        choices: [
          { label: 'سافر وشارك بنفسك', desc: 'تدفع كثير، ومشتركين + نمو دائم +3%', cost: { incomeSecs: 400 },
            outcomes: [{ chance: 1, text: 'عرّفت الناس بكلانك وكوّنت علاقات.', effects: { subsPct: 0.07, perk: { subs: 0.03 } } }] },
          { label: 'ابعث عضو من الفريق', desc: 'أرخص: مشتركين أقل', cost: { incomeSecs: 150 },
            outcomes: [{ chance: 1, text: 'مثّلكم الفريق بشكل حلو.', effects: { subsPct: 0.025 } }] },
          { label: 'ابقَ في البيت وركّز', desc: 'ما تدفع، والضغطة +30% دقيقة ونص',
            outcomes: [{ chance: 1, text: 'ركّزت على التصوير.', effects: { buff: { name: 'تركيز', click: 0.3, ms: 90000 } } }] }
        ]
      }
    ]
  }
};
