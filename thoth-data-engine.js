'use strict';

const fs = require('fs');

const ARABIC_GOVERNORATES = {
  Alexandria: ['alexandria', 'alex', 'اسكندرية', 'الاسكندرية'],
  Assiut: ['assiut', 'asyut', 'assiout', 'اسيوط'],
  Aswan: ['aswan', 'اسوان'],
  'Bani Swef': ['bani swef', 'beni suef', 'beni sweif', 'بني سويف'],
  Beheira: ['beheira', 'behera', 'buhayrah', 'البحيرة'],
  Cairo: ['cairo', 'القاهرة', 'القاهره'],
  Dakahlia: ['dakahlia', 'daqahliyah', 'الدقهلية', 'الدقهليه'],
  Damietta: ['damietta', 'دمياط'],
  'ElBahr ElAhmar': ['red sea', 'el bahr el ahmar', 'elbahr elahmar', 'البحر الاحمر'],
  'ElWadi ElGadid': ['new valley', 'el wadi el gadid', 'elwadi elgadid', 'الوادي الجديد'],
  Fayoum: ['fayoum', 'faiyum', 'fayyum', 'الفيوم'],
  Gharbia: ['gharbia', 'gharbiya', 'الغربية', 'الغربيه'],
  Giza: ['giza', 'gizah', 'الجيزة', 'الجيزه'],
  Ismailya: ['ismailia', 'ismailya', 'ismailiya', 'الاسماعيلية', 'الاسماعيليه'],
  'Kafr Elsheikh': ['kafr el sheikh', 'kafr elsheikh', 'kafr al sheikh', 'كفر الشيخ'],
  Luxor: ['luxor', 'الاقصر'],
  Matrouh: ['matrouh', 'matruh', 'marsa matrouh', 'مطروح'],
  Menia: ['minya', 'menia', 'minia', 'المنيا'],
  Monofia: ['monufia', 'monofia', 'menoufia', 'المنوفية', 'المنوفيه'],
  'Port Said': ['port said', 'portsaid', 'بورسعيد', 'بور سعيد'],
  Qena: ['qena', 'قنا'],
  Qualioubia: ['qalyubia', 'qualioubia', 'qaliubiya', 'qalyoubia', 'القليوبية', 'القليوبيه'],
  Sharkia: ['sharkia', 'sharqia', 'sharqiya', 'الشرقية', 'الشرقيه'],
  Sohag: ['sohag', 'suhag', 'سوهاج'],
  'South Sinai': ['south sinai', 'جنوب سيناء'],
  Suez: ['suez', 'السويس']
};

