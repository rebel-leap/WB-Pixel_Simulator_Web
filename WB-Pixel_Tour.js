/*
  Copyright (c) 2026 Mohammed Haider Abduljabbar
  Licensed under the MIT License. See CODE-LICENSE.txt for details.
*/

import { sToRgb255, rgbToS, GRID_STEPS } from './WB-Pixel_Converter.js';
import { deltaE2000, NO_ABSORPTION, FULL_ABSORPTION, spdFromWhiteBase, DEFAULT_EMITTER } from './WB-Pixel_Metrology.js';

function escHtml(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const LEGACY_LOGO_KEY = 'wbp-logo-path';
const SEEN_KEY = 'wbp-tour-seen';

const STYLE = [
  '#wbt-help{position:fixed;bottom:18px;inset-inline-start:18px;z-index:96;display:inline-flex;align-items:center;gap:8px;padding:11px 18px;border-radius:99px;background:#0D1526;color:#fff;border:1px solid rgba(255,255,255,.2);box-shadow:0 16px 36px -16px rgba(13,21,38,.75);font:600 12.5px/1 inherit;cursor:pointer}',
  '#wbt-help i{width:7px;height:7px;border-radius:99px;background:#2FD98A;animation:wbtPulse 2.4s infinite}',
  '#wbt-help.seen i{display:none}',
  '.wbt-catch{position:fixed;inset:0;z-index:97;background:transparent}',
  '.wbt-spot{position:fixed;z-index:98;border-radius:14px;pointer-events:none;box-shadow:0 0 0 9999px rgba(13,21,38,.58),0 0 0 2px #1B5CFF inset;transition:top .35s cubic-bezier(.2,.8,.2,1),left .35s cubic-bezier(.2,.8,.2,1),width .35s cubic-bezier(.2,.8,.2,1),height .35s cubic-bezier(.2,.8,.2,1)}',
  '.wbt-card{position:fixed;z-index:99;width:min(374px,calc(100vw - 28px));background:#fff;border:1px solid #C9D3E4;border-radius:14px;box-shadow:0 26px 64px -26px rgba(13,21,38,.55);padding:16px;font:400 13px/1.75 inherit;color:#0D1526}',
  '.wbt-card h4{font-size:14.5px;font-weight:700;margin:0 0 6px}',
  '.wbt-card p{margin:0 0 12px;color:#48566F;font-size:12.5px;line-height:1.85}',
  '.wbt-eq{font:600 12px monospace;background:#EEF2F8;border:1px solid #E1E7F1;border-radius:8px;padding:7px 9px;margin:0 0 12px;direction:ltr;text-align:center;color:#1B5CFF}',
  '.wbt-bar{display:flex;align-items:center;gap:7px;flex-wrap:wrap}',
  '.wbt-bar span{font:500 10.5px monospace;color:#7C8AA3}',
  '.wbt-next{margin-inline-start:auto;background:#1B5CFF;color:#fff;border:none;border-radius:9px;padding:8px 15px;font:600 12px inherit;cursor:pointer}',
  '.wbt-prev{background:#EEF2F8;border:1px solid #C9D3E4;border-radius:9px;padding:8px 12px;font:600 12px inherit;cursor:pointer;color:#0D1526}',
  '.wbt-try{background:#fff;border:1px solid #1B5CFF;color:#1B5CFF;border-radius:9px;padding:8px 12px;font:600 12px inherit;cursor:pointer}',
  '.wbt-skip{background:none;border:none;color:#7C8AA3;cursor:pointer;font:400 11px inherit}',
  '.wbt-center{position:fixed;inset:0;z-index:99;background:rgba(13,21,38,.45);display:flex;align-items:center;justify-content:center;padding:18px}',
  '.wbt-panel{width:min(760px,100%);max-height:88dvh;background:#fff;border-radius:16px;box-shadow:0 30px 80px -30px rgba(13,21,38,.7);display:flex;flex-direction:column;overflow:hidden}',
  '.wbt-head{display:flex;gap:10px;align-items:center;padding:14px 16px;border-bottom:1px solid #E1E7F1}',
  '.wbt-head b{font:700 15px inherit}',
  '.wbt-head small{font:400 11px inherit;color:#7C8AA3}',
  '.wbt-x{margin-inline-start:auto;background:#EEF2F8;border:1px solid #C9D3E4;border-radius:8px;width:30px;height:30px;cursor:pointer;font-size:13px;color:#48566F}',
  '.wbt-tabs{display:flex;gap:4px;padding:10px 12px 0;background:#F4F6FA;border-bottom:1px solid #E1E7F1;flex-wrap:wrap}',
  '.wbt-tabs button{padding:9px 15px;border:1px solid transparent;border-bottom:none;background:none;border-radius:10px 10px 0 0;font:600 12px inherit;color:#7C8AA3;cursor:pointer}',
  '.wbt-tabs button.on{background:#fff;color:#1B5CFF;border-color:#E1E7F1}',
  '.wbt-body{overflow:auto;padding:16px;display:flex;flex-direction:column;gap:10px}',
  '.wbt-body::-webkit-scrollbar{width:10px}',
  '.wbt-body::-webkit-scrollbar-track{background:#EEF2F8}',
  '.wbt-body::-webkit-scrollbar-thumb{background:#BCC8DC;border-radius:99px;border:3px solid #EEF2F8}',
  '.wbt-body::-webkit-scrollbar-thumb:hover{background:#1B5CFF}',
  '.wbt-g{display:grid;grid-template-columns:180px 1fr;gap:2px 14px;padding:10px 12px;border:1px solid #E1E7F1;border-radius:10px;background:#FCFDFE}',
  '.wbt-g b{font:600 12.5px inherit}',
  '.wbt-g span{font:400 12px/1.75 inherit;color:#48566F}',
  '.wbt-chk{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid #E1E7F1;border-radius:10px;background:#FCFDFE}',
  '.wbt-chk i{flex:none;width:20px;height:20px;border-radius:99px;display:grid;place-items:center;font:700 11px monospace;color:#fff;margin-top:2px}',
  '.wbt-chk.ok i{background:#0E9F6E}',
  '.wbt-chk.warn i{background:#C77700}',
  '.wbt-chk.bad i{background:#D92D20}',
  '.wbt-chk b{display:block;font:600 12.5px inherit}',
  '.wbt-chk small{display:block;font:400 11.5px/1.75 inherit;color:#48566F}',
  '.wbt-chk code{display:block;font:11px monospace;background:#EEF2F8;padding:5px 9px;border-radius:6px;margin-top:5px;direction:ltr;text-align:left;white-space:pre-wrap}',
  '.wbt-ol{margin:0;padding-inline-start:22px;display:flex;flex-direction:column;gap:9px;font:400 12.5px/1.85 inherit;color:#48566F}',
  '.wbt-ol b{color:#0D1526}',
  '.wbt-verdict{padding:12px 14px;border-radius:12px;font:700 13px inherit}',
  '.wbt-verdict.ok{background:rgba(14,159,110,.1);color:#0E9F6E;border:1px solid rgba(14,159,110,.35)}',
  '.wbt-verdict.warn{background:rgba(199,119,0,.1);color:#C77700;border:1px solid rgba(199,119,0,.35)}',
  '.wbt-verdict.bad{background:rgba(217,45,32,.1);color:#D92D20;border:1px solid rgba(217,45,32,.35)}',
  '.wbt-run{align-self:flex-start;background:#1B5CFF;color:#fff;border:none;border-radius:9px;padding:9px 18px;font:600 12.5px inherit;cursor:pointer}',
  '.wbt-ghost{align-self:flex-start;background:#fff;color:#0D1526;border:1px solid #C9D3E4;border-radius:9px;padding:9px 18px;font:600 12.5px inherit;cursor:pointer}',
  '.wbt-step{display:flex;gap:9px;align-items:center;padding:8px 11px;border:1px solid #E1E7F1;border-radius:9px;background:#FCFDFE;cursor:pointer;font:500 12px inherit;color:#48566F}',
  '.wbt-step:hover{border-color:#1B5CFF;color:#1B5CFF}',
  '.wbt-step em{font:600 10px monospace;font-style:normal;color:#7C8AA3}',
  '.wbt-note{margin:0;font-size:12.5px;color:#48566F;line-height:1.85}',
  '@keyframes wbtPulse{0%,100%{box-shadow:0 0 0 0 rgba(47,217,138,.45)}50%{box-shadow:0 0 0 6px rgba(47,217,138,0)}}',
  '@media (max-width:640px){.wbt-g{grid-template-columns:1fr}}',
  '@media print{#wbt-help,.wbt-catch,.wbt-spot,.wbt-card,.wbt-center{display:none!important}}'
].join('');

const GLOSSARY = [
  ['S — شدّة الأسود', 'الرقم المركزي: 0 أبيض نقي و1 أسود نقي. كل شيء في المنصة يتبع هذا الرقم فوراً.'],
  ['I_in(λ)', 'طيف الأساس الأبيض الداخل على طبقة الطرح — مصدر الضوء الكامل الطيف، مُعايَر لونياً على D65.'],
  ['A(λ,S)', 'الامتصاصية: كم من الضوء تمتصه الطبقة عند كل طول موجي (من 0 إلى 1)، ويتغيّر شكل منحناها مع S.'],
  ['I_out(λ)', 'الناتج = I_in × (1 − A). هذه معادلة WB-Pixel كما وردت في ورقتها البيضاء.'],
  ['ما تمتصه الطبقة السوداء', 'أربعة أرقام بين 0 و1: كم تمتص الطبقة من نطاق الأحمر، ومن الأخضر، ومن الأزرق، وكم تعتّم كل الألوان بالتساوي. هي طبقة واحدة، والأرقام تصف شكل منحنى امتصاصها عند قيمة S الحالية.'],
  ['هدف الورقة والناتج الفيزيائي', 'الهدف هو لون جدول الورقة البيضاء. الناتج هو اللون الذي يخرج فعلاً بعد حساب الطيف I_out. المربع الصغير بجانب العيّنة هو الهدف.'],
  ['القيمة الخام', 'نفس S مضروبة في مليون لكتابة كسور دقيقة. 420000 تساوي S = 0.42.'],
  ['801 مستوى', 'عدد قيم S المسموحة (خطوة 1/800) — نمذجة لدقّة الـ DAC الكهربائي.'],
  ['RGB و HEX', 'لون الناتج مكتوباً بثلاث قنوات 0-255 أو برمز سداسي مثل #7600DC.'],
  ['L*a*b*', 'إحداثيات اللون في فضاء قريب من عين الإنسان: L الإضاءة، a أخضر-أحمر، b أزرق-أصفر.'],
  ['ΔE₀₀ — دلتا إي', 'المسافة بين لونين. أقل من 1 لا تُرى، من 1 إلى 2 مقبول مهنياً، فوق 3 فرق واضح.'],
  ['حدّ القبول', 'عتبة ΔE التي تختارها بنفسك؛ ما فوقها يُوسم «مرفوض» في البطاقات والجداول.'],
  ['cd/m² — نيتس', 'شدة الضوء الخارجة من البكسل بعد مستوى الأسود والوهج المحيط.'],
  ['Y — الإضاءة النسبية', 'نفس الشدة معيارية بين 0 و1 قبل تطبيق إعدادات الشاشة.'],
  ['التباين', 'نسبة WCAG 2.x بين هذا اللون وأسود الجهاز. بلا فقد يكون الأسود صفراً فتصير (Y + 0.05) / 0.05 وحدّها 21:1. التباين الفيزيائي الحقيقي في بطاقة «ميزانية الضوء بعد الفقد» في قسم التحليل.'],
  ['الفقد البصري', 'كل نتائج الموقع الافتراضية لجهاز مثالي. تفعيل هذا الخيار يحسب ما يضيع في الفتحة والزجاج والأقطاب والطبقة السوداء نفسها، للنسخة المضاءة من الخلف أو العاكسة.'],
  ['المضاء من الخلف والعاكس', 'المضاء من الخلف: مصباح أبيض خلف البكسل، كشاشة الهاتف، والضوء يعبر الطبقة مرة. العاكس: لا مصباح، بل مرآة خلف البكسل تعيد ضوء الغرفة، كالقارئ الإلكتروني، والضوء يعبر الطبقة مرتين.'],
  ['T — النفاذية الاسمية', '1 − S. متوسط النفاذية الطيفية هو متوسط (1 − A) عبر النطاق المرئي.'],
  ['OD — الكثافة البصرية', 'سماكة الطبقة السوداء لوغاريتمياً: OD 3 يعني نفاذية 1/1000.'],
  ['CCT', 'حرارة اللون بالكلفن: 2800K دافئ، 6500K نهاري محايد (D65). تُعرَّف فقط للألوان القريبة من الأبيض (Duv ≤ 0.05)، وتظهر «غير معرّفة» لغيرها.'],
  ['x , y — CIE 1931', 'موقع اللون على الخريطة اللونية المعيارية الثنائية.'],
  ['λd — الطول السائد', 'طول الموجة الأحادية الأقرب للونك؛ وصف فيزيائي بدل الأسماء. الألوان الأرجوانية ليس لها طول سائد، فيُعرض طولها المتمّم مسبوقاً بالحرف c.'],
  ['pe — نقاء الإثارة', 'درجة التشبع: 0 رمادي محايد و1 لون على حافة الحدوة الطيفية.'],
  ['EOTF', 'المنحنى الذي يحوّل الرقم المخزن إلى ضوء: sRGB أو γ2.2 أو γ2.4 أو BT.1886.'],
  ['D65 / D50', 'نقطتا بيضاء معياريتان: ضوء نهاري 6504K وضوء مطبعة 5003K.'],
  ['متوسط / σ / p95', 'مركز النتائج، انتشارها حول المركز، والقيمة التي تقع 95% من العينات تحتها.'],
  ['البذرة Seed', 'رقم يثبّت توليد العينات العشوائية ليعطي زميلك نفس نتائجك تماماً.'],
  ['البروتوكول', 'مسح منهجي لقيم S ينتج جدول قياسات قابل للفرز والاستبعاد والتصدير.'],
  ['سجل التدقيق', 'يومية زمنية بكل تعديل على المعاملات؛ لا شيء يمر دون تسجيل.'],
  ['زوج Sharma', 'اختبار مرجعي عالمي لمعادلة CIEDE2000 يجب أن يعطي 2.0425.'],
  ['CSV / JSON / SVG', 'جدول يفتح في Excel، جلسة كاملة قابلة للاستعادة، ورسوم متجهية للنشر.']
];

const PLAN = [
  ['الوضع 01 — المؤشر', 'حرّك مؤشر S طرفاً إلى طرف. علامة الصحة: المربع وHEX وRGB والبطاقات تتغير معاً وباتساق.'],
  ['الوضع 01 — النقاط المرجعية', 'اضغط مربّع S=0.3 ثم S=0.5. علامة الصحة: أحمر ثم أزرق، مطابقاً لأمثلة الورقة البيضاء.'],
  ['الوضع 01 — المجسم', 'اسحب داخل الصندوق الأبيض ثم استخدم العجلة. علامة الصحة: دوران وتقريب سلس، ونقرة مزدوجة تعيد الكاميرا.'],
  ['الوضع 01 — الطبقات', 'ارفع «تباعد الطبقات» إلى 0.8 ثم أعده إلى 0. علامة الصحة: انفصال الطبقتين ثم التصاقهما.'],
  ['الوضع 02 — الطيف', 'مرّر المؤشر فوق رسم الطيف. علامة الصحة: منحنيات I_in و I_out و A تتقاطع والقراءة تتبع المؤشر.'],
  ['الوضع 03 — المصفوفة', 'أنشئ مصفوفة 16×16 وارسم خطاً قطرياً. علامة الصحة: التوأم ثلاثي الأبعاد يعرض الخط نفسه لحظياً.'],
  ['الوضع 04 — الصورة', 'أفلت أي صورة وانتظر 100%. علامة الصحة: متوسط ΔE وخريطة حرارية عبر زر «خريطة ΔE».'],
  ['الوضع 05 — البروتوكول', 'شغّل البروتوكول ثم اضغط عنوان عمود ΔE. علامة الصحة: فرز تصاعدي وتنازلي وبطاقات إحصاء.'],
  ['الوضع 06 — التحقق', 'شغّل حزمة التحقق ثم فحص النموذج الطيفي. علامة الصحة: كل الاختبارات خضراء.']
];

const STEPS = [
  { target: '#brand-mark', title: 'هوية المنصة', body: 'شعار WB-Pixel من الملف assets/images/logo.ico، ويظهر هنا وفي أيقونة تبويب المتصفح.' },
  { target: '#modes', title: 'ستة أبواب', body: 'كل زر يفتح شاشة كاملة بأدواتها. اختصاراً: الأرقام 1 إلى 6 من لوحة المفاتيح تنقلك مباشرة بين الأوضاع.' },
  { target: '#s-slider', title: 'الرقم الأهم: S', body: 'شدّة الامتصاص من 0 (أبيض بالكامل) إلى 1 (أسود بالكامل). تحريكه يغيّر اللون والمجسم والبطاقات والرسوم في اللحظة نفسها. اضغط «جرّبها» لمشاهدة مسح سريع.', eq: 'I_out(λ) = I_in(λ) × [1 − A(λ,S)]', action: 'sweep' },
  { target: '#s-presets', title: 'النقاط المرجعية للورقة البيضاء', body: 'هذه المربعات هي أمثلة وثائق المستودع: S=0 أبيض، S=0.3 أحمر، S=0.5 أزرق، S=1 أسود. اضغط «جرّبها» لتطبيق S=0.3 والتحقق بنفسك.', action: 'red' },
  { target: '#stage-3d', title: 'البكسل بطبقتين', body: 'البياض الشامل مصدر ضوء أبيض كامل الطيف، وفوقه طبقة التحكم السوداء. صفيحة «معاينة الناتج» تمثيل بصري فقط ويمكن إخفاؤها. اسحب للتدوير والعجلة للتقريب.' },
  { target: '#metric-grid', title: 'هل النتيجة مقبولة؟', body: 'أربع عشرة بطاقة قياس محسوبة من الضوء الخارج فعلاً. بطاقة «البعد عن لون الورقة» تقول كم يبتعد الناتج الفيزيائي عن لون جدول الورقة: ΔE أقل من 1 فرق لا تراه العين، من 1 إلى 2 مقبول، وفوق 3 واضح. تتلون أخضر أو أحمر حسب حد القبول الذي تختاره.' },
  { mode: 'btn-mode-analysis', target: '#chart-spd', title: 'الطيف: الداخل والناتج والامتصاصية', body: 'الخط المنقّط هو الأبيض الداخل I_in، والمساحة الزرقاء هي الضوء الخارج I_out، والخط الوردي هو امتصاص الطبقة A. عند S=0 يتطابق الناتج مع الداخل، وعند S=1 ينعدم الناتج تماماً.' },
  { mode: 'btn-mode-studio', target: '#canvas-2d-wrap', alt: '#studio-setup', title: 'مصفوفة عينات', body: 'إن لم تكن هناك مصفوفة سينشئها الزر تلقائياً بمقاس 16×16. ارسم بالفأرة وحرف E ممحاة، والتوأم ثلاثي الأبعاد يتحدث مع كل بكسل. اضغط «جرّبها» لتعبئة تدرّج مرجعي.', action: 'array' },
  { mode: 'btn-mode-image', target: '#image-stage', title: 'صورة تصبح بيانات', body: 'أفلت صورة هنا: يعاد بناء كل بكسل بأقرب مستوى من 801 ثم يقاس الفرق اللوني بكسل-بكسل مع خريطة حرارية وملخص إحصائي في العمود الجانبي.' },
  { mode: 'btn-mode-protocol', target: '#protocol-table', title: 'قياس قابل للتكرار', body: 'اختر نوع المسح والبذرة ثم شغّل. الصفوف قابلة للفرز بالضغط على العناوين، والبحث، والاستبعاد بالتحديد، والتصدير CSV. اضغط «جرّبها» لتشغيل مسح فوري.', action: 'protocol' },
  { mode: 'btn-mode-validation', target: '#validation-list', title: 'الرياضيات تُسأل عن نفسها', body: 'اختبارات ذاتية تشمل زوج Sharma المرجعي لمعادلة ΔE₀₀ وبيانات CIE مرجعية مستقلة، ثم اختبارات المعادلة الطيفية. اضغط «جرّبها» لتشغيل الحزمة.', action: 'validation' },
  { target: '#btn-export-menu', title: 'كل شيء يخرج من هنا', body: 'حالة الجلسة JSON، نتائج البروتوكول والطيف CSV، الرسوم SVG، سجل التدقيق، استشهاد BibTeX، وتقرير مختبر كامل للطباعة. اضغط «جرّبها» لفتح القائمة.', action: 'export' },
  { target: null, title: 'انتهت الجولة — دورك الآن', body: 'خطوتان أخيرتان: افتح «فحص شامل» للتأكد أن بيئتك سليمة، ثم اتبع «خطة الفحص» خطوة بخطوة. بالتوفيق.' }
];

const els = {};
let idx = -1;
let touring = false;
let placeQueued = false;

function byId(id) {
  return document.getElementById(id);
}

function inject() {
  const st = document.createElement('style');
  st.textContent = STYLE;
  document.head.appendChild(st);

  els.catch = document.createElement('div');
  els.catch.className = 'wbt-catch';
  els.spot = document.createElement('div');
  els.spot.className = 'wbt-spot';
  els.card = document.createElement('div');
  els.card.className = 'wbt-card';
  els.center = document.createElement('div');
  els.center.className = 'wbt-center';

  els.catch.style.display = 'none';
  els.spot.style.display = 'none';
  els.card.style.display = 'none';
  els.center.style.display = 'none';

  document.body.appendChild(els.catch);
  document.body.appendChild(els.spot);
  document.body.appendChild(els.card);
  document.body.appendChild(els.center);

  els.help = byId('btn-help');
  if (!els.help) {
    els.help = document.createElement('button');
    els.help.id = 'wbt-help';
    els.help.type = 'button';
    els.help.innerHTML = '<i></i> دليل البدء';
    document.body.appendChild(els.help);
  } else if (!els.help.querySelector('i')) {
    els.help.insertAdjacentHTML('afterbegin', '<i></i>');
  }

  els.help.addEventListener('click', function () { openCenter('tour'); });
  els.card.addEventListener('click', onCard);
  els.center.addEventListener('click', onCenter);
  window.addEventListener('resize', queuePlace);
  window.addEventListener('scroll', queuePlace, true);
  window.addEventListener('keydown', onKey);
}

function onKey(e) {
  const t = e.target;
  if (t && t.closest && t.closest('input,select,textarea')) return;
  if (e.key === 'F1' || e.key.toLowerCase() === 'h') {
    e.preventDefault();
    openCenter('tour');
    return;
  }
  if (e.key === 'Escape') {
    if (touring) endTour();
    else if (els.center.style.display !== 'none') closeCenter();
  }
}

function queuePlace() {
  if (!touring || placeQueued) return;
  placeQueued = true;
  requestAnimationFrame(function () {
    placeQueued = false;
    place();
  });
}

function markSeen() {
  try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) { void e; }
  if (els.help) els.help.classList.add('seen');
}

