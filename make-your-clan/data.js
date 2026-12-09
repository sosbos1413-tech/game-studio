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
  }
};