const METRICS = [
  { id: 'total_households', name: 'Total weighted households', kind: 'h', unit: 'weighted households', digits: 0, aliases: ['total households', 'total number of households', 'number of households', 'how many households', 'household count', 'weighted households', 'count of households', 'households in selection', 'households in the survey', 'اجمالي عدد الاسر', 'اجمالي الاسر', 'عدد الاسر', 'مجموع الاسر', 'كام اسره', 'كم اسره', 'عدد العائلات'], calc: h => h.w },
  { id: 'total_people', name: 'Total weighted people', kind: 'i', unit: 'weighted people', digits: 0, aliases: ['total people', 'total number of people', 'number of people', 'how many people', 'total individuals', 'number of individuals', 'weighted people', 'total population', 'population count', 'survey population', 'people in selection', 'اجمالي عدد الافراد', 'اجمالي الافراد', 'عدد الافراد', 'اجمالي السكان', 'عدد السكان', 'كام فرد', 'كم فرد', 'عدد الاشخاص'], calc: i => i.w },
  { id: 'income', name: 'Average annual household income', kind: 'h', unit: 'EGP/year', digits: 0, aliases: ['income', 'household income', 'annual income', 'earnings', 'دخل', 'الدخل', 'متوسط الدخل', 'بيكسبوا'], calc: h => div(h.inc, h.w) },
  { id: 'income_per_capita', name: 'Average annual income per person', kind: 'h', unit: 'EGP/year', digits: 0, aliases: ['income per capita', 'per capita income', 'income per person', 'average income per person', 'دخل الفرد', 'متوسط دخل الفرد', 'نصيب الفرد من الدخل'], calc: h => div(h.inc, h.p) },
  { id: 'spending', name: 'Average annual household spending', kind: 'h', unit: 'EGP/year', digits: 0, aliases: ['spending', 'expenditure', 'expenses', 'مصروفات', 'الانفاق', 'إنفاق', 'مصاريف', 'المصاريف', 'بيصرفوا'], calc: h => div(h.exp, h.w) },
  { id: 'savings', name: 'Household savings rate', kind: 'h', unit: '%', aliases: ['saving', 'savings', 'savings rate', 'ادخار', 'التوفير', 'تحويش'], calc: h => pct(h.inc - h.exp, h.inc) },
  { id: 'food', name: 'Food share of spending', kind: 'h', unit: '%', aliases: ['food', 'food share', 'food spending', 'اكل', 'الأكل', 'الغذاء', 'طعام', 'الاكل والشرب'], calc: h => pct(h.food, h.exp) },
  { id: 'housing', name: 'Housing share of spending', kind: 'h', unit: '%', aliases: ['housing', 'rent', 'housing costs', 'housing spending', 'سكن', 'السكن', 'ايجار'], calc: h => pct(h.hous, h.exp) },
  { id: 'health_spending', name: 'Health share of spending', kind: 'h', unit: '%', aliases: ['health spending', 'medical spending', 'health expenditure', 'health share', 'انفاق صحي', 'الانفاق الصحي', 'مصاريف العلاج', 'مصاريف الصحه'], calc: h => pct(h.hlth, h.exp) },
  { id: 'education_spending', name: 'Education share of spending', kind: 'h', unit: '%', aliases: ['education spending', 'school spending', 'education expenditure', 'education share', 'انفاق التعليم', 'مصاريف التعليم', 'مصاريف المدارس'], calc: h => pct(h.edu, h.exp) },
  { id: 'transport', name: 'Transport share of spending', kind: 'h', unit: '%', aliases: ['transport', 'transportation', 'transport spending', 'مواصلات', 'المواصلات', 'النقل'], calc: h => pct(h.trn, h.exp) },
  { id: 'clothing_spending', name: 'Clothing share of spending', kind: 'h', unit: '%', aliases: ['clothing', 'clothing spending', 'clothes', 'ملابس', 'الهدوم', 'مصاريف الملابس'], calc: h => pct(h.clo, h.exp) },
  { id: 'communication_spending', name: 'Communication share of spending', kind: 'h', unit: '%', aliases: ['communication', 'communication spending', 'telecom', 'اتصالات', 'الاتصالات'], calc: h => pct(h.com, h.exp) },
  { id: 'recreation_spending', name: 'Recreation share of spending', kind: 'h', unit: '%', aliases: ['recreation', 'recreation spending', 'entertainment', 'ترفيه', 'الترفيه'], calc: h => pct(h.rec, h.exp) },
  { id: 'restaurants_spending', name: 'Restaurants share of spending', kind: 'h', unit: '%', aliases: ['restaurants', 'restaurant spending', 'dining out', 'مطاعم', 'المطاعم'], calc: h => pct(h.rst, h.exp) },
  { id: 'internet', name: 'Households with internet access', kind: 'h', unit: '%', aliases: ['internet', 'online', 'broadband', 'wifi', 'انترنت', 'الإنترنت', 'نت'], calc: h => pct(h.net, h.w) },
  { id: 'piped_water', name: 'Households with piped water', kind: 'h', unit: '%', aliases: ['piped water', 'water access', 'running water', 'tap water', 'water', 'مياه', 'المياه', 'مياه مواسير', 'مياه الشرب', 'حنفيه'], calc: h => pct(h.pipe, h.w) },
  { id: 'remittances', name: 'Remittance-reliant households', kind: 'h', unit: '%', aliases: ['remittance', 'remittances', 'transfers', 'money transfers', 'تحويلات', 'حوالات'], calc: h => pct(h.s2, h.w) },
  { id: 'wages', name: 'Households relying on wages', kind: 'h', unit: '%', aliases: ['wage', 'wages', 'salary', 'salaries', 'مرتب', 'مرتبات', 'رواتب', 'اجور'], calc: h => pct(h.s0, h.w) },
  { id: 'business', name: 'Households relying on own business', kind: 'h', unit: '%', aliases: ['business income', 'own business', 'مشروع خاص', 'اعمال خاصة'], calc: h => pct(h.s1, h.w) },
  { id: 'household_size', name: 'Average household size', kind: 'h', unit: 'people/household', aliases: ['household size', 'family size', 'people per household', 'حجم الاسرة', 'متوسط حجم الاسرة', 'عدد افراد الاسرة', 'متوسط عدد افراد الاسرة'], calc: h => div(h.p, h.w) },
  { id: 'earners', name: 'Average earners per household', kind: 'h', unit: 'earners/household', aliases: ['earners', 'income earners', 'breadwinners', 'earners per household', 'عاملين في الاسرة', 'المعيلين'], calc: h => div(h.e, h.w) },
  { id: 'literacy', name: 'Literacy rate age 10+', kind: 'i', unit: '%', aliases: ['literacy', 'literate', 'illiteracy', 'illiterate', 'read and write', 'قراءة', 'كتابة', 'محو الامية', 'الأمية', 'يقرا ويكتب', 'القراءه والكتابه'], calc: i => pct(i.lit, i.litD) },
  { id: 'insurance', name: 'Health insurance coverage', kind: 'i', unit: '%', aliases: ['insurance', 'health insurance', 'insured', 'تأمين', 'التأمين الصحي', 'تامين صحي', 'مؤمن عليهم'], calc: i => pct(i.ins, i.w) },
  { id: 'social_security', name: 'Social security coverage', kind: 'i', unit: '%', aliases: ['social security', 'social protection', 'pension', 'التأمينات الاجتماعية', 'تامينات اجتماعيه', 'الحمايه الاجتماعيه', 'معاش'], calc: i => pct(i.ss, i.w) },
  { id: 'enrolment', name: 'School enrolment age 6-17', kind: 'i', unit: '%', aliases: ['enrolment', 'enrollment', 'school enrollment', 'school enrolment', 'school attendance', 'التحاق', 'التعليم', 'المدرسة', 'الالتحاق بالمدارس'], calc: i => pct(i.s17y, i.s17) },
  { id: 'unemployment', name: 'Unemployment rate', kind: 'i', unit: '%', aliases: ['unemployment', 'unemployed', 'jobless', 'out of work', 'بطالة', 'البطاله', 'عاطلين', 'عاطل'], calc: i => pct(i.une, i.emp + i.une) },
  { id: 'labour', name: 'Labour force participation', kind: 'i', unit: '%', aliases: ['labour participation', 'labor participation', 'work participation', 'labour force', 'labor force', 'قوة العمل', 'المشاركة في العمل', 'سوق العمل'], calc: i => pct(i.act, i.lfD) },
  { id: 'chronic', name: 'Chronic disease prevalence', kind: 'i', unit: '%', aliases: ['chronic disease', 'chronic illness', 'chronic', 'امراض مزمنة', 'مرض مزمن', 'مزمن'], calc: i => pct(i.chr, i.w) },
  { id: 'disability', name: 'Disability prevalence', kind: 'i', unit: '%', aliases: ['disability', 'disabled', 'disabilities', 'اعاقة', 'ذوي الاعاقة', 'معاقين'], calc: i => pct(i.dis, i.w) },
  { id: 'no_formal_education', name: 'Adults 25+ with no formal education', kind: 'i', unit: '%', aliases: ['no formal education', 'uneducated', 'بدون تعليم', 'غير متعلمين'], calc: i => pct(i.e0, i.e25) },
  { id: 'primary_education', name: 'Adults 25+ with primary or lower secondary education', kind: 'i', unit: '%', aliases: ['primary education', 'primary school', 'lower secondary', 'ابتدائي', 'اعدادي', 'تعليم اساسي'], calc: i => pct(i.e1, i.e25) },
  { id: 'secondary_education', name: 'Adults 25+ with secondary education', kind: 'i', unit: '%', aliases: ['secondary education', 'secondary school', 'ثانوي', 'تعليم ثانوي'], calc: i => pct(i.e2, i.e25) },
  { id: 'post_secondary_education', name: 'Adults 25+ with post-secondary education', kind: 'i', unit: '%', aliases: ['post secondary education', 'post-secondary', 'فوق متوسط', 'معهد'], calc: i => pct(i.e3, i.e25) },
  { id: 'university', name: 'Adults 25+ with university education', kind: 'i', unit: '%', aliases: ['university', 'higher education', 'college', 'جامعة', 'جامعي', 'تعليم عالي'], calc: i => pct(i.e4, i.e25) }
];