function openCenter(tab) {
  markSeen();
  if (touring) endTour();
  els.center.style.display = 'flex';
  renderCenter(tab || 'tour');
}

function closeCenter() {
  els.center.style.display = 'none';
  els.center.innerHTML = '';
}

function onCenter(e) {
  if (e.target === els.center) { closeCenter(); return; }
  const b = e.target.closest('[data-wbtc]');
  if (!b) return;
  const k = b.getAttribute('data-wbtc');
  if (k === 'close') closeCenter();
  else if (k === 'tab') renderCenter(b.getAttribute('data-tab'));
  else if (k === 'start') jumpTo(0);
  else if (k === 'jump') jumpTo(Number(b.getAttribute('data-i')));
  else if (k === 'recheck') renderCenter('check');
}

function jumpTo(i) {
  markSeen();
  closeCenter();
  touring = true;
  els.catch.style.display = 'block';
  els.spot.style.display = 'block';
  els.card.style.display = 'block';
  go(i);
}

function endTour() {
  touring = false;
  idx = -1;
  els.catch.style.display = 'none';
  els.spot.style.display = 'none';
  els.card.style.display = 'none';
  markSeen();
}

function onCard(e) {
  const b = e.target.closest('button[data-wbt]');
  if (!b) return;
  const k = b.getAttribute('data-wbt');
  if (k === 'next') go(idx + 1);
  else if (k === 'prev') go(idx - 1);
  else if (k === 'end') endTour();
  else if (k === 'try') runAction(STEPS[idx].action);
  else if (k === 'check') { endTour(); openCenter('check'); }
}