const ASSETS = [
  ['Mobile phone', 'ph', ['mobile', 'phone', 'mobile phone', 'موبايل', 'هاتف', 'تليفون']],
  ['Television', 'tv', ['tv', 'television', 'تلفزيون', 'تليفزيون']],
  ['Refrigerator', 'fr', ['refrigerator', 'fridge', 'ثلاجة', 'تلاجه']],
  ['Washing machine', 'wm', ['washing machine', 'غسالة']],
  ['Satellite dish', 'sat', ['satellite', 'satellite dish', 'دش', 'ستالايت']],
  ['Water heater', 'wh', ['water heater', 'سخان']],
  ['Computer', 'pc', ['computer', 'pc', 'laptop', 'كمبيوتر', 'لابتوب']],
  ['Air conditioner', 'ac', ['air conditioner', 'air conditioning', 'ac', 'تكييف', 'مكيف']],
  ['Car or vehicle', 'car', ['car', 'vehicle', 'سيارة', 'عربيه']]
];

for (const [name, key, aliases] of ASSETS) {
  METRICS.push({ id: `asset_${key}`, name: `Households owning ${name}`, kind: 'h', unit: '%', aliases, calc: h => pct(h[key], h.w) });
}

// Bilingual aliases for the embedded breakdown dimensions (keyed by breakdown name).
const BREAKDOWN_ALIASES = {
  'Dwelling tenure': ['tenure', 'home ownership', 'homeownership', 'own or rent', 'owned or rented', 'rented homes', 'ملكية السكن', 'ملكيه المسكن', 'حيازة السكن', 'حيازه المسكن', 'ملك ولا ايجار', 'تمليك'],
  'Dwelling type': ['dwelling type', 'type of dwelling', 'type of home', 'housing type', 'apartment', 'villa', 'نوع السكن', 'نوع المسكن', 'شقة', 'شقق', 'فيلا'],
  'Crowding (persons per room)': ['crowding', 'overcrowding', 'overcrowded', 'persons per room', 'people per room', 'التزاحم', 'الزحام', 'ازدحام', 'كثافه السكن', 'افراد في الغرفه'],
  'Household composition': ['household composition', 'family composition', 'family structure', 'تكوين الاسرة', 'تركيب الاسرة', 'عدد الاطفال'],
  'Garbage disposal': ['garbage', 'trash', 'waste', 'rubbish', 'القمامة', 'الزبالة', 'المخلفات'],
  Sanitation: ['sanitation', 'sewage', 'sewer', 'toilet', 'الصرف الصحي', 'صرف صحي', 'المجاري', 'دورة المياه'],
  "Head's employment sector": ['head employment sector', 'household head sector', 'head of household sector', 'قطاع عمل رب الاسرة'],
  "Head's marital status": ['marital status', 'divorced', 'widowed', 'married', 'polygamous', 'الحالة الاجتماعية', 'الحالة الزواجية', 'مطلق', 'مطلقة', 'مطلقين', 'ارمل', 'ارامل', 'متزوج'],
  'Main occupation': ['occupation', 'occupations', 'profession', 'professions', 'jobs', 'المهنة', 'المهن', 'الوظيفة', 'الوظائف'],
  Industry: ['industry', 'industries', 'economic activity', 'economic sector', 'النشاط الاقتصادي', 'الصناعة', 'القطاع الاقتصادي', 'مجال العمل'],
  'Employment status': ['employment status', 'self employed', 'self-employed', 'employer', 'unpaid family worker', 'الحالة العملية', 'حالة العمل', 'صاحب عمل', 'لحسابه الخاص', 'بدون اجر'],
  'Employment sector': ['employment sector', 'government job', 'government jobs', 'private sector', 'public sector', 'قطاع العمل', 'القطاع الخاص', 'القطاع العام', 'حكومي', 'الحكومة'],
  'School type attended': ['school type', 'type of school', 'private school', 'public school', 'koranic', 'نوع المدرسة', 'المدارس الحكومية', 'المدارس الخاصة', 'ازهري', 'الازهر'],
  'Type of disability': ['type of disability', 'disability type', 'kinds of disability', 'نوع الاعاقة', 'انواع الاعاقة']
};

const CORE_METRICS = ['income', 'spending', 'food', 'literacy', 'insurance', 'unemployment'];

function div(a, b) { return b > 0 ? a / b : NaN; }
function pct(a, b) { return b > 0 ? (100 * a) / b : NaN; }
function round(value, digits = 1) { return Number.isFinite(value) ? Number(value.toFixed(digits)) : null; }

// Hamza/alef forms are unified BEFORE NFKD (NFKD would otherwise split them into alef + a combining mark).
function normalize(value) {
  return String(value || '').toLowerCase()
    .replace(/[أإآٱ]/g, 'ا').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660))
    .normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[\u060c\u061b\u061f]/g, ' ')
    .replace(/[^a-z0-9\u0600-\u06ff%+]+/g, ' ').replace(/\s+/g, ' ').trim();
}

const IS_AR = /[\u0600-\u06ff]/;
const PHRASE_CACHE = new Map();
// Whole-word phrase matching. Arabic allows common attached prefixes (و ف ب ل ك + ال/لل) and short suffixes on each token.
function phraseRegex(phrase) {
  let rx = PHRASE_CACHE.get(phrase);
  if (!rx) {
    if (IS_AR.test(phrase)) {
      const tokens = phrase.split(' ').map(token => {
        const core = token.replace(/^ال(?=\S{2})/, '');
        const esc = core.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return `(?:وب|ول|فب|فل|[وفبلك])?(?:ال|لل)?${esc}(?:ه|ها|هم|ات|ين|يه|يين|ي)?`;
      });
      rx = new RegExp(`(?:^| )${tokens.join(' ')}(?= |$)`);
    } else {
      const esc = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      rx = new RegExp(`(?:^| )${esc}(?:s|es)?(?= |$)`);
    }
    PHRASE_CACHE.set(phrase, rx);
  }
  return rx;
}
function hasPhrase(q, normalizedPhrase) { return Boolean(normalizedPhrase) && phraseRegex(normalizedPhrase).test(q); }
function hasAny(q, list) { return list.some(item => hasPhrase(q, normalize(item))); }
function stem(word) {
  if (IS_AR.test(word)) return word.replace(/^(?:وب|ول|فب|فل|[وفبلك])?(?:ال|لل)(?=\S{2})/, '');
  return word.length > 4 ? word.replace(/s$/, '') : word;
}

// Generic words never count as evidence for a metric/breakdown/chart on their own.
const STOP = new Set(['the', 'and', 'for', 'are', 'was', 'how', 'what', 'many', 'much', 'which', 'does', 'with', 'from', 'this', 'that', 'show', 'tell', 'about', 'egypt', 'data', 'dashboard', 'survey', 'rate', 'share', 'average', 'annual', 'household', 'people', 'person', 'population', 'percent', 'percentage', 'total', 'number', 'level', 'value', 'have', 'has', 'who', 'all', 'age', 'adult', 'per', 'chart', 'graph', 'plot', 'panel', 'explain', 'describe', 'current', 'view', 'where', 'goe', 'come', 'between', 'versu', 'there', 'their', 'they', 'can', 'you', 'please', 'more', 'most', 'less', 'highest', 'lowest', 'type', 'kind', 'own', 'main', 'head', 'other',
  'نسبه', 'متوسط', 'اسر', 'اسره', 'عدد', 'كام', 'ايه', 'في', 'من', 'علي', 'عن', 'مصر', 'بيانات', 'داتا', 'ناس', 'اد', 'قد', 'هل', 'كم', 'ما', 'هي', 'هو', 'دي', 'ده', 'اللي', 'الي', 'مع', 'بين', 'نوع', 'انواع', 'معدل', 'اشرح', 'وضح', 'تشارت', 'شارت', 'رسم', 'بياني']);

function scoreDetail(query, labels) {
  const words = new Set(query.split(' ').map(stem).filter(word => word.length > 2 && !STOP.has(word)));
  let score = 0, matchedPhrase = '';
  for (const label of labels) {
    const normalized = normalize(label);
    if (!normalized) continue;
    if (hasPhrase(query, normalized)) {
      const s = 20 + normalized.length;
      if (s > score) { score = s; matchedPhrase = normalized; }
    }
    let overlap = 0;
    for (const word of new Set(normalized.split(' ').map(stem))) if (word.length > 2 && !STOP.has(word) && words.has(word)) overlap += word.length;
    if (overlap > score) { score = overlap; matchedPhrase = ''; }
  }
  return { score, matchedPhrase };
}

function scoreText(query, labels) { return scoreDetail(query, labels).score; }

function editDistance(left, right) {
  const row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (left[i - 1] === right[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[right.length];
}

const CHART_WORDS = ['chart', 'graph', 'plot', 'panel', 'visual', 'figure', 'diagram', 'map', 'sunburst', 'pyramid', 'scatter', 'gauge', 'تشارت', 'شارت', 'الرسم', 'رسم بياني', 'البياني', 'جراف', 'خريطه', 'بانل'];
const GRID = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
const ORDINALS = {
  'top-left': ['first chart', 'chart 1', '1st chart', 'اول تشارت', 'التشارت الاول', 'الشارت الاول', 'اول شارت', 'الرسم الاول'],
  'top-right': ['second chart', 'chart 2', '2nd chart', 'تاني تشارت', 'التشارت التاني', 'الشارت التاني', 'التشارت الثاني', 'الرسم الثاني'],
  'bottom-left': ['third chart', 'chart 3', '3rd chart', 'تالت تشارت', 'التشارت التالت', 'الشارت التالت', 'التشارت الثالث', 'الرسم الثالث'],
  'bottom-right': ['fourth chart', 'chart 4', '4th chart', 'رابع تشارت', 'التشارت الرابع', 'الشارت الرابع', 'الرسم الرابع']
};
const SIDES = { top: ['top', 'upper', 'فوق'], bottom: ['bottom', 'lower', 'تحت'], left: ['left', 'شمال'], right: ['right', 'يمين'] };
const CHART_ALIASES = [
  [/where household money goes|money goes/, ['household spending chart', 'spending chart', 'money goes', 'الفلوس بتروح فين', 'توزيع الانفاق']],
  [/^breakdown$/, ['breakdown', 'breakdown chart', 'تفصيل', 'التقسيم']],
  [/beyond income/, ['beyond income', 'housing work schooling', 'housing work and schooling', 'ما بعد الدخل', 'السكن والعمل والتعليم']],
  [/rural.*urban/, ['rural urban', 'rural vs urban', 'rural versus urban', 'rural urban comparison', 'الريف والحضر', 'ريف وحضر']],
  [/governorate map/, ['map', 'egypt map', 'خريطه', 'خريطه المحافظات']],
  [/spread.*governorates/, ['spread', 'spread across governorates', 'governorate comparison', 'مقارنه المحافظات', 'انتشار']],
  [/where income comes from/, ['income sources', 'sources of income', 'income source', 'مصادر الدخل', 'الدخل جاي منين']],
  [/missing the basics/, ['missing basics', 'basics', 'الاساسيات', 'الخدمات الاساسيه']],
  [/household profile/, ['household profile', 'gauges', 'gauge', 'ملف الاسره']],
  [/water.*social protection/, ['sunburst', 'social protection', 'water and protection', 'الحمايه الاجتماعيه']],
  [/age structure/, ['age structure', 'age pyramid', 'population pyramid', 'الهرم السكاني', 'التركيب العمري']],
  [/income per capita by household head education/, ['income by education', 'education and income', 'الدخل حسب التعليم']],
  [/insurance and chronic/, ['insurance and chronic', 'chronic illness chart', 'التامين والامراض المزمنه']],
  [/gender profile/, ['gender profile', 'gender outcomes', 'gender chart', 'الفروق بين الجنسين']],
  [/income vs food/, ['income vs food', 'scatter', 'الدخل والاكل']]
];

const GREETING = /^(hi|hello|hey|thanks|thank you|thx|ok|okay|great|cool|nice|bye|good (morning|evening|night)|how are you|who are you|شكرا|متشكر|اهلا|مرحبا|سلام|السلام عليكم|ازيك|عامل ايه|تمام|حلو|جميل|صباح الخير|مساء الخير|انت مين)\b/;
const FOLLOW_FIRST = new Set(['and', 'also', 'then', 'وفي', 'وكمان', 'وايه', 'وماذا', 'وبالنسبه', 'بالنسبه', 'طب', 'طيب', 'كمان', 'برضه', 'نفس']);
const FOLLOW_PHRASES = ['what about', 'how about', 'same for', 'same thing', 'compared to', 'and in', 'and for', 'it', 'its', 'there', 'them', 'those', 'this one', 'that one', 'this chart', 'that chart', 'ده', 'دي', 'دول', 'هناك', 'نفسه', 'نفس الحاجه'];
const DATA_TERMS = /\b(rate|percentage|percent|share|average|how many|number of|proportion|statistic|figure|data|dashboard|survey|indicator|metric|level|households?|population|poverty|poor|age|median|divorce)\b|نسبه|متوسط|كام|عدد|احصا|معدل|بيانات|داتا|مؤشر|موشر|الاسر|الفقر|السكان|الطلاق|طلاق/;
const UNSUPPORTED_DIVORCE_RATE = /\b(divorce rate|divorce incidence|rate of divorce|divorces)\b|معدل الطلاق|نسبه الطلاق|حالات الطلاق|نسبه طلاق|معدل طلاق/;
const HEAD_MARITAL_CUE = /\b(household head|heads of household|marital status)\b|رب الاسره|ارباب الاسر|الحاله الاجتماعيه|الحاله الزواجيه/;
const VIEW_CUE = ['current view', 'this view', 'the view', 'this dashboard', 'the dashboard', 'this page', 'this tab', 'what am i looking at', 'الصفحه دي', 'الداشبورد', 'اللي قدامي', 'الشاشه', 'التاب ده'];
const OVERVIEW_CUE = ['overview', 'summary', 'summarize', 'profile', 'tell me about', 'situation', 'ملخص', 'لخص', 'نبذه', 'احكيلي عن', 'الوضع', 'وضع'];
const NATIONAL_CUE = ['nationally', 'national level', 'all governorates', 'whole country', 'all of egypt', 'nationwide', 'كل المحافظات', 'مستوي الجمهوريه', 'مصر كلها'];
const RURAL = ['rural', 'countryside', 'village', 'villages', 'ريف', 'ريفي', 'ارياف', 'قري'];
const URBAN = ['urban', 'cities', 'حضر', 'حضري', 'مدن'];
const FEMALE = ['female', 'females', 'women', 'woman', 'girl', 'girls', 'اناث', 'نساء', 'ستات', 'بنات', 'سيدات', 'المراه', 'امراه'];
const MALE = ['male', 'males', 'men', 'man', 'boy', 'boys', 'ذكور', 'رجال', 'رجاله', 'ولاد'];
const RANKING = ['highest', 'lowest', 'top', 'bottom', 'best', 'worst', 'rank', 'ranking', 'most', 'least', 'اعلي', 'اقل', 'اكتر', 'اكثر', 'ترتيب', 'افضل', 'اسوا', 'اغني', 'افقر'];
const CATALOG = /\b(what data|which data|what can you|what metrics|which metrics|what indicators|which indicators|available (data|metrics|indicators)|data available)\b|البيانات المتاحه|ايه الداتا|بتتكلم عن ايه|تقدر تقولي ايه|المؤشرات المتاحه/;

function extractJson(source, name, nextName) {
  const prefix = `const ${name}=`;
  const start = source.indexOf(prefix);
  if (start < 0) throw new Error(`Dashboard dataset ${name} was not found.`);
  const valueStart = start + prefix.length;
  const markers = [`;\nconst ${nextName}=`, `;\r\nconst ${nextName}=`];
  const ends = markers.map(marker => source.indexOf(marker, valueStart)).filter(index => index >= 0);
  const end = ends.length ? Math.min(...ends) : -1;
  if (end < 0) throw new Error(`Dashboard dataset ${name} has no closing marker.`);
  return JSON.parse(source.slice(valueStart, end));
}

function clip(value, max) { return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max); }

class ThothDataEngine {
  constructor(htmlPath) {
    const started = Date.now();
    const source = fs.readFileSync(htmlPath, 'utf8');
    this.data = extractJson(source, 'D', 'V');
    this.breakdowns = extractJson(source, 'XB', 'HK');
    this.hKeys = this.data.HK;
    this.iKeys = this.data.IK;
    this.governorates = this.data.R;
    this.govAliases = this.governorates.map(name => [name, ...(ARABIC_GOVERNORATES[name] || [])].map(normalize));
    this.cache = new Map();
    this.loadedInMs = Date.now() - started;
  }

  aggregateHouseholds(governorate = -1, area = -1) {
    const out = Object.fromEntries(this.hKeys.map(key => [key, 0]));
    for (const row of this.data.H) {
      if ((governorate < 0 || row[0] === governorate) && (area < 0 || row[1] === area)) {
        this.hKeys.forEach((key, index) => { out[key] += row[index]; });
      }
    }
    return out;
  }

  aggregatePeople(governorate = -1, area = -1, gender = -1) {
    const out = Object.fromEntries(this.iKeys.map(key => [key, 0]));
    for (const row of this.data.I) {
      if ((governorate < 0 || row[0] === governorate) && (area < 0 || row[1] === area) && (gender < 0 || row[2] === gender)) {
        this.iKeys.forEach((key, index) => { out[key] += row[index]; });
      }
    }
    return out;
  }

  // Governorates mentioned in q, ordered by first appearance.
  detectGovernorates(q) {
    const found = [];
    this.govAliases.forEach((aliases, index) => {
      let pos = -1;
      for (const alias of aliases) {
        const match = phraseRegex(alias).exec(q);
        if (match && (pos < 0 || match.index < pos)) pos = match.index;
      }
      if (pos >= 0) found.push([pos, index]);
    });
    return found.sort((a, b) => a[0] - b[0]).map(item => item[1]);
  }

  scoreMetrics(q) {
    const scored = METRICS.map(metric => ({ metric, ...scoreDetail(q, [metric.name, metric.id.replace(/_/g, ' '), ...metric.aliases]) }))
      .filter(item => item.score > 0).sort((a, b) => b.score - a.score);
    const threshold = scored[0] && scored[0].score >= 20 ? 10 : 4;
    const kept = [];
    for (const item of scored) {
      if (item.score < threshold) continue;
      // Drop a secondary metric whose matched phrase is already subsumed by a more specific higher-scoring phrase (e.g. "income" inside "income per capita", "spending" inside "health spending").
      if (item.matchedPhrase && kept.some(hi => hi.matchedPhrase && hi.matchedPhrase.length > item.matchedPhrase.length && hasPhrase(hi.matchedPhrase, item.matchedPhrase))) continue;
      if (!item.matchedPhrase && kept.some(hi => hi.score >= 25)) continue;
      kept.push(item);
      if (kept.length >= 6) break;
    }
    const SPENDING_SHARES = new Set(['food', 'housing', 'health_spending', 'education_spending', 'transport', 'clothing_spending', 'communication_spending', 'recreation_spending', 'restaurants_spending']);
    if (kept.some(x => SPENDING_SHARES.has(x.metric.id) && x.score >= 20) && !/\b(and|vs|versus|compare|total spending|annual spending|household spending)\b|متوسط الانفاق|اجمالي الانفاق|والانفاق/.test(q)) {
      return kept.filter(x => x.metric.id !== 'spending');
    }
    return kept;
  }

  scoreBreakdowns(q) {
    return this.breakdowns.map(item => ({ item, score: scoreText(q, [item.n, ...(BREAKDOWN_ALIASES[item.n] || []), ...item.c.filter(name => !/^others?$/i.test(name))]) }))
      .filter(entry => entry.score >= 10).sort((a, b) => b.score - a.score).slice(0, 2);
  }

  chartAliases(title) {
    const t = normalize(title);
    const out = [];
    for (const [rx, aliases] of CHART_ALIASES) if (rx.test(t)) out.push(...aliases);
    return out;
  }

  // Returns { chart, candidates, ref, generic } for the visible charts.
  matchVisibleChart(q, clientContext = {}) {
    const charts = Array.isArray(clientContext.visibleCharts) ? clientContext.visibleCharts : [];
    const ref = hasAny(q, CHART_WORDS);
    if (!charts.length) return { chart: null, candidates: null, ref, generic: ref };
    const positionOf = (chart, index) => chart.position || GRID[index] || 'side-panel';

    // 1) Explicit positions (ordinals or top/bottom/left/right words) – only when the user refers to a chart.
    let positional = null;
    if (ref) {
      for (const [pos, phrases] of Object.entries(ORDINALS)) if (hasAny(q, phrases)) positional = [pos];
      if (!positional) {
        let allowed = null;
        const restrict = list => { allowed = allowed ? allowed.filter(p => list.includes(p)) : list; };
        if (hasAny(q, SIDES.top) && !/\btop (\d|five|ten|governorate)/.test(q)) restrict(['top-left', 'top-right']);
        if (hasAny(q, SIDES.bottom)) restrict(['bottom-left', 'bottom-right']);
        if (hasAny(q, SIDES.left)) restrict(['top-left', 'bottom-left']);
        if (hasAny(q, SIDES.right)) restrict(['top-right', 'bottom-right']);
        if (hasAny(q, ['side panel', 'sidebar', 'on the side', 'الجنب', 'الجانب'])) allowed = ['side-panel'];
        positional = allowed;
      }
    }
    const pool = charts.map((chart, index) => ({ chart, index, position: positionOf(chart, index) }));
    let candidates = positional ? pool.filter(item => positional.includes(item.position)) : pool;
    if (positional && candidates.length === 1) return { chart: candidates[0], candidates: null, ref, generic: false };

    // 2) Title / alias / distinctive title words.
    const qWords = q.split(' ').map(stem).filter(word => word.length > 3 && !STOP.has(word));
    const ranked = candidates.map(item => {
      const title = normalize(item.chart.title);
      let score = 0;
      if (title && hasPhrase(q, title)) score = 100;
      for (const alias of this.chartAliases(item.chart.title)) if (hasPhrase(q, normalize(alias))) score = Math.max(score, 60 + alias.length);
      if (score < 60) {
        for (const word of new Set(title.split(' ').map(stem))) {
          if (word.length <= 3 || STOP.has(word)) continue;
          if (qWords.includes(word)) score += 10;
          else if (word.length >= 5 && qWords.some(actual => actual.length >= 5 && 1 - editDistance(word, actual) / Math.max(word.length, actual.length) >= 0.8)) score += 6;
        }
      }
      if (score > 0 && (item.chart.selections || []).some(sel => hasPhrase(q, normalize(sel)))) score += 3;
      return { ...item, score };
    }).sort((a, b) => b.score - a.score);
    const best = ranked[0], second = ranked[1];
    if (!best) return { chart: null, candidates: null, ref, generic: ref };
    // Without an explicit chart reference, only an exact chart title counts.
    if (!ref && best.score < 100) return { chart: null, candidates: null, ref, generic: false };
    if (best.score >= 60) {
      if (second && second.score >= 60 && best.score - second.score < 15) return { chart: null, candidates: ranked.filter(item => item.score >= 60).slice(0, 4), ref, generic: false };
      return { chart: best, candidates: null, ref, generic: false };
    }
    if (best.score >= 8) {
      if (!second || second.score <= best.score - 8) return { chart: best, candidates: null, ref, generic: false };
      return { chart: null, candidates: ranked.filter(item => item.score >= best.score - 8).slice(0, 4), ref, generic: false };
    }
    if (positional) return { chart: null, candidates: candidates.slice(0, 4), ref, generic: false };
    if (charts.length === 1) return { chart: pool[0], candidates: null, ref, generic: true };
    return { chart: null, candidates: pool.slice(0, 6), ref, generic: true };
  }

  analyzeTurn(text, clientContext) {
    const q = normalize(text);
    const words = q ? q.split(' ') : [];
    const rural = hasAny(q, RURAL), urban = hasAny(q, URBAN);
    const female = hasAny(q, FEMALE), male = hasAny(q, MALE);
    let metrics = this.scoreMetrics(q), breakdowns = this.scoreBreakdowns(q);
    const unsupportedDivorceRate = UNSUPPORTED_DIVORCE_RATE.test(q) && !HEAD_MARITAL_CUE.test(q);
    if (unsupportedDivorceRate) { metrics = []; breakdowns = []; }
    const bestM = metrics[0] ? metrics[0].score : 0, bestB = breakdowns[0] ? breakdowns[0].score : 0;
    if (bestB && bestB >= bestM + 3) metrics = [];
    else if (bestM >= 20) breakdowns = breakdowns.filter(entry => entry.score >= 20);
    const chartInfo = this.matchVisibleChart(q, clientContext);
    const turn = {
      text: String(text || '').trim(), q,
      governorates: this.detectGovernorates(q),
      national: hasAny(q, NATIONAL_CUE),
      area: rural && urban ? 'both' : rural ? 1 : urban ? 0 : -1,
      gender: female && male ? -1 : female ? 1 : male ? 0 : -1,
      metrics: metrics.map(item => item.metric),
      breakdowns: breakdowns.map(entry => entry.item),
      chart: chartInfo.chart, chartCandidates: chartInfo.candidates, chartRef: chartInfo.ref, chartGeneric: chartInfo.generic,
      ranking: hasAny(q, RANKING) && !/\b(top|bottom) (left|right)\b|(فوق|تحت) (علي )?(ال)?(يمين|شمال)/.test(q),
      ruralUrban: (rural && urban) || (/\b(compare|comparison|gap|versus|vs)\b|مقارنه|قارن|الفرق/.test(q) && (rural || urban)),
      catalog: CATALOG.test(q),
      view: !unsupportedDivorceRate && hasAny(q, VIEW_CUE) && !/\baccording to the dashboard\b/.test(q),
      overview: hasAny(q, OVERVIEW_CUE),
      dataTerms: DATA_TERMS.test(q),
      unsupportedReason: unsupportedDivorceRate ? 'The dataset does not contain a divorce rate or divorce incidence measure. It only contains the marital-status distribution of household heads, which is NOT a divorce rate. Explicitly state that the divorce rate is unavailable, and do NOT report or relabel the share of divorced/separated household heads as a divorce rate.' : undefined,
      wordCount: words.length
    };
    turn.greeting = GREETING.test(q) && !turn.metrics.length && !turn.breakdowns.length && !turn.governorates.length && !turn.chartRef;
    turn.hasTopic = Boolean(turn.metrics.length || turn.breakdowns.length || turn.chart || turn.chartCandidates || turn.catalog || turn.view);
    turn.followCue = FOLLOW_FIRST.has(words[0]) || /^و(ال|لل|ب)/.test(words[0] || '') || hasAny(q, FOLLOW_PHRASES);
    return turn;
  }

  isFollowUp(turn) {
    if (turn.greeting) return false;
    if (turn.followCue) return true;
    const slotOnly = turn.governorates.length || turn.area !== -1 || turn.gender !== -1 || turn.ranking || turn.ruralUrban || turn.national;
    return turn.wordCount <= 5 && !turn.hasTopic && Boolean(slotOnly || turn.chartGeneric);
  }

  // Current entities always win; only missing slots are inherited from the previous (resolved) turn.
  resolve(turn, prev) {
    if (!prev || !this.isFollowUp(turn)) return turn;
    const ownTopic = turn.metrics.length || turn.breakdowns.length || turn.chart || (turn.chartCandidates && !turn.chartGeneric) || turn.catalog || turn.view;
    const out = { ...turn, followUpFrom: prev.text };
    if (!turn.governorates.length && !turn.national) { out.governorates = prev.governorates; out.national = prev.national; }
    if (turn.area === -1) out.area = prev.area;
    if (turn.gender === -1) out.gender = prev.gender;
    if (!ownTopic) {
      out.metrics = prev.metrics; out.breakdowns = prev.breakdowns;
      out.overview = turn.overview || prev.overview;
      if (prev.chart) { out.chart = prev.chart; out.chartCandidates = null; }
    }
    if (turn.chartGeneric && prev.chart) { out.chart = prev.chart; out.chartCandidates = null; }
    if (!turn.governorates.length && !turn.ranking && prev.ranking && !turn.governorates.length) out.ranking = true;
    if (turn.area === -1 && prev.ruralUrban) out.ruralUrban = true;
    out.hasTopic = Boolean(out.metrics.length || out.breakdowns.length || out.chart || out.chartCandidates || out.catalog || out.view);
    return out;
  }

  metricValue(metric, governorate, area, gender) {
    const aggregate = metric.kind === 'h' ? this.aggregateHouseholds(governorate, area) : this.aggregatePeople(governorate, area, gender);
    const digits = typeof metric.digits === 'number' ? metric.digits : (metric.unit.startsWith('EGP') ? 0 : 1);
    return round(metric.calc(aggregate), digits);
  }

  breakdownValue(item, scope) {
    const sums = item.c.map(() => 0);
    for (const row of item.r) {
      if ((scope.governorate < 0 || row[0] === scope.governorate) && (scope.area < 0 || row[1] === scope.area) && (!item.i || scope.gender < 0 || row[2] === scope.gender)) {
        item.c.forEach((_, index) => { sums[index] += row[3 + index] || 0; });
      }
    }
    const total = sums.reduce((sum, value) => sum + value, 0);
    return {
      dimension: item.n,
      population: item.b,
      categories: item.c.map((name, index) => ({ name, share: total ? round(100 * sums[index] / total, 1) : null })).filter(row => row.share !== null)
    };
  }

  chartPayload(entry, clientContext) {
    const chart = entry.chart;
    const insight = chart.insight && typeof chart.insight === 'object'
      ? Object.fromEntries(['label', 'title', 'value', 'meta', 'analysis'].map(key => [key, clip(chart.insight[key], key === 'analysis' ? 500 : 160)]).filter(pair => pair[1]))
      : undefined;
    return {
      id: chart.id,
      dashboard: clientContext.activeDashboard || 'Overview',
      title: chart.title,
      position: entry.position,
      selections: chart.selections || [],
      subtitle: chart.subtitle || '',
      insight: insight && Object.keys(insight).length ? insight : undefined
    };
  }

  chartDerivedTopic(chartEntry) {
    const chart = chartEntry.chart;
    const chartText = normalize([chart.title, ...(chart.selections || [])].join(' '));
    const selectedBreakdown = this.breakdowns.map(item => ({ item, score: scoreText(chartText, [item.n]) })).sort((a, b) => b.score - a.score)[0];
    if (selectedBreakdown && selectedBreakdown.score >= 20) return { metrics: [], breakdowns: [selectedBreakdown.item] };
    const pick = ids => METRICS.filter(metric => ids.includes(metric.id));
    if (/assets owned|asset|اصول|ممتلكات/.test(chartText)) return { metrics: METRICS.filter(metric => metric.id.startsWith('asset_')), breakdowns: [] };
    if (/spending categor|where household money goes|spending|انفاق|مصروف/.test(chartText)) return { metrics: pick(['food', 'housing', 'health_spending', 'education_spending', 'transport']), breakdowns: [] };
    if (/income source|where income|main source|مصدر الدخل/.test(chartText)) return { metrics: pick(['wages', 'business', 'remittances']), breakdowns: [] };
    if (/insurance.*chronic|chronic.*insurance/.test(chartText)) return { metrics: pick(['insurance', 'chronic']), breakdowns: [] };
    if (/gender profile|gender outcome/.test(chartText)) return { metrics: pick(['labour', 'unemployment', 'literacy', 'insurance']), breakdowns: [] };
    if (/education|تعليم/.test(chartText)) return { metrics: pick(['literacy', 'enrolment', 'secondary_education', 'university']), breakdowns: [] };
    const scored = this.scoreMetrics(chartText).filter(item => item.score >= 20);
    return { metrics: scored.map(item => item.metric), breakdowns: [] };
  }

  query(message, clientContext = {}, history = []) {
    const started = Date.now();
    clientContext = clientContext || {};
    const question = String(message || '').trim();
    const userTurns = (Array.isArray(history) ? history : []).filter(turn => turn && turn.role !== 'model' && turn.text).map(turn => String(turn.text).trim());
    if (userTurns.length && userTurns[userTurns.length - 1] === question) userTurns.pop();
    let prev = null;
    for (const text of userTurns.slice(-3)) prev = this.resolve(this.analyzeTurn(text, clientContext), prev);
    const turn = this.resolve(this.analyzeTurn(question, clientContext), prev);

    // Scope: explicit (or inherited) entities override dashboard filters.
    const selection = clientContext.selection || {};
    let governorate = this.governorates.findIndex(name => normalize(name) === normalize(selection.governorate));
    if (turn.governorates.length) governorate = turn.governorates[0];
    else if (turn.national) governorate = -1;
    let area = turn.area === 'both' ? -1 : turn.area;
    if (turn.area === -1) area = /rural|ريف/i.test(selection.area || '') ? 1 : /urban|حضر/i.test(selection.area || '') ? 0 : -1;
    let gender = turn.gender;
    if (gender === -1) gender = /female|نساء|اناث/i.test(selection.gender || '') ? 1 : /\bmale\b|رجال|ذكور/i.test(selection.gender || '') ? 0 : -1;
    const ruralUrban = Boolean(turn.ruralUrban || turn.area === 'both');
    if (ruralUrban) area = -1;
    const scope = { governorate, area, gender };

    let metrics = turn.metrics, breakdowns = turn.breakdowns, broadRequest = false;
    if (turn.chart && !metrics.length && !breakdowns.length) ({ metrics, breakdowns } = this.chartDerivedTopic(turn.chart));
    const clarify = !turn.chart && turn.chartCandidates && turn.chartCandidates.length ? turn.chartCandidates : null;
    // Broad, explicitly requested overviews (e.g. "compare rural and urban", "summary of Cairo") get a labelled core set.
    if (!metrics.length && !breakdowns.length && !turn.chart && !clarify && !turn.view && !turn.catalog && (ruralUrban || (turn.overview && (turn.governorates.length || turn.national || turn.area !== -1)))) {
      metrics = METRICS.filter(metric => CORE_METRICS.includes(metric.id));
      broadRequest = true;
    }

    const explicitScope = turn.governorates.length > 0 || turn.area !== -1 || turn.gender !== -1 || turn.national;
    const unmatched = !metrics.length && !breakdowns.length && !turn.chart && !clarify && !turn.view && !turn.catalog && !turn.greeting && (turn.dataTerms || explicitScope || turn.ranking);
    const used = metrics.length > 0 || breakdowns.length > 0 || Boolean(turn.chart) || Boolean(clarify) || turn.catalog || turn.view || unmatched;
    if (!used) return { dataUsed: false, retrievalMs: Date.now() - started, cacheHit: false };

    const ctxSignature = JSON.stringify([clientContext.activeDashboard, clientContext.visibleCharts || [], clientContext.kpis || []]);
    const cacheKey = JSON.stringify([metrics.map(m => m.id), breakdowns.map(b => b.n), scope, ruralUrban, turn.ranking, turn.governorates, turn.chart && turn.chart.chart.id, clarify && clarify.map(c => c.chart.title), turn.catalog, turn.view, unmatched && turn.q, broadRequest, turn.followUpFrom || '', ctxSignature]);
    if (this.cache.has(cacheKey)) return { ...this.cache.get(cacheKey), cacheHit: true, retrievalMs: Date.now() - started };

    const location = scope.governorate >= 0 ? this.governorates[scope.governorate] : 'Egypt';
    const areaName = scope.area === 1 ? 'Rural' : scope.area === 0 ? 'Urban' : 'All areas';
    const genderName = scope.gender === 1 ? 'Female' : scope.gender === 0 ? 'Male' : 'All genders';
    const facts = metrics.map(metric => ({ metric: metric.name, value: this.metricValue(metric, scope.governorate, scope.area, scope.gender), unit: metric.unit, level: metric.kind === 'h' ? 'household' : 'person' }));
    const comparisons = ruralUrban ? metrics.map(metric => ({
      metric: metric.name,
      urban: this.metricValue(metric, scope.governorate, 0, scope.gender),
      rural: this.metricValue(metric, scope.governorate, 1, scope.gender),
      unit: metric.unit
    })) : [];
    const governorateComparisons = turn.governorates.length > 1 ? metrics.slice(0, 4).map(metric => ({
      metric: metric.name, unit: metric.unit,
      values: turn.governorates.slice(0, 6).map(index => ({ governorate: this.governorates[index], value: this.metricValue(metric, index, scope.area, scope.gender) }))
    })) : [];
    const rankings = turn.ranking ? metrics.slice(0, 3).map(metric => {
      const rows = this.governorates.map((name, index) => ({ name, value: this.metricValue(metric, index, scope.area, scope.gender) })).filter(row => row.value !== null).sort((a, b) => b.value - a.value);
      return { metric: metric.name, unit: metric.unit, highest: rows.slice(0, 5), lowest: rows.slice(-5).reverse() };
    }) : [];
    const kpis = (Array.isArray(clientContext.kpis) ? clientContext.kpis : []).slice(0, 8).map(item => clip(item, 160)).filter(Boolean);
    const charts = Array.isArray(clientContext.visibleCharts) ? clientContext.visibleCharts : [];

    const result = {
      dataUsed: true,
      source: 'Egypt Household Survey 2021; survey-weighted estimates',
      activeDashboard: clientContext.activeDashboard || 'Overview',
      followUpFrom: turn.followUpFrom || undefined,
      chartMatch: turn.chart ? this.chartPayload(turn.chart, clientContext) : undefined,
      chartClarification: clarify ? clarify.map(item => `${item.chart.title} (${item.position})`) : undefined,
      scope: { location, area: areaName, gender: genderName },
      genderNote: scope.gender >= 0 && metrics.some(metric => metric.kind === 'h') ? 'Household-level metrics have no gender split; the gender filter applies only to person-level metrics.' : undefined,
      broadRequest: broadRequest || undefined,
      facts,
      ruralUrbanComparisons: comparisons.length ? comparisons : undefined,
      governorateComparisons: governorateComparisons.length ? governorateComparisons : undefined,
      governorateRankings: rankings.length ? rankings : undefined,
      breakdowns: breakdowns.map(item => this.breakdownValue(item, scope)),
      unmatched: unmatched ? {
        request: clip(question, 200),
        note: turn.unsupportedReason || 'No dashboard metric, breakdown or chart matches this request. Do not provide any figure for it.',
        availableMetrics: METRICS.filter(metric => !metric.id.startsWith('asset_')).map(metric => metric.name),
        availableBreakdowns: this.breakdowns.map(item => item.n)
      } : undefined,
      dashboardKpis: kpis.length && (turn.view || turn.chart || broadRequest || unmatched) ? kpis : undefined,
      currentView: turn.view ? charts.map((chart, index) => this.chartPayload({ chart, position: chart.position || GRID[index] || 'side-panel' }, clientContext)) : undefined,
      catalog: turn.catalog ? { metrics: METRICS.map(metric => metric.name), breakdowns: this.breakdowns.map(item => item.n), governorates: this.governorates } : undefined,
      note: 'Values are computed locally from the complete embedded dashboard dataset (dashboardKpis and chart insight text come from the live dashboard view). Percentages are percentage points unless stated otherwise.',
      cacheHit: false,
      retrievalMs: Date.now() - started
    };
    if (this.cache.size > 300) this.cache.delete(this.cache.keys().next().value);
    this.cache.set(cacheKey, result);
    return result;
  }

  stats() {
    return { governorates: this.governorates.length, householdRows: this.data.H.length, peopleRows: this.data.I.length, breakdowns: this.breakdowns.length, metrics: METRICS.length, loadedInMs: this.loadedInMs, cacheEntries: this.cache.size };
  }
}

module.exports = { ThothDataEngine, METRICS, normalize };