function setSliderValue(id, value) {
  const el = byId(id);
  if (!el) return;
  el.value = String(value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function runAction(a) {
  if (a === 'sweep') {
    const seq = [750000, 150000, 500000, 420000];
    let i = 0;
    const t = setInterval(function () {
      if (i >= seq.length) { clearInterval(t); return; }
      setSliderValue('s-slider', seq[i]);
      i += 1;
    }, 430);
  } else if (a === 'red') {
    setSliderValue('s-slider', 300000);
  } else if (a === 'array') {
    const setup = byId('studio-setup');
    if (setup && !setup.classList.contains('hidden')) {
      const s = byId('btn-start-studio');
      if (s) s.click();
    }
    setTimeout(function () {
      const g = byId('btn-gradient');
      if (g) g.click();
    }, 320);
  } else if (a === 'protocol') {
    const r = byId('btn-protocol-run');
    if (r) r.click();
  } else if (a === 'validation') {
    const v = byId('btn-run-validation');
    if (v) v.click();
    setTimeout(function () {
      const sp = byId('btn-run-spectral');
      if (sp) sp.click();
    }, 200);
  } else if (a === 'export') {
    const m = byId('btn-export-menu');
    if (m) m.click();
  }
}

function go(i) {
  if (i >= STEPS.length) { endTour(); openCenter('check'); return; }
  if (i < 0) i = 0;
  idx = i;
  const s = STEPS[i];
  if (s.mode) {
    const mb = byId(s.mode);
    if (mb) mb.click();
  }
  renderCard();
  const wait = s.mode ? 440 : 60;
  setTimeout(function () {
    let el = s.target ? document.querySelector(s.target) : null;
    if (el && s.alt && el.getBoundingClientRect().width === 0) el = document.querySelector(s.alt) || el;
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setTimeout(place, 360);
  }, wait);
}

function renderCard() {
  const s = STEPS[idx];
  const last = idx === STEPS.length - 1;
  let h = '<h4>' + s.title + '</h4>';
  if (s.eq) h += '<div class="wbt-eq">' + s.eq + '</div>';
  h += '<p>' + s.body + '</p><div class="wbt-bar">';
  h += '<span>' + (idx + 1) + ' / ' + STEPS.length + '</span>';
  if (idx > 0) h += '<button class="wbt-prev" data-wbt="prev" type="button">السابق</button>';
  if (s.action) h += '<button class="wbt-try" data-wbt="try" type="button">جرّبها</button>';
  if (last) h += '<button class="wbt-next" data-wbt="check" type="button">فتح الفحص الشامل</button>';
  else h += '<button class="wbt-next" data-wbt="next" type="button">التالي</button>';
  h += '<button class="wbt-skip" data-wbt="end" type="button">إنهاء الجولة</button></div>';
  els.card.innerHTML = h;
}

function place() {
  if (!touring) return;
  const s = STEPS[idx];
  const card = els.card;
  if (!s || !s.target) {
    els.spot.style.display = 'none';
    const cw = card.offsetWidth;
    const ch = card.offsetHeight;
    card.style.left = Math.max(14, (window.innerWidth - cw) / 2) + 'px';
    card.style.top = Math.max(14, (window.innerHeight - ch) / 2) + 'px';
    return;
  }
  let el = document.querySelector(s.target);
  if (el && s.alt && el.getBoundingClientRect().width === 0) el = document.querySelector(s.alt) || el;
  if (!el) { go(idx + 1); return; }
  els.spot.style.display = 'block';
  const r = el.getBoundingClientRect();
  const pad = 6;
  const bar = byId('topbar');
  const minTop = el.closest('#topbar') || !bar ? 4 : bar.getBoundingClientRect().bottom + 4;
  let top = Math.max(minTop, r.top - pad);
  let bottom = Math.min(window.innerHeight - 10, r.bottom + pad);
  let left = Math.max(4, r.left - pad);
  let right = Math.min(window.innerWidth - 4, r.right + pad);
  if (bottom - top < 24) bottom = Math.min(window.innerHeight - 10, top + Math.max(24, r.height + pad * 2));
  els.spot.style.top = top + 'px';
  els.spot.style.left = left + 'px';
  els.spot.style.width = (right - left) + 'px';
  els.spot.style.height = (bottom - top) + 'px';
  const ch = card.offsetHeight;
  const cw = card.offsetWidth;
  let cy = bottom + 14;
  if (cy + ch > window.innerHeight - 10) cy = top - ch - 14;
  if (cy < 10) cy = Math.max(10, Math.min(window.innerHeight - ch - 10, window.innerHeight / 2 - ch / 2));
  let cx = (left + right) / 2 - cw / 2;
  cx = Math.max(10, Math.min(window.innerWidth - cw - 10, cx));
  card.style.top = cy + 'px';
  card.style.left = cx + 'px';
}

function renderCenter(tab) {
  const tabs = [['tour', 'جولة سريعة'], ['check', 'فحص شامل'], ['gloss', 'قاموس المصطلحات'], ['plan', 'خطة الفحص']];
  let h = '<div class="wbt-panel"><div class="wbt-head"><b>دليل البدء</b><small>WB-Pixel Research Console</small><button class="wbt-x" type="button" data-wbtc="close" aria-label="إغلاق">✕</button></div>';
  h += '<div class="wbt-tabs">';
  for (let i = 0; i < tabs.length; i += 1) {
    h += '<button type="button" class="' + (tabs[i][0] === tab ? 'on' : '') + '" data-wbtc="tab" data-tab="' + tabs[i][0] + '">' + tabs[i][1] + '</button>';
  }
  h += '</div><div class="wbt-body">';
  if (tab === 'tour') {
    h += '<div class="wbt-eq">I_out(λ) = I_in(λ) × [1 − A(λ,S)]</div>';
    h += '<p class="wbt-note">جولة من ' + STEPS.length + ' محطة تُضيء كل جزء من الواجهة وتشرحه بجملة أو جملتين، مع زر «جرّبها» في المحطات العملية. تستغرق نحو دقيقتين.</p>';
    h += '<button class="wbt-run" type="button" data-wbtc="start">ابدأ الجولة الآن</button>';
    for (let i = 0; i < STEPS.length; i += 1) {
      h += '<div class="wbt-step" data-wbtc="jump" data-i="' + i + '"><em>' + String(i + 1).padStart(2, '0') + '</em>' + STEPS[i].title + '</div>';
    }
  } else if (tab === 'check') {
    h += '<div id="wbt-check-body"><p class="wbt-note">جارٍ الفحص…</p></div>';
  } else if (tab === 'gloss') {
    for (let i = 0; i < GLOSSARY.length; i += 1) {
      h += '<div class="wbt-g"><b>' + GLOSSARY[i][0] + '</b><span>' + GLOSSARY[i][1] + '</span></div>';
    }
  } else {
    h += '<p class="wbt-note">تسع خطوات تكفي للتأكد أن المنصة تعمل من الطرف إلى الطرف. عند كل خطوة «علامة صحة» إن رأيتها فذلك الجزء سليم.</p>';
    h += '<ol class="wbt-ol">';
    for (let i = 0; i < PLAN.length; i += 1) {
      h += '<li><b>' + PLAN[i][0] + ':</b> ' + PLAN[i][1] + '</li>';
    }
    h += '</ol>';
  }
  h += '</div></div>';
  els.center.innerHTML = h;
  if (tab === 'check') runHealth();
}

async function runHealth() {
  const host = byId('wbt-check-body');
  if (!host) return;
  const R = [];
  const push = function (st, name, detail, fix) {
    R.push({ st: st, name: name, detail: detail, fix: fix || '' });
  };

  push(location.protocol === 'file:' ? 'bad' : 'ok', 'طريقة التشغيل',
    location.protocol === 'file:' ? 'الصفحة مفتوحة من الملف مباشرة والمتصفح يمنع وحدات ES.' : 'عبر خادم محلي: ' + location.host,
    location.protocol === 'file:' ? 'python -m http.server 8000' : '');

  const imap = !!document.querySelector('script[type="importmap"]');
  push(imap ? 'ok' : 'bad', 'خريطة الاستيراد importmap', imap ? 'موجودة وتحل اسم three إلى الملفات المحلية.' : 'غير موجودة — لن يستطيع المتصفح حل اسم الوحدة three.');

  let threeOk = true;
  try { await import('three'); } catch (e) { threeOk = false; }
  push(threeOk ? 'ok' : 'bad', 'مكتبة three.js المحلية', threeOk ? 'تم تحميل three.module.min.js و three.core.js بنجاح.' : 'تعذر التحميل من assets/three/.', 'تأكد من وجود الملفين داخل assets/three/');

  let ocOk = true;
  try { await import('three/addons/controls/OrbitControls.js'); } catch (e) { ocOk = false; }
  push(ocOk ? 'ok' : 'bad', 'OrbitControls', ocOk ? 'وحدة التحكم بالكاميرا محملة.' : 'تعذر تحميل OrbitControls.js.', 'تأكد من وجود الملف داخل assets/three/');

  const gl = document.createElement('canvas').getContext('webgl2');
  push(gl ? 'ok' : 'warn', 'WebGL2', gl ? 'مدعوم — المجسم ثلاثي الأبعاد سيعمل.' : 'غير متاح — ستعمل كل الأوضاع عدا عرض المجسم.');

  try {
    await Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 2500); })]);
  } catch (e) { void e; }
  const fa = document.fonts.check('13px "IBM Plex Sans Arabic"', 'محمد');
  const fm = document.fonts.check('12px "IBM Plex Mono"', '0123');
  push(fa && fm ? 'ok' : 'warn', 'الخطوط المحلية',
    (fa ? 'IBM Plex Sans Arabic محمل · ' : 'IBM Plex Sans Arabic ناقص · ') + (fm ? 'IBM Plex Mono محمل.' : 'IBM Plex Mono ناقص.'),
    'ضع ملفات ttf داخل assets/fonts/IBM_Plex_Sans_Arabic و assets/fonts/IBM_Plex_Mono');

  const logoImg = document.querySelector('#brand-mark img');
  const logoOk = !!(logoImg && logoImg.naturalWidth > 0);
  push(logoOk ? 'ok' : 'warn', 'الشعار',
    logoOk ? 'ملف الشعار assets/images/logo.ico محمّل ويظهر في الشريط الأعلى وأيقونة التبويب.' : 'تعذّر تحميل ملف الشعار.',
    logoOk ? '' : 'تحقق من وجود الملف في assets/images/logo.ico');

  const c0 = sToRgb255(0);
  const c1 = sToRgb255(1);
  const cR = sToRgb255(0.3);
  const cB = sToRgb255(0.5);
  const c42 = sToRgb255(0.42);
  const rt = rgbToS(c42.r, c42.g, c42.b);
  const convOk = c0.r === 255 && c0.g === 255 && c0.b === 255 && c1.r === 0 && c1.g === 0 && c1.b === 0 && Math.abs(rt - 0.42) < 0.002;
  push(convOk ? 'ok' : 'bad', 'المحوّل اللوني',
    'S=0 أبيض، S=1 أسود، والبحث العكسي للون RGB(' + c42.r + ', ' + c42.g + ', ' + c42.b + ') يعيد ' + rt.toFixed(4) + ' (المطلوب 0.42). المستويات: ' + (GRID_STEPS + 1) + '.');
  push(cR.r === 255 && cR.g === 0 && cR.b === 0 && cB.r === 0 && cB.g === 0 && cB.b === 255 ? 'ok' : 'bad',
    'أمثلة الورقة البيضاء', 'S=0.3 → أحمر (' + cR.r + ',' + cR.g + ',' + cR.b + ') و S=0.5 → أزرق (' + cB.r + ',' + cB.g + ',' + cB.b + ').');

  const de = deltaE2000({ L: 50, a: 2.6772, b: -79.7751 }, { L: 50, a: 0, b: -82.7485 });
  push(Math.abs(de - 2.0425) < 5e-4 ? 'ok' : 'bad', 'معادلة ΔE₀₀', 'نتيجة زوج Sharma المرجعي: ' + de.toFixed(4) + ' والمطلوب 2.0425.');

  const wSpd = spdFromWhiteBase(NO_ABSORPTION, DEFAULT_EMITTER, 41);
  const kSpd = spdFromWhiteBase(FULL_ABSORPTION, DEFAULT_EMITTER, 41);
  let identity = true;
  let extinct = true;
  let bounded = true;
  for (let i = 0; i < wSpd.length; i += 1) {
    if (Math.abs(wSpd[i].v - wSpd[i].w) > 1e-12) identity = false;
    if (kSpd[i].v > 1e-12) extinct = false;
    if (wSpd[i].A < 0 || wSpd[i].A > 1 || kSpd[i].A < 0 || kSpd[i].A > 1) bounded = false;
  }
  push(identity && extinct && bounded ? 'ok' : 'bad', 'المعادلة الطيفية',
    'S=0 ⇒ I_out = I_in: ' + (identity ? 'نعم' : 'لا') + ' · S=1 ⇒ I_out = 0: ' + (extinct ? 'نعم' : 'لا') + ' · 0 ≤ A ≤ 1: ' + (bounded ? 'نعم' : 'لا') + '.');

  const ids = ['canvas-3d', 's-slider', 'metric-grid', 'chart-spd', 'chart-cie', 'canvas-2d', 'image-canvas-2d', 'protocol-body', 'validation-list', 'spectral-list', 'btn-report', 'export-menu', 'brand-mark'];
  const miss = ids.filter(function (x) { return !document.getElementById(x); });
  push(miss.length ? 'bad' : 'ok', 'عناصر الواجهة', miss.length ? 'عناصر ناقصة: ' + miss.join(', ') : 'كل العناصر الأساسية موجودة وعددها ' + ids.length + '.', 'أعد نسخ index.html كاملاً');

  let sto = true;
  try {
    localStorage.setItem('wbt-ping', '1');
    localStorage.removeItem('wbt-ping');
  } catch (e) { sto = false; }
  push(sto ? 'ok' : 'warn', 'حفظ الجلسة محلياً', sto ? 'localStorage يعمل — إعداداتك وجلستك ستُستعاد عند العودة.' : 'معطل — لن تُحفظ الجلسة بين الزيارات.');

  const stg = byId('stage-3d');
  const stgHidden = stg && stg.offsetParent === null;
  push(stg && (stgHidden || stg.clientWidth > 60) ? 'ok' : 'warn', 'مسرح العرض ثلاثي الأبعاد',
    !stg ? 'العنصر غير موجود.' : stgHidden ? 'موجود، ومخفي لأنك في قسم آخر.' : 'مقاسه الحالي ' + stg.clientWidth + '×' + stg.clientHeight + ' بكسل.');

  const op = byId('f-operator');
  const inst = byId('f-institution');
  const who = (op && op.value ? op.value : 'غير مُدخل') + ' · ' + (inst && inst.value ? inst.value : 'غير مُدخل');
  push('ok', 'هوية الجلسة', 'التقارير والاستشهاد سيُنسبان إلى: ' + who + '. لا تُنسب أي هوية تلقائياً.');

  const bad = R.filter(function (r) { return r.st === 'bad'; }).length;
  const warn = R.filter(function (r) { return r.st === 'warn'; }).length;
  let h = '';
  if (bad) h += '<div class="wbt-verdict bad">هناك ' + bad + ' خلل يمنع الفحص السليم — اصلحه أولاً من الأسفل.</div>';
  else if (warn) h += '<div class="wbt-verdict warn">المنصة تعمل، مع ' + warn + ' ملاحظة غير حرجة تستحق الانتباه.</div>';
  else h += '<div class="wbt-verdict ok">كل فحوص البيئة سليمة.</div>';
  for (let i = 0; i < R.length; i += 1) {
    const r = R[i];
    h += '<div class="wbt-chk ' + r.st + '"><i>' + (r.st === 'ok' ? '✓' : r.st === 'warn' ? '!' : '✕') + '</i><div><b>' + escHtml(r.name) + '</b><small>' + escHtml(r.detail) + '</small>' + (r.fix && r.st !== 'ok' ? '<code>' + escHtml(r.fix) + '</code>' : '') + '</div></div>';
  }
  h += '<div class="wbt-bar" style="margin-top:4px">';
  h += '<button class="wbt-run" type="button" data-wbtc="recheck">إعادة الفحص</button>';
  h += '</div>';
  host.outerHTML = '<div id="wbt-check-body">' + h + '</div>';
}

inject();
try { localStorage.removeItem(LEGACY_LOGO_KEY); } catch (e) { void e; }
window.addEventListener('load', function () {
  let seen = false;
  try { seen = localStorage.getItem(SEEN_KEY) === '1'; } catch (e) { seen = true; }
  if (!seen) setTimeout(function () { openCenter('tour'); }, 900);
});