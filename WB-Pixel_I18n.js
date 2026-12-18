/*
  Copyright (c) 2026 Mohammed Haider Abduljabbar
  Licensed under the MIT License. See CODE-LICENSE.txt for details.
*/

export const LANG_KEY = 'wbp-lang';
export const LANGS = Object.freeze(['en', 'ar']);

function readLang() {
  try {
    const v = localStorage.getItem(LANG_KEY);
    if (v === 'ar' || v === 'en') return v;
  } catch (e) {
    void e;
  }
  return 'en';
}

export const lang = readLang();

const EN = new Map(Object.entries({
  'WB-Pixel Research Console — منصة القياس والتحقق': 'WB-Pixel Research Console — Simulation & Verification Platform',
  'WB-Pixel Research Console — منصة قياس ومعايرة وتحقق لتقنية العرض بالطرح اللوني من القاعدة البيضاء': 'WB-Pixel Research Console — a measurement, calibration and verification platform for white-base subtractive display technology',

  'التحقق: لم يُشغَّل': 'Validation: not run',
  '؟ دليل البدء': '? Getting started',
  'دليل البدء': 'Getting started',
  'تشغيل التحقق': 'Run validation',
  'تقرير المختبر': 'Lab report',
  'تصدير': 'Export',
  'حالة الجلسة كاملة (JSON)': 'Full session state (JSON)',
  'نتائج البروتوكول (CSV)': 'Protocol results (CSV)',
  'منحنى الطيف (CSV)': 'Spectrum curve (CSV)',
  'سجل التدقيق (CSV)': 'Audit log (CSV)',
  'نتائج التحقق (JSON)': 'Validation results (JSON)',
  'لقطة المجسم (PNG)': '3D model snapshot (PNG)',
  'رسوم التحليل (SVG)': 'Analysis figures (SVG)',
  'استشهاد BibTeX': 'BibTeX citation',
  'استيراد حالة جلسة…': 'Import session state…',
  'اختصارات لوحة المفاتيح': 'Keyboard shortcuts',
  '؟': '?',
  'المستودع': 'Repository',
  'مستودع تقنية WB-Pixel على GitHub': 'WB-Pixel technology repository on GitHub',
  'أوضاع المنصة': 'Platform sections',

  'القياس والمجسم': 'Measurement & 3D model',
  'التحليل الطيفي': 'Spectral analysis',
  'مصفوفة العيّنات': 'Sample array',
  'تحليل صورة': 'Image analysis',
  'بروتوكول القياس': 'Measurement protocol',
  'التحقق والتدقيق': 'Validation & audit',

  'العيّنة قيد القياس': 'Sample under test',
  'شدة الأسود': 'Black intensity',
  'قيمة خام': 'Raw value',
  'S=0.000 · أبيض': 'S=0.000 · white',
  'S=0.100 · أصفر': 'S=0.100 · yellow',
  'S=0.200 · برتقالي': 'S=0.200 · orange',
  'S=0.300 · أحمر': 'S=0.300 · red',
  'S=0.400 · بنفسجي': 'S=0.400 · violet',
  'S=0.500 · أزرق': 'S=0.500 · blue',
  'S=0.600 · أخضر': 'S=0.600 · green',
  'S=0.700 · سماوي': 'S=0.700 · cyan',
  'S=1.000 · أسود': 'S=1.000 · black',
  'S صفر': 'S zero',
  'S عشرة بالمئة': 'S ten percent',
  'S عشرون بالمئة': 'S twenty percent',
  'S ثلاثون بالمئة': 'S thirty percent',
  'S أربعون بالمئة': 'S forty percent',
  'S خمسون بالمئة': 'S fifty percent',
  'S ستون بالمئة': 'S sixty percent',
  'S سبعون بالمئة': 'S seventy percent',
  'S مئة بالمئة': 'S one hundred percent',
  'الناتج الفيزيائي': 'Physical output',
  'هدف الورقة': 'Paper target',
  'مقبول': 'Pass',
  'مرفوض': 'Fail',

  'بنية البكسل': 'Pixel structure',
  'طبقة البياض الشامل': 'Universal white layer',
  'مصدر ضوء أبيض كامل الطيف': 'Full-spectrum white light source',
  'طبقة التحكم الأسود': 'Black control layer',
  'امتصاصها يتغيّر كهربائياً بـ S': 'Its absorption changes electrically with S',
  'معاينة الناتج': 'Output preview',
  'تمثيل بصري — ليست طبقة فيزيائية': 'Visual aid — not a physical layer',
  'تباعد الطبقات': 'Layer separation',
  'القيمة 0 = الطبقتان ملتصقتان كما في تصميم الطبقتين في الورقة. ارفعها لفصلهما وفحص كل واحدة.': '0 = the two layers are bonded, as in the paper’s two-layer design. Raise it to separate and inspect each layer.',
  'إظهار معاينة الناتج': 'Show output preview',
  'البياض الشامل فقط': 'White layer only',

  'المعايرة والقياس الضوئي': 'Calibration & photometry',
  'نقطة البيضاء': 'White point',
  'ترميز ألوان الهدف (EOTF)': 'Target colour encoding (EOTF)',
  'خطّي': 'Linear',
  'ذروة الإضاءة': 'Peak luminance',
  'مستوى الأسود': 'Black level',
  'إضاءة محيطة': 'Ambient illuminance',
  'معامل الانعكاس R': 'Reflectance R',
  'انحراف المادة عن الامتصاص المطلوب (كسب / إزاحة)': 'Material deviation from required absorption (gain / offset)',
  'يحاكي مادة حقيقية لا تبلغ الامتصاص المطلوب تماماً. 1 و 0 = مادة مثالية.': 'Simulates a real material that does not reach the required absorption exactly. 1 and 0 = ideal material.',
  'كسب امتصاص الأحمر': 'Red absorption gain',
  'إزاحة امتصاص الأحمر': 'Red absorption offset',
  'كسب امتصاص الأخضر': 'Green absorption gain',
  'إزاحة امتصاص الأخضر': 'Green absorption offset',
  'كسب امتصاص الأزرق': 'Blue absorption gain',
  'إزاحة امتصاص الأزرق': 'Blue absorption offset',
  'تصفير الانحراف': 'Reset deviation',

  'نطاقات الامتصاص الطيفي': 'Spectral absorption bands',
  'I_out(λ) = I_in(λ) × [1 − A(λ,S)] — منحنى امتصاص الطبقة السوداء الواحدة مكوّن من ثلاثة نطاقات (أحمر، أخضر، أزرق) وتعتيم عام. لكل قيمة S يحسب المحاكي أقوى امتصاص ممكن في كل نطاق (من 0 إلى 100%) ليقترب الضوء الخارج من لون الورقة.': 'I_out(λ) = I_in(λ) × [1 − A(λ,S)] — the absorption curve of the single black layer is made of three bands (red, green, blue) plus a neutral attenuation. For every S the simulator solves the absorption in each band (0 to 100%) that brings the output light closest to the paper colour.',
  'ذروة امتصاص الأحمر': 'Red band peak',
  'عرض امتصاص الأحمر': 'Red band width',
  'ذروة امتصاص الأخضر': 'Green band peak',
  'عرض امتصاص الأخضر': 'Green band width',
  'ذروة امتصاص الأزرق': 'Blue band peak',
  'عرض امتصاص الأزرق': 'Blue band width',
  'إيجاد أفضل نطاقات لألوان الورقة': 'Find best bands for the paper colours',
  'استعادة النطاقات المرجعية': 'Restore reference bands',

  'العارض ثلاثي الأبعاد': '3D viewer',
  'سرعة الدوران': 'Rotation speed',
  'شدّة الإضاءة': 'Light intensity',
  'دوران تلقائي': 'Auto-rotate',
  'حلقة القياس والمقياس': 'Measurement ring and scale',
  'عرض شبكي (Wireframe)': 'Wireframe',
  'إعادة الكاميرا': 'Reset camera',
  'لقطة PNG': 'PNG snapshot',

  'معايير التحليل': 'Analysis settings',
  'مقياس الفرق اللوني': 'Colour difference metric',
  'حدّ القبول ΔE': 'ΔE tolerance',
  'عدد عيّنات المسح': 'Sweep samples',
  'دقّة الطيف': 'Spectral resolution',
  'بذرة العشوائية': 'Random seed',

  'عيّنة تصويرية': 'Image sample',
  'فتح صورة مرجعية': 'Open reference image',
  'المرجع': 'Reference',
  'المُعاد بناؤه': 'Reproduced',
  'خريطة ΔE': 'ΔE map',
  'مصغّرة العيّنة': 'Sample thumbnail',
  'لا توجد عيّنة': 'No sample',
  'تصدير ملخّص القياس (CSV)': 'Export measurement summary (CSV)',

  'الجلسة والتوثيق': 'Session & documentation',
  'الباحث': 'Researcher',
  'الجهة': 'Institution',
  'اسم البروتوكول': 'Protocol name',
  'اسمك أو تُترك فارغة': 'Your name, or leave empty',
  'مختبرك أو تُترك فارغة': 'Your lab, or leave empty',
  'تغيير أبعاد المصفوفة': 'Change array size',
  'جلسة جديدة (مسح الحالة)': 'New session (clear state)',
  'لا تُنسب أي هوية تلقائياً: الحقول فارغة حتى تكتبها بنفسك، وتُحفَظ الجلسة محلياً في هذا المتصفح فقط.': 'No identity is assigned automatically: fields stay empty until you fill them, and the session is stored only in this browser.',
  'توصيف الطرح اللوني': 'Subtractive colour characterisation',

  'طبقتان ملتصقتان: البياض الشامل مصدر ضوء أبيض كامل الطيف، وفوقه طبقة التحكم السوداء التي تمتص الأطوال غير المرغوبة حسب S، فيبقى اللون المطلوب.': 'Two bonded layers: the universal white layer is a full-spectrum white source, and above it the black control layer absorbs the unwanted wavelengths according to S, leaving the desired colour.',
  'فتح التحليل الطيفي': 'Open spectral analysis',
  'متصفحك لا يدعم عنصر canvas.': 'Your browser does not support canvas.',
  '◈ معاينة الناتج': '◈ Output preview',
  '02 التحكم الأسود': '02 Black control',
  '01 البياض الشامل': '01 Universal white',
  'اسحب للتدوير · مرّر للتقريب · نقرة مزدوجة لإعادة الكاميرا': 'Drag to rotate · scroll to zoom · double-click to reset the camera',
  'WebGL غير متاح': 'WebGL unavailable',
  'العارض ثلاثي الأبعاد معطّل في هذا المتصفح. جميع القياسات والتحليل والبروتوكولات تعمل بشكل كامل.': 'The 3D viewer is disabled in this browser. All measurements, analysis and protocols still work fully.',

  'لون الضوء الخارج': 'Output light colour',
  'البعد عن لون الورقة': 'Distance from paper colour',
  'الإضاءة الخارجة': 'Output luminance',
  'النفاذية الضوئية': 'Luminous transmittance',
  'Y = نسبة الضوء المرئي الخارج': 'Y = fraction of visible light transmitted',
  'التباين': 'Contrast',
  'النفاذية الاسمية': 'Nominal transmittance',
  'متوسط النفاذية الطيفية': 'Mean spectral transmittance',
  'الكثافة البصرية': 'Optical density',
  'ما تمتصه الطبقة السوداء': 'What the black layer absorbs',
  'أحمر / أخضر / أزرق / عام': 'red / green / blue / neutral',
  'درجة اللون المرتبطة': 'Correlated colour temperature',
  'الطول الموجي السائد': 'Dominant wavelength',
  'نقاء الإثارة': 'Excitation purity',
  'الإحداثيات xy': 'xy chromaticity',
  'خطأ التكميم': 'Quantisation error',
  'ΔE لأقرب مستوى': 'ΔE to nearest level',
  'غير معرّفة': 'undefined',
  'درجة اللون المرتبطة تُعرَّف فقط للألوان القريبة من الأبيض (Duv ≤ 0.05)': 'CCT is defined only for colours near white (Duv ≤ 0.05)',
  'لون أرجواني: لا يوجد طول موجي سائد، والقيمة هي الطول الموجي المتمّم': 'Purple colour: no dominant wavelength exists; the value is the complementary wavelength',

  'الطيف: الداخل والناتج والامتصاصية': 'Spectrum: input, output and absorbance',
  'رسم الطيف': 'Spectrum plot',
  'التحليل الطيفي واللوني': 'Spectral & colorimetric analysis',
  'أربعة رسوم قابلة للتصدير المتجهي. تُحدَّث فوراً مع كل تغيير في العيّنة أو المعايرة أو نطاقات الامتصاص.': 'Four vector-exportable figures, updated instantly with every change to the sample, calibration or absorption bands.',
  'تصدير كل الرسوم (SVG)': 'Export all figures (SVG)',
  'الطيف والامتصاصية': 'Spectrum & absorbance',
  'الأبيض الداخل I_in معاير على D65، والضوء الخارج I_out هو I_in × [1 − A(λ,S)]. الخط الوردي هو امتصاص الطبقة السوداء عند S الحالية.': 'The input white I_in is calibrated to D65; the output light I_out is I_in × [1 − A(λ,S)]. The pink line is the absorbance of the black layer at the current S.',
  'دالة النقل S → الإضاءة': 'Transfer function S → luminance',
  'رسم دالة النقل': 'Transfer function plot',
  'إضاءة الضوء الخارج فيزيائياً مقابل إضاءة لون الورقة المستهدف، بعد مستوى الأسود والوهج المحيط.': 'Physical output luminance versus the luminance of the paper target colour, including black level and ambient flare.',
  'مخطط CIE 1931': 'CIE 1931 diagram',
  'مخطط CIE': 'CIE diagram',
  'مسار ألوان الورقة مقابل مسار الضوء الخارج فعلاً — الفارق بينهما هو ما لا تستطيع نطاقات الامتصاص الحالية تحقيقه.': 'Path of the paper colours versus the path of the actual output light — the gap is what the current absorption bands cannot achieve.',
  'الخطوة الإدراكية عبر المدى': 'Perceptual step across the range',
  'رسم الخطوة الإدراكية': 'Perceptual step plot',
  'النطاق المظلل يمثل خطوة إدراكية مقبولة (0.5 – 2.0) بين مستويين متتاليين.': 'The shaded band marks an acceptable perceptual step (0.5 – 2.0) between consecutive levels.',
  'ملخّص إحصائي للمسح': 'Sweep statistics',

  'مصفوفة عيّنات جديدة': 'New sample array',
  'ابنِ مصفوفة بكسلات بقيم S محددة، ثم صدّرها كبيانات خام أو كصورة. كل بكسل يُبنى بطبقتين ملتصقتين.': 'Build an array of pixels with chosen S values, then export it as raw data or as an image. Every pixel is built from two bonded layers.',
  'العرض': 'Width',
  'الارتفاع': 'Height',
  'الأبعاد يجب أن تكون أعداداً صحيحة بين 2 و 64.': 'Dimensions must be integers between 2 and 64.',
  'إنشاء المصفوفة': 'Create array',
  'لوحة الرسم': 'Drawing board',
  'التوأم ثلاثي الأبعاد': '3D twin',
  'المعاينة ثلاثية الأبعاد': '3D preview',
  'فرشاة (B)': 'Brush (B)',
  'فرشاة': 'Brush',
  'ممحاة (E)': 'Eraser (E)',
  'ممحاة': 'Eraser',
  'تعبئة الكل': 'Fill all',
  'تدرّج مرجعي': 'Reference gradient',
  'تراجع (Ctrl+Z)': 'Undo (Ctrl+Z)',
  'تراجع': 'Undo',
  'إعادة (Ctrl+Y)': 'Redo (Ctrl+Y)',
  'إعادة': 'Redo',
  'مسح المصفوفة': 'Clear array',
  'تصغير الفرشاة': 'Smaller brush',
  'تكبير الفرشاة': 'Larger brush',
  'خطوط الشبكة (G)': 'Grid lines (G)',
  'خطوط الشبكة': 'Grid lines',
  'تغيير الأبعاد': 'Change size',
  'تصدير CSV': 'Export CSV',

  'تحليل صورة مرجعية': 'Reference image analysis',
  'إعادة بناء كل بكسل بأقرب مستوى من 801، ثم قياس الفرق اللوني بكسل-ببكسل مقابل المرجع.': 'Every pixel is rebuilt with the nearest of 801 physical levels, then the colour difference is measured pixel by pixel against the reference.',
  'فتح صورة': 'Open image',
  'تصدير PNG': 'Export PNG',
  'الصورة المُعاد بناؤها': 'Reproduced image',
  'أفلت صورة مرجعية هنا': 'Drop a reference image here',
  'PNG · JPG · WEBP — تُخفَّض الأبعاد إلى 800 بكسل كحد أقصى. لا تغادر الصورة هذا الجهاز.': 'PNG · JPG · WEBP — downscaled to at most 800 pixels. The image never leaves this device.',
  'اختيار ملف': 'Choose file',
  'يجري قياس الفرق اللوني لكل بكسل…': 'Measuring the colour difference of every pixel…',
  'إلغاء': 'Cancel',
  'نتائج القياس': 'Measurement results',
  'توزيع ΔE': 'ΔE distribution',
  'مدرج تكراري': 'Histogram',

  'بروتوكول القياس الدفعي': 'Batch measurement protocol',
  'مسح منهجي قابل للتكرار عبر مدى S. كل صف عيّنة مستقلة قابلة للاستبعاد أو التصدير أو التطبيق على المجسم.': 'A reproducible, systematic sweep across S. Every row is an independent sample that can be excluded, exported or applied to the 3D model.',
  'نوع المسح': 'Sweep type',
  'مسح منتظم لـ S': 'Uniform S sweep',
  'مسح القنوات الأساسية': 'Grid-level sweep',
  'عيّنات عشوائية ببذرة': 'Seeded random samples',
  'نقاط الانتقال الحرجة': 'Critical transition points',
  'عدد العيّنات': 'Samples',
  'البذرة': 'Seed',
  'تشغيل البروتوكول': 'Run protocol',
  'مسح النتائج': 'Clear results',
  'بحث': 'Search',
  'الكل': 'All',
  'استبعاد المحدّد': 'Exclude selected',
  'إعادة تضمين': 'Re-include',
  'تصدير المحدّد': 'Export selected',
  'إلغاء التحديد': 'Clear selection',
  'العيّنة': 'Sample',
  'الحالة': 'Status',
  'إجراء': 'Action',
  'تفاصيل': 'Details',
  'تحديد': 'Select',
  'تحديد الكل': 'Select all',
  'قيمة S أو RGB…': 'S value or RGB…',
  'لم يُشغَّل بروتوكول بعد. اضبط المعاملات ثم اضغط «تشغيل البروتوكول».': 'No protocol run yet. Set the parameters, then press “Run protocol”.',

  'اختبارات ذاتية للمحوّل والقياس والنموذج الطيفي، سجل تدقيق زمني لكل تعديل، وملاحظات المنهج والمراجع.': 'Self-tests for the converter, metrology and spectral model, a timestamped audit log of every change, and methods notes with references.',
  'تشغيل حزمة التحقق': 'Run validation suite',
  'فحص النموذج الطيفي': 'Check spectral model',
  'تصدير النتائج': 'Export results',
  'حزمة الاختبارات': 'Test suite',
  'اضغط «تشغيل حزمة التحقق» لبدء الفحص.': 'Press “Run validation suite” to start.',
  'سجل التدقيق': 'Audit log',
  'تصفية…': 'Filter…',
  'تصفية سجل التدقيق': 'Filter the audit log',
  'الزمن': 'Time',
  'النوع': 'Type',
  'الحدث': 'Event',
  'القيمة': 'Value',
  'فحص المعادلة الطيفية': 'Spectral equation check',
  'اضغط «فحص النموذج الطيفي» للتحقق من I_out = I_in × [1 − A].': 'Press “Check spectral model” to verify I_out = I_in × [1 − A].',
  'ملاحظات المنهج والمراجع': 'Methods & references',
  'لا توجد أحداث مطابقة': 'No matching events',
  'اختبارات ناجحة': 'Tests passed',
  'نسبة النجاح': 'Pass rate',

  'تفاصيل العيّنة': 'Sample details',
  'طيف العيّنة': 'Sample spectrum',
  'تطبيق على المجسم': 'Apply to 3D model',
  'تصدير الصف': 'Export row',
  'طباعة / حفظ PDF': 'Print / save PDF',
  'حفظ HTML': 'Save HTML',
  'إغلاق': 'Close',
  'استيراد حالة جلسة': 'Import session state',
  'الناتج RGB': 'Output RGB',
  'هدف الورقة RGB': 'Paper target RGB',
  'ما تمتصه الطبقة': 'Layer absorption',
  'النفاذية': 'Transmittance',

  'الطول الموجي (nm)': 'Wavelength (nm)',
  'القدرة النسبية': 'Relative power',
  'الأبيض الداخل I_in': 'Input white I_in',
  'الضوء الخارج I_out': 'Output light I_out',
  'شدّة الطرح S': 'Subtraction intensity S',
  'الموضع الطيفي': 'Spectral locus',
  'مقام sRGB': 'sRGB gamut',
  'الناتج الفيزيائي I_out': 'Physical output I_out',
  'الهدف': 'Target',
  'الناتج': 'Output',
  'ΔE₀₀ بين مستويين': 'ΔE₀₀ between levels',
  'حدّ القبول': 'Tolerance',
  'ΔE₀₀ للخطوة': 'ΔE₀₀ per step',
  'عدد البكسلات': 'Pixels',
  'الحد': 'Limit',
  'متوسط ΔE': 'Mean ΔE',
  'الانحراف المعياري': 'Std. deviation',
  'أعلى ΔE': 'Max ΔE',
  'المئين 95': '95th percentile',
  'ضمن حدّ القبول': 'Within tolerance',
  'مدى الإضاءة': 'Luminance range',
  'أعلى كثافة بصرية': 'Max optical density',
  'الأبعاد': 'Size',
  'عيّنات فعّالة': 'Active samples',
  'التغطية': 'Coverage',
  'متوسط S': 'Mean S',
  'الانحراف σ': 'Deviation σ',
  'الأداة': 'Tool',
  'متوسط ΔE₀₀': 'Mean ΔE₀₀',
  'أعلى ΔE₀₀': 'Max ΔE₀₀',
  'ضمن الحد': 'Within tolerance',
  'مستويات مستخدمة': 'Levels used',
  'زمن القياس': 'Measurement time',
  'التوزيع الطيفي': 'Spectral distribution',
  'دالة النقل': 'Transfer function',
  'الخطوة الإدراكية': 'Perceptual step',

  'عيّنة': 'Sample',
  'تغيير S': 'Change S',
  'تنقّل': 'Navigation',
  'تغيير الوضع': 'Change section',
  'مصفوفة': 'Array',
  'إنشاء': 'Create',
  'مصفوفة CSV': 'Array CSV',
  'صورة': 'Image',
  'تحليل': 'Analysis',
  'بروتوكول': 'Protocol',
  'تشغيل': 'Run',
  'فتح تفاصيل': 'Open details',
  'جلسة': 'Session',
  'استيراد حالة': 'Import state',
  'توثيق': 'Documentation',
  'توليد تقرير': 'Generate report',
  'بروتوكول CSV': 'Protocol CSV',
  'تحقق': 'Validation',
  'تشغيل الحزمة': 'Run suite',
  'معايرة': 'Calibration',
  'ضوئيات': 'Photometry',
  'مادة': 'Material',
  'نطاقات': 'Bands',
  'استعادة مرجعية': 'Restore reference',
  'تصميم أمثل': 'Optimal design',
  'عارض': 'Viewer',
  'لقطة المجسم': '3D snapshot',
  'مقياس الفرق': 'Difference metric',
  'حد القبول': 'Tolerance',
  'تعبئة': 'Fill',
  'تدرج مرجعي': 'Reference gradient',
  'مسح': 'Clear',
  'مصفوفة PNG': 'Array PNG',
  'رسم': 'Figure',
  'صورة PNG': 'Image PNG',
  'ملخص صورة CSV': 'Image summary CSV',
  'استبعاد': 'Exclude',
  'جلسة جديدة': 'New session',
  'استعادة جلسة محفوظة': 'Restore saved session',
  'بدء جلسة': 'Start session',
  'تصميم المادة': 'Material design',
  'استيراد طيف': 'Import spectrum',
  'إزالة طيف': 'Remove spectrum',

  'تعذر قراءة أبعاد الصورة': 'Could not read the image size',
  'تعذر الوصول لبيانات الصورة': 'Could not access the image data',
  'تم تصدير بيانات المصفوفة': 'Array data exported',
  'لا يوجد رسم قابل للتصدير في هذا الوضع': 'No exportable figure in this section',
  'ملف غير متوافق مع مخطط wb-pixel/1.0': 'File is not compatible with the wb-pixel/1.0 schema',
  'تم استيراد حالة الجلسة': 'Session state imported',
  'أبعاد غير صالحة': 'Invalid size',
  'الملف ليس صورة': 'The file is not an image',
  'تعذر فك ترميز الصورة': 'Could not decode the image',
  'لا توجد صفوف للتصدير': 'No rows to export',
  'تم تصدير حالة الجلسة': 'Session state exported',
  'لا توجد نتائج بروتوكول': 'No protocol results',
  'تم تصدير منحنى الطيف': 'Spectrum curve exported',
  'عادت المادة إلى الامتصاص المطلوب تماماً': 'Material reset to the exact required absorption',
  'تمت استعادة نطاقات الامتصاص المرجعية': 'Reference absorption bands restored',
  'النطاقات الحالية هي الأفضل تقريباً': 'The current bands are already close to optimal',
  'العارض ثلاثي الأبعاد غير متاح': 'The 3D viewer is unavailable',
  'تم تطبيق تدرج S أفقي مرجعي': 'Applied a horizontal reference S gradient',
  'المصفوفة فارغة أصلاً': 'The array is already empty',
  'تم المسح — Ctrl+Z للتراجع': 'Cleared — Ctrl+Z to undo',
  'أُلغي القياس': 'Measurement cancelled',
  'لا توجد نتائج': 'No results',
  'تم مسح النتائج': 'Results cleared',
  'تم تطبيق العيّنة على المجسم': 'Sample applied to the 3D model',
  'شغّل حزمة التحقق أولاً': 'Run the validation suite first',
  'تم تصدير سجل التدقيق': 'Audit log exported',
  'تم تصدير الاستشهاد': 'Citation exported',
  'ملف JSON غير صالح': 'Invalid JSON file',
  'تم بدء جلسة جديدة': 'New session started',
  'افتح وضع التحليل أولاً': 'Open the analysis section first',
  'تم استيراد طيف المادة': 'Material spectrum imported',
  'تم استيراد طيف المصدر الأبيض': 'White source spectrum imported',
  'عاد المحاكي إلى النموذج الغاوسي': 'Simulator returned to the Gaussian model',
  'عاد المصدر الأبيض إلى النموذج المعاير على D65': 'White source returned to the D65-calibrated model',

  'التبديل بين الأوضاع الستة': 'Switch between the six sections',
  'خفض أو رفع S بمقدار 0.001': 'Decrease or increase S by 0.001',
  'خفض أو رفع S بمقدار 0.01': 'Decrease or increase S by 0.01',
  'فرشاة أو ممحاة': 'Brush or eraser',
  'حجم الفرشاة': 'Brush size',
  'حزمة التحقق': 'Validation suite',
  'إغلاق الطبقات': 'Close overlays',

  'المحوّل': 'Converter',
  'القياس': 'Metrology',
  'الإحصاء': 'Statistics',
  'المجسم': '3D model',
  'المرجعية': 'Reference data',
  'الحل': 'Solver',
  'نقطة البداية S=0 تعطي أبيضاً نقياً': 'Start point S=0 gives pure white',
  'نقطة النهاية S=1 تعطي أسوداً مطلقاً': 'End point S=1 gives absolute black',
  'عدد نقاط الطيف 11 ويغطي المدى كاملاً': 'The colour table has 11 stops and covers the full range',
  'النقاط المرجعية للورقة (0 أبيض، 0.3 أحمر، 0.5 أزرق، 1 أسود) والتدرج مستمر': 'Paper anchors (0 white, 0.3 red, 0.5 blue, 1 black) and the gradient is continuous',
  'البحث العكسي ثابت على كل مستويات الشبكة': 'Inverse lookup is stable on every grid level',
  'كل مستوى من 801 مستوى S يعطي لوناً مستمراً مميزاً': 'Each of the 801 S levels gives a distinct continuous colour',
  'تطابق sToRgbFloat مع sToRgb255 ضمن نصف وحدة': 'sToRgbFloat and sToRgb255 agree within half a unit',
  'قص المدخلات خارج المدى وأمان NaN': 'Out-of-range inputs are clamped and NaN is safe',
  'ذهاب وعودة sRGB إلى XYZ ضمن 1e-6': 'sRGB → XYZ round trip within 1e-6',
  'الأبيض D65 يعطي L*=100 و a*=b*=0': 'D65 white gives L*=100 and a*=b*=0',
  'CIEDE2000 يطابق زوج Sharma المرجعي 2.0425': 'CIEDE2000 matches the Sharma reference pair 2.0425',
  'CIEDE2000 متماثل وصفر عند التطابق': 'CIEDE2000 is symmetric and zero for identical colours',
  'CIE76 يحسب المسافة الإقليدية الصحيحة': 'CIE76 returns the correct Euclidean distance',
  'إحداثيات الأبيض ضمن 0.001 من D65': 'White chromaticity within 0.001 of D65',
  'ذروة دالة المطابقة قرب 550 إلى 580 nm': 'Luminosity function peaks between 550 and 580 nm',
  'المتوسط والانحراف المعياري صحيحان': 'Mean and standard deviation are correct',
  'عدد الطبقات صحيح وتحرير الموارد آمن التكرار': 'Layer count is correct and disposal is safe to repeat',
  'مجموع ȳ في جداول CIE 1931 يطابق القيمة المرجعية': 'Sum of ȳ in the CIE 1931 tables matches the reference value',
  'الموضع الطيفي عند 520 و 700 nm يطابق CIE': 'Spectral locus at 520 and 700 nm matches CIE',
  'الإضاءة القياسية A من قانون بلانك تعطي xy المرجعي': 'Standard illuminant A from Planck’s law gives the reference xy',
  'الحل الفيزيائي يستعيد ألواناً قابلة للتحقيق بدقة': 'The physical solver recovers achievable colours accurately',
  'S=0 ⇒ I_out = I_in (لا امتصاص عند S=0)': 'S=0 ⇒ I_out = I_in (no absorption at S=0)',
  'S=1 ⇒ I_out = 0 (إغلاق تام)': 'S=1 ⇒ I_out = 0 (full closure)',
  '0 ≤ A(λ,S) ≤ 1 لكل λ ولكل S': '0 ≤ A(λ,S) ≤ 1 for every λ and every S',
  'الأبيض الداخل I_in معاير على D65': 'Input white I_in is calibrated to D65',
  'المصدر الأبيض المقاس مُطبَّع (Y = 1)': 'Measured white source is normalised (Y = 1)',
  'الطرح لا يضيف ضوءاً: I_out(λ) ≤ I_in(λ) لكل λ ولكل S': 'Subtraction never adds light: I_out(λ) ≤ I_in(λ) for every λ and S',

  'تقرير قياس WB-Pixel': 'WB-Pixel measurement report',
  'معرّف البروتوكول': 'Protocol ID',
  'البروتوكول': 'Protocol',
  'التاريخ': 'Date',
  '1 · النموذج الرياضي': '1 · Mathematical model',
  'طبقة البياض الشامل تُنمذَج بطيف ناعم معاير لونياً على D65 (LED أبيض 6500K كما في الورقة البيضاء). منحنى امتصاص طبقة التحكم السوداء الواحدة مكوّن من ثلاثة نطاقات غاوسية (أحمر، أخضر، أزرق) وتعتيم عام، وكل منها بين 0 و 1. لكل قيمة S يُحل امتصاص النطاقات بطريقة Levenberg–Marquardt لتقليل ΔE بين الضوء الخارج ولون الورقة المستهدف، ثم يُحسب اللون المعروض من I_out(λ) بدوال المطابقة CIE 1931. الحل يعطي عبوراً كاملاً عند S=0 وإغلاقاً تاماً عند S=1.': 'The universal white layer is modelled as a smooth spectrum calibrated to D65 (a 6500 K white LED, as in the white paper). The absorption curve of the single black control layer is made of three Gaussian bands (red, green, blue) plus a neutral attenuation, each between 0 and 1. For every S the band absorptions are solved with Levenberg–Marquardt to minimise ΔE between the output light and the paper target colour, and the displayed colour is computed from I_out(λ) with the CIE 1931 colour-matching functions. The solution gives full transmission at S=0 and full closure at S=1.',
  '2 · معاملات الجهاز': '2 · Device parameters',
  'الإضاءة المحيطة': 'Ambient illuminance',
  'معامل الانعكاس': 'Reflectance',
  'انحراف المادة: كسب R/G/B': 'Material deviation: gain R/G/B',
  'انحراف المادة: إزاحة R/G/B': 'Material deviation: offset R/G/B',
  'ذروات الامتصاص nm': 'Band peaks (nm)',
  'عروض الامتصاص nm': 'Band widths (nm)',
  'مصدر الأبيض': 'White source',
  'مصدر المادة': 'Material source',
  'نموذج غاوسي معاير على D65': 'Gaussian model calibrated to D65',
  'نطاقات غاوسية محلولة لكل S': 'Gaussian bands solved per S',
  'نسخة النموذج': 'Model version',
  'بصمة المعاملات': 'Parameter fingerprint',
  '3 · العيّنة الحالية': '3 · Current sample',
  'لون الضوء الخارج (sRGB)': 'Output light colour (sRGB)',
  'لون الورقة المستهدف (sRGB)': 'Paper target colour (sRGB)',
  'ما تمتصه الطبقة السوداء: أحمر / أخضر / أزرق / عام': 'Black-layer absorption: red / green / blue / neutral',
  'النفاذية الاسمية T = 1 − S': 'Nominal transmittance T = 1 − S',
  'النفاذية الضوئية Y': 'Luminous transmittance Y',
  'الكثافة البصرية −log₁₀Y': 'Optical density −log₁₀Y',
  'البعد عن لون الورقة ΔE': 'Distance from paper colour ΔE',
  '4 · الرسوم': '4 · Figures',
  '5 · ملخّص البروتوكول الدفعي': '5 · Batch protocol summary',
  'لا توجد نتائج بروتوكول دفعي في هذه الجلسة.': 'No batch protocol results in this session.',
  '6 · حزمة التحقق': '6 · Validation suite',
  'الاختبار': 'Test',
  'النتيجة': 'Result',
  'لم تُشغَّل حزمة التحقق في هذه الجلسة.': 'The validation suite was not run in this session.',
  '7 · ملاحظات المنهج والمراجع': '7 · Methods notes & references',
  'تُكمَّم S إلى 801 مستوى بخطوة 1/800. تُحسب الإحداثيات اللونية عبر مصفوفات sRGB ↔ XYZ بدقة عشرة منازل ثم CIE L*a*b* تحت نقطة البيضاء المختارة. الفرق اللوني بـ CIEDE2000 أو CIE76. الإضاءة المقاسة L = L_black + (L_peak − L_black)·Y + R·E/π. دوال المطابقة اللونية من قيم CIE 1931 2° بخطوة 10 nm مع استيفاء خطي. المعادلة الطيفية I_out(λ) = I_in(λ) × [1 − A(λ,S)] مع أساس أبيض مُعايَر على D65.': 'S is quantised to 801 levels with a step of 1/800. Colour coordinates use sRGB ↔ XYZ matrices to ten decimals, then CIE L*a*b* under the chosen white point. Colour difference is CIEDE2000 or CIE76. Luminance L = L_black + (L_peak − L_black)·Y + R·E/π. Colour-matching functions come from the CIE 1931 2° values at 10 nm with linear interpolation. Spectral equation I_out(λ) = I_in(λ) × [1 − A(λ,S)] with a D65-calibrated white base.',
  'هذا النموذج توصيفي لجهاز افتراضي قابل للمعايرة، ولا يمثل شهادة مطابقة لأي معيار عرض طبي أو صناعي.': 'This model characterises a virtual, calibratable device. It is not a certificate of conformity with any medical or industrial display standard.',

  'S — شدّة الأسود': 'S — black intensity',
  'الرقم المركزي: 0 أبيض نقي و1 أسود نقي. كل شيء في المنصة يتبع هذا الرقم فوراً.': 'The central number: 0 is pure white and 1 is pure black. Everything in the platform follows it instantly.',
  'طيف الأساس الأبيض الداخل على طبقة الطرح — مصدر الضوء الكامل الطيف، مُعايَر لونياً على D65.': 'Spectrum of the white base entering the subtraction layer — the full-spectrum light source, colour-calibrated to D65.',
  'الامتصاصية: كم من الضوء تمتصه الطبقة عند كل طول موجي (من 0 إلى 1)، ويتغيّر شكل منحناها مع S.': 'Absorbance: how much light the layer absorbs at each wavelength (0 to 1). The shape of the curve changes with S.',
  'الناتج = I_in × (1 − A). هذه معادلة WB-Pixel كما وردت في ورقتها البيضاء.': 'Output = I_in × (1 − A). This is the WB-Pixel equation as given in its white paper.',
  'أربعة أرقام بين 0 و1: كم تمتص الطبقة من نطاق الأحمر، ومن الأخضر، ومن الأزرق، وكم تعتّم كل الألوان بالتساوي. هي طبقة واحدة، والأرقام تصف شكل منحنى امتصاصها عند قيمة S الحالية.': 'Four numbers between 0 and 1: how much the layer absorbs in the red band, the green band and the blue band, and how much it dims all colours equally. It is one layer; the numbers describe the shape of its absorption curve at the current S.',
  'هدف الورقة والناتج الفيزيائي': 'Paper target and physical output',
  'الهدف هو لون جدول الورقة البيضاء. الناتج هو اللون الذي يخرج فعلاً بعد حساب الطيف I_out. المربع الصغير بجانب العيّنة هو الهدف.': 'The target is the colour from the white-paper table. The output is the colour that actually leaves the pixel after computing the spectrum I_out. The small swatch next to the sample is the target.',
  'القيمة الخام': 'Raw value',
  'نفس S مضروبة في مليون لكتابة كسور دقيقة. 420000 تساوي S = 0.42.': 'S multiplied by one million for precise input. 420000 equals S = 0.42.',
  '801 مستوى': '801 levels',
  'عدد قيم S المسموحة (خطوة 1/800) — نمذجة لدقّة الـ DAC الكهربائي.': 'Number of allowed S values (step 1/800) — a model of the electrical DAC resolution.',
  'RGB و HEX': 'RGB and HEX',
  'لون الناتج مكتوباً بثلاث قنوات 0-255 أو برمز سداسي مثل #7600DC.': 'The output colour as three 0–255 channels or a hex code such as #7600DC.',
  'إحداثيات اللون في فضاء قريب من عين الإنسان: L الإضاءة، a أخضر-أحمر، b أزرق-أصفر.': 'Colour coordinates in a space close to human vision: L lightness, a green–red, b blue–yellow.',
  'ΔE₀₀ — دلتا إي': 'ΔE₀₀ — Delta E',
  'المسافة بين لونين. أقل من 1 لا تُرى، من 1 إلى 2 مقبول مهنياً، فوق 3 فرق واضح.': 'The distance between two colours. Below 1 is invisible, 1–2 is professionally acceptable, above 3 is clearly visible.',
  'عتبة ΔE التي تختارها بنفسك؛ ما فوقها يُوسم «مرفوض» في البطاقات والجداول.': 'The ΔE threshold you choose; anything above it is marked “Fail” in cards and tables.',
  'cd/m² — نيتس': 'cd/m² — nits',
  'شدة الضوء الخارجة من البكسل بعد مستوى الأسود والوهج المحيط.': 'Light output of the pixel including black level and ambient flare.',
  'Y — الإضاءة النسبية': 'Y — relative luminance',
  'نفس الشدة معيارية بين 0 و1 قبل تطبيق إعدادات الشاشة.': 'The same intensity normalised between 0 and 1 before display settings.',
  'نسبة (Y + 0.05) / 0.05 بصيغة WCAG 2.x، وحدّها الأقصى 21:1. الورقة تتوقع تبايناً غير محدود عند الإغلاق التام، وهذه البطاقة لا تعرضه.': 'The WCAG 2.x ratio (Y + 0.05) / 0.05, capped at 21:1. The paper expects unbounded contrast at full closure; this card does not show that.',
  'T — النفاذية الاسمية': 'T — nominal transmittance',
  '1 − S. متوسط النفاذية الطيفية هو متوسط (1 − A) عبر النطاق المرئي.': '1 − S. Mean spectral transmittance is the mean of (1 − A) across the visible range.',
  'OD — الكثافة البصرية': 'OD — optical density',
  'سماكة الطبقة السوداء لوغاريتمياً: OD 3 يعني نفاذية 1/1000.': 'Logarithmic darkness of the layer: OD 3 means a transmittance of 1/1000.',
  'حرارة اللون بالكلفن: 2800K دافئ، 6500K نهاري محايد (D65). تُعرَّف فقط للألوان القريبة من الأبيض (Duv ≤ 0.05)، وتظهر «غير معرّفة» لغيرها.': 'Colour temperature in kelvin: 2800 K warm, 6500 K neutral daylight (D65). Defined only for colours near white (Duv ≤ 0.05); shown as “undefined” otherwise.',
  'موقع اللون على الخريطة اللونية المعيارية الثنائية.': 'Position of the colour on the standard two-dimensional chromaticity diagram.',
  'λd — الطول السائد': 'λd — dominant wavelength',
  'طول الموجة الأحادية الأقرب للونك؛ وصف فيزيائي بدل الأسماء. الألوان الأرجوانية ليس لها طول سائد، فيُعرض طولها المتمّم مسبوقاً بالحرف c.': 'The monochromatic wavelength closest to your colour — a physical description instead of names. Purple colours have no dominant wavelength, so the complementary one is shown with the prefix c.',
  'pe — نقاء الإثارة': 'pe — excitation purity',
  'درجة التشبع: 0 رمادي محايد و1 لون على حافة الحدوة الطيفية.': 'Degree of saturation: 0 is neutral grey and 1 is a colour on the spectral locus.',
  'المنحنى الذي يحوّل الرقم المخزن إلى ضوء: sRGB أو γ2.2 أو γ2.4 أو BT.1886.': 'The curve that turns a stored number into light: sRGB, γ2.2, γ2.4 or BT.1886.',
  'نقطتا بيضاء معياريتان: ضوء نهاري 6504K وضوء مطبعة 5003K.': 'Two standard white points: daylight 6504 K and print-viewing 5003 K.',
  'متوسط / σ / p95': 'Mean / σ / p95',
  'مركز النتائج، انتشارها حول المركز، والقيمة التي تقع 95% من العينات تحتها.': 'The centre of the results, their spread, and the value below which 95% of samples fall.',
  'البذرة Seed': 'Seed',
  'رقم يثبّت توليد العينات العشوائية ليعطي زميلك نفس نتائجك تماماً.': 'A number that fixes random sampling so a colleague gets exactly your results.',
  'مسح منهجي لقيم S ينتج جدول قياسات قابل للفرز والاستبعاد والتصدير.': 'A systematic sweep of S values that produces a sortable, filterable, exportable measurement table.',
  'يومية زمنية بكل تعديل على المعاملات؛ لا شيء يمر دون تسجيل.': 'A timestamped journal of every parameter change; nothing goes unrecorded.',
  'زوج Sharma': 'Sharma pair',
  'اختبار مرجعي عالمي لمعادلة CIEDE2000 يجب أن يعطي 2.0425.': 'An international reference test for CIEDE2000 that must give 2.0425.',
  'جدول يفتح في Excel، جلسة كاملة قابلة للاستعادة، ورسوم متجهية للنشر.': 'A table that opens in Excel, a complete restorable session, and vector figures for publication.',
  'الوضع 01 — المؤشر': 'Section 01 — the slider',
  'حرّك مؤشر S طرفاً إلى طرف. علامة الصحة: المربع وHEX وRGB والبطاقات تتغير معاً وباتساق.': 'Move the S slider end to end. Health sign: the swatch, HEX, RGB and cards change together and consistently.',
  'الوضع 01 — النقاط المرجعية': 'Section 01 — anchor points',
  'اضغط مربّع S=0.3 ثم S=0.5. علامة الصحة: أحمر ثم أزرق، مطابقاً لأمثلة الورقة البيضاء.': 'Press the S=0.3 swatch, then S=0.5. Health sign: red, then blue, as in the white-paper examples.',
  'الوضع 01 — المجسم': 'Section 01 — 3D model',
  'اسحب داخل الصندوق الأبيض ثم استخدم العجلة. علامة الصحة: دوران وتقريب سلس، ونقرة مزدوجة تعيد الكاميرا.': 'Drag inside the white box, then use the wheel. Health sign: smooth rotation and zoom; a double-click resets the camera.',
  'الوضع 01 — الطبقات': 'Section 01 — layers',
  'ارفع «تباعد الطبقات» إلى 0.8 ثم أعده إلى 0. علامة الصحة: انفصال الطبقتين ثم التصاقهما.': 'Raise “Layer separation” to 0.8, then back to 0. Health sign: the two layers separate, then bond again.',
  'الوضع 02 — الطيف': 'Section 02 — spectrum',
  'مرّر المؤشر فوق رسم الطيف. علامة الصحة: منحنيات I_in و I_out و A تتقاطع والقراءة تتبع المؤشر.': 'Hover over the spectrum plot. Health sign: the I_in, I_out and A curves are drawn and the readout follows the cursor.',
  'الوضع 03 — المصفوفة': 'Section 03 — array',
  'أنشئ مصفوفة 16×16 وارسم خطاً قطرياً. علامة الصحة: التوأم ثلاثي الأبعاد يعرض الخط نفسه لحظياً.': 'Create a 16×16 array and draw a diagonal line. Health sign: the 3D twin shows the same line instantly.',
  'الوضع 04 — الصورة': 'Section 04 — image',
  'أفلت أي صورة وانتظر 100%. علامة الصحة: متوسط ΔE وخريطة حرارية عبر زر «خريطة ΔE».': 'Drop any image and wait for 100%. Health sign: a mean ΔE and a heat map via the “ΔE map” button.',
  'الوضع 05 — البروتوكول': 'Section 05 — protocol',
  'شغّل البروتوكول ثم اضغط عنوان عمود ΔE. علامة الصحة: فرز تصاعدي وتنازلي وبطاقات إحصاء.': 'Run the protocol, then click the ΔE column header. Health sign: ascending/descending sort and statistics cards.',
  'الوضع 06 — التحقق': 'Section 06 — validation',
  'شغّل حزمة التحقق ثم فحص النموذج الطيفي. علامة الصحة: 17/17 و 5/5 بالتحقق الأخضر.': 'Run the validation suite, then the spectral model check. Health sign: all tests green.',
  'شغّل حزمة التحقق ثم فحص النموذج الطيفي. علامة الصحة: كل الاختبارات خضراء.': 'Run the validation suite, then the spectral model check. Health sign: all tests green.',
  'هوية المنصة': 'Platform identity',
  'شعار WB-Pixel من الملف assets/images/logo.ico، ويظهر هنا وفي أيقونة تبويب المتصفح.': 'The WB-Pixel logo from assets/images/logo.ico, shown here and as the browser-tab icon.',
  'ستة أبواب': 'Six sections',
  'كل زر يفتح شاشة كاملة بأدواتها. اختصاراً: الأرقام 1 إلى 6 من لوحة المفاتيح تنقلك مباشرة بين الأوضاع.': 'Each button opens a full screen with its tools. Shortcut: keys 1 to 6 jump straight between sections.',
  'الرقم الأهم: S': 'The key number: S',
  'شدّة الامتصاص من 0 (أبيض بالكامل) إلى 1 (أسود بالكامل). تحريكه يغيّر اللون والمجسم والبطاقات والرسوم في اللحظة نفسها. اضغط «جرّبها» لمشاهدة مسح سريع.': 'Absorption intensity from 0 (fully white) to 1 (fully black). Moving it updates the colour, the 3D model, the cards and the plots at once. Press “Try it” for a quick sweep.',
  'النقاط المرجعية للورقة البيضاء': 'White-paper anchor points',
  'هذه المربعات هي أمثلة وثائق المستودع: S=0 أبيض، S=0.3 أحمر، S=0.5 أزرق، S=1 أسود. اضغط «جرّبها» لتطبيق S=0.3 والتحقق بنفسك.': 'These swatches are the examples in the repository documentation: S=0 white, S=0.3 red, S=0.5 blue, S=1 black. Press “Try it” to apply S=0.3 and check for yourself.',
  'البكسل بطبقتين': 'A two-layer pixel',
  'البياض الشامل مصدر ضوء أبيض كامل الطيف، وفوقه طبقة التحكم السوداء. صفيحة «معاينة الناتج» تمثيل بصري فقط ويمكن إخفاؤها. اسحب للتدوير والعجلة للتقريب.': 'The universal white layer is a full-spectrum white source, with the black control layer on top. The “Output preview” sheet is only a visual aid and can be hidden. Drag to rotate, wheel to zoom.',
  'هل النتيجة مقبولة؟': 'Is the result acceptable?',
  'أربع عشرة بطاقة قياس محسوبة من الضوء الخارج فعلاً. بطاقة «البعد عن لون الورقة» تقول كم يبتعد الناتج الفيزيائي عن لون جدول الورقة: ΔE أقل من 1 فرق لا تراه العين، من 1 إلى 2 مقبول، وفوق 3 واضح. تتلون أخضر أو أحمر حسب حد القبول الذي تختاره.': 'Fourteen measurement cards computed from the light that actually leaves the pixel. “Distance from paper colour” tells how far the physical output is from the paper table colour: ΔE below 1 is invisible, 1–2 acceptable, above 3 clearly visible. It turns green or red according to your tolerance.',
  'الخط المنقّط هو الأبيض الداخل I_in، والمساحة الزرقاء هي الضوء الخارج I_out، والخط الوردي هو امتصاص الطبقة A. عند S=0 يتطابق الناتج مع الداخل، وعند S=1 ينعدم الناتج تماماً.': 'The dashed line is the input white I_in, the blue area is the output light I_out, and the pink line is the layer absorbance A. At S=0 output equals input; at S=1 the output vanishes completely.',
  'مصفوفة عينات': 'Sample array',
  'إن لم تكن هناك مصفوفة سينشئها الزر تلقائياً بمقاس 16×16. ارسم بالفأرة وحرف E ممحاة، والتوأم ثلاثي الأبعاد يتحدث مع كل بكسل. اضغط «جرّبها» لتعبئة تدرّج مرجعي.': 'If there is no array, the button creates a 16×16 one. Draw with the mouse, E is the eraser, and the 3D twin updates with every pixel. Press “Try it” to fill a reference gradient.',
  'صورة تصبح بيانات': 'An image becomes data',
  'أفلت صورة هنا: يعاد بناء كل بكسل بأقرب مستوى من 801 ثم يقاس الفرق اللوني بكسل-بكسل مع خريطة حرارية وملخص إحصائي في العمود الجانبي.': 'Drop an image here: every pixel is rebuilt with the nearest of 801 physical levels, then the colour difference is measured pixel by pixel with a heat map and a statistical summary.',
  'قياس قابل للتكرار': 'Reproducible measurement',
  'اختر نوع المسح والبذرة ثم شغّل. الصفوف قابلة للفرز بالضغط على العناوين، والبحث، والاستبعاد بالتحديد، والتصدير CSV. اضغط «جرّبها» لتشغيل مسح فوري.': 'Choose the sweep type and seed, then run. Rows can be sorted by clicking headers, searched, excluded by selection, and exported as CSV. Press “Try it” for an instant sweep.',
  'الرياضيات تُسأل عن نفسها': 'The maths checks itself',
  'سبعة عشر اختباراً ذاتياً تشمل زوج Sharma المرجعي لمعادلة ΔE₀₀، ثم خمسة اختبارات للمعادلة الطيفية. اضغط «جرّبها» لتشغيل الحزمة.': 'Self-tests including the Sharma reference pair for ΔE₀₀ and independent CIE reference data, then the spectral-equation checks. Press “Try it” to run the suite.',
  'اختبارات ذاتية تشمل زوج Sharma المرجعي لمعادلة ΔE₀₀ وبيانات CIE مرجعية مستقلة، ثم اختبارات المعادلة الطيفية. اضغط «جرّبها» لتشغيل الحزمة.': 'Self-tests including the Sharma reference pair for ΔE₀₀ and independent CIE reference data, then the spectral-equation checks. Press “Try it” to run the suite.',
  'كل شيء يخرج من هنا': 'Everything leaves from here',
  'حالة الجلسة JSON، نتائج البروتوكول والطيف CSV، الرسوم SVG، سجل التدقيق، استشهاد BibTeX، وتقرير مختبر كامل للطباعة. اضغط «جرّبها» لفتح القائمة.': 'Session state as JSON, protocol and spectrum as CSV, figures as SVG, the audit log, a BibTeX citation and a full printable lab report. Press “Try it” to open the menu.',
  'انتهت الجولة — دورك الآن': 'Tour complete — your turn',
  'خطوتان أخيرتان: افتح «فحص شامل» للتأكد أن بيئتك سليمة، ثم اتبع «خطة الفحص» خطوة بخطوة. بالتوفيق.': 'Two final steps: open “Full check” to confirm your environment is healthy, then follow the “Test plan” step by step. Good luck.',
  'السابق': 'Back',
  'جرّبها': 'Try it',
  'فتح الفحص الشامل': 'Open full check',
  'التالي': 'Next',
  'إنهاء الجولة': 'End tour',
  'جولة سريعة': 'Quick tour',
  'فحص شامل': 'Full check',
  'قاموس المصطلحات': 'Glossary',
  'خطة الفحص': 'Test plan',
  'ابدأ الجولة الآن': 'Start the tour',
  'جارٍ الفحص…': 'Checking…',
  'تسع خطوات تكفي للتأكد أن المنصة تعمل من الطرف إلى الطرف. عند كل خطوة «علامة صحة» إن رأيتها فذلك الجزء سليم.': 'Nine steps are enough to confirm the platform works end to end. Each step has a “health sign”; if you see it, that part is fine.',
  'إعادة الفحص': 'Check again',
  'كل فحوص البيئة سليمة.': 'All environment checks passed.',
  'طريقة التشغيل': 'How it is served',
  'الصفحة مفتوحة من الملف مباشرة والمتصفح يمنع وحدات ES.': 'The page was opened directly from a file and the browser blocks ES modules.',
  'خريطة الاستيراد importmap': 'Import map',
  'موجودة وتحل اسم three إلى الملفات المحلية.': 'Present; resolves “three” to the local files.',
  'غير موجودة — لن يستطيع المتصفح حل اسم الوحدة three.': 'Missing — the browser cannot resolve the “three” module.',
  'مكتبة three.js المحلية': 'Local three.js library',
  'تم تحميل three.module.min.js و three.core.js بنجاح.': 'three.module.min.js and three.core.js loaded successfully.',
  'تعذر التحميل من assets/three/.': 'Could not load from assets/three/.',
  'تأكد من وجود الملفين داخل assets/three/': 'Make sure both files are inside assets/three/',
  'وحدة التحكم بالكاميرا محملة.': 'Camera control module loaded.',
  'تعذر تحميل OrbitControls.js.': 'Could not load OrbitControls.js.',
  'تأكد من وجود الملف داخل assets/three/': 'Make sure the file is inside assets/three/',
  'مدعوم — المجسم ثلاثي الأبعاد سيعمل.': 'Supported — the 3D model will work.',
  'غير متاح — ستعمل كل الأوضاع عدا عرض المجسم.': 'Unavailable — every section works except the 3D view.',
  'الخطوط المحلية': 'Local fonts',
  'ضع ملفات ttf داخل assets/fonts/IBM_Plex_Sans_Arabic و assets/fonts/IBM_Plex_Mono': 'Place the ttf files in assets/fonts/IBM_Plex_Sans_Arabic and assets/fonts/IBM_Plex_Mono',
  'الشعار': 'Logo',
  'ملف الشعار assets/images/logo.ico محمّل ويظهر في الشريط الأعلى وأيقونة التبويب.': 'Logo file assets/images/logo.ico is loaded and shown in the top bar and the tab icon.',
  'تعذّر تحميل ملف الشعار.': 'Could not load the logo file.',
  'تحقق من وجود الملف في assets/images/logo.ico': 'Check that assets/images/logo.ico exists',
  'المحوّل اللوني': 'Colour converter',
  'أمثلة الورقة البيضاء': 'White-paper examples',
  'معادلة ΔE₀₀': 'ΔE₀₀ equation',
  'المعادلة الطيفية': 'Spectral equation',
  'عناصر الواجهة': 'Interface elements',
  'أعد نسخ index.html كاملاً': 'Copy index.html again in full',
  'حفظ الجلسة محلياً': 'Local session storage',
  'localStorage يعمل — إعداداتك وجلستك ستُستعاد عند العودة.': 'localStorage works — your settings and session will be restored when you return.',
  'معطل — لن تُحفظ الجلسة بين الزيارات.': 'Disabled — the session will not be kept between visits.',
  'مسرح العرض ثلاثي الأبعاد': '3D stage',
  'العنصر غير موجود.': 'Element not found.',
  'موجود، ومخفي لأنك في قسم آخر.': 'Present, hidden because you are in another section.',
  'هوية الجلسة': 'Session identity',
  'بيانات مقاسة': 'Measured data',
  'لمحاكاة مادة حقيقية بدل النموذج النظري: استورد طيف مصدر أبيض مقاس بمطياف، أو طيف امتصاص مادة مقاس عند عدة مستويات S. صيغة الملفات في docs/ar/06-for-labs.md.': 'To simulate a real material instead of the theoretical model, import a white-source spectrum measured with a spectrometer, or a material absorption spectrum measured at several S levels. File formats are in docs/en/06-for-labs.md.',
  'طيف المصدر الأبيض': 'White-source spectrum',
  'طيف امتصاص المادة': 'Material absorption spectrum',
  'استيراد طيف المصدر (CSV)': 'Import source spectrum (CSV)',
  'استيراد طيف المادة (CSV)': 'Import material spectrum (CSV)',
  'إزالة': 'Remove',
  'استيراد طيف المصدر الأبيض': 'Import white-source spectrum',
  'استيراد طيف امتصاص المادة': 'Import material absorption spectrum',
  'بيانات': 'Data',
  'غير متاح مع طيف مادة مقاس: النطاقات لا تُستخدم': 'Not available with a measured material spectrum: the bands are not used',
  'الملف يحتاج 5 صفوف على الأقل: الطول الموجي ثم القيمة': 'The file needs at least 5 rows: wavelength, then value',
  'يجب أن يغطي الطيف من 420 إلى 700 nm على الأقل': 'The spectrum must cover at least 420 to 700 nm',
  'كل قيم الطيف صفر': 'All spectrum values are zero',
  'قيم S في الصف الأول مكررة — إن كانت الفاصلة العشرية «,» فافصل الأعمدة بـ «;»': 'Some S values in the first row are repeated — if you use “,” as the decimal mark, separate columns with “;”',
  'عدد الأعمدة في بعض الصفوف لا يطابق العنوان — إن كانت الفاصلة العشرية «,» فافصل الأعمدة بـ «;»': 'Some rows have a different number of columns than the header — if you use “,” as the decimal mark, separate columns with “;”',
  'في الملف خلية فارغة أو قيمة ليست رقماً': 'The file has an empty cell or a value that is not a number',
  'تم استيراد حالة الجلسة — أُعيد حساب النتائج والتحقق محلياً': 'Session state imported — results and validation were recomputed locally',
  'يلزم عمودان على الأقل لمستويات S': 'At least two S-level columns are required',
  'قيم S في العنوان يجب أن تكون بين 0 و 1 أو بين 0 و 100': 'S values in the header must be between 0 and 1, or 0 and 100',
  'الملف يحتاج 5 صفوف بيانات على الأقل': 'The file needs at least 5 data rows',
  'الصف الأول يجب أن يكون: nm ثم قيم S': 'The first row must be: nm, then S values',
  'تعذرت قراءة الملف': 'Could not read the file',
  'النموذج والبيانات': 'Model & data'
}));

const PATTERNS = [
  [/^([A-Z]\d{2}) · (.+)$/, (m, id, name) => id + ' · ' + (EN.has(name) ? EN.get(name) : name)],
  [/^([^:]+):$/, (m, x) => (EN.has(x) ? EN.get(x) : x) + ':'],
  [/^(\d[\d,]*) مستوى$/, '$1 levels'],
  [/^(\d[\d,]*) عيّنة$/, '$1 samples'],
  [/^(\d[\d,]*) عينة$/, '$1 samples'],
  [/^(\d[\d,]*) خلية$/, '$1 cells'],
  [/^(\d[\d,]*) صف$/, '$1 rows'],
  [/^(\d[\d,]*) محدّدة$/, '$1 selected'],
  [/^(\d[\d,]*) اختبار$/, '$1 tests'],
  [/^(\d[\d,]*) عيّنة · (\d[\d,]*) طبقة$/, '$1 samples · $2 layers'],
  [/^([\d.]+) ث$/, '$1 s'],
  [/^التحقق: (.+)$/, 'Validation: $1'],
  [/^هدف الورقة: (RGB\(.+\))$/, 'Paper target: $1'],
  [/^(.+) · خارج sRGB$/, '$1 · outside sRGB'],
  [/^تم إنشاء مصفوفة (.+)$/, 'Created a $1 array'],
  [/^تم قياس (.+) بكسل في (.+) ث$/, 'Measured $1 pixels in $2 s'],
  [/^اكتمل البروتوكول: (\d+) عيّنة$/, 'Protocol complete: $1 samples'],
  [/^عيّنة #(\d+) · S = (.+)$/, 'Sample #$1 · S = $2'],
  [/^نجحت كل الاختبارات \((.+)\)$/, 'All tests passed ($1)'],
  [/^فشل (\d+) اختبار$/, '$1 test(s) failed'],
  [/^النموذج الطيفي سليم \((.+)\)$/, 'Spectral model OK ($1)'],
  [/^فشل (\d+) فحص طيفي$/, '$1 spectral check(s) failed'],
  [/^جارٍ البحث… (\d+)%$/, 'Searching… $1%'],
  [/^متوسط ΔE لألوان الورقة: (.+) ← (.+)$/, 'Mean ΔE vs paper colours: $1 → $2'],
  [/^تم تصدير (\d+) صف$/, 'Exported $1 rows'],
  [/^تم تصدير (\d+) رسم متجهي$/, 'Exported $1 vector figures'],
  [/^تم تصدير (.+)$/, 'Exported $1'],
  [/^رسم (.+)$/, 'Figure $1'],
  [/^(\d+) عيّنة · (.+)$/, '$1 samples · $2'],
  [/^منصة القياس والتحقق لتقنية العرض بالطرح اللوني من القاعدة البيضاء\. مخطط (.+) · بناء (.+)$/, 'Measurement and verification platform for white-base subtractive display technology. Schema $1 · build $2'],
  [/^(.*) · أُنتج هذا التقرير محلياً داخل المتصفح دون إرسال أي بيانات إلى خادم\.$/, '$1 · This report was generated locally in the browser without sending any data to a server.'],
  [/^جولة من (\d+) محطة تُضيء كل جزء من الواجهة وتشرحه بجملة أو جملتين، مع زر «جرّبها» في المحطات العملية\. تستغرق نحو دقيقتين\.$/, 'A $1-stop tour that highlights every part of the interface and explains it in a sentence or two, with a “Try it” button at practical stops. It takes about two minutes.'],
  [/^عبر خادم محلي: (.+)$/, 'Via a local server: $1'],
  [/^IBM Plex Sans Arabic محمل · IBM Plex Mono محمل\.$/, 'IBM Plex Sans Arabic loaded · IBM Plex Mono loaded.'],
  [/^IBM Plex Sans Arabic (محمل|ناقص) · IBM Plex Mono (محمل|ناقص)\.$/, (m, a, b) => 'IBM Plex Sans Arabic ' + (a === 'محمل' ? 'loaded' : 'missing') + ' · IBM Plex Mono ' + (b === 'محمل' ? 'loaded' : 'missing') + '.'],
  [/^S=0 أبيض، S=1 أسود، والبحث العكسي للون (RGB\(.+\)) يعيد (.+) \(المطلوب 0\.42\)\. المستويات: (\d+)\.$/, 'S=0 white, S=1 black, and the inverse lookup of $1 returns $2 (expected 0.42). Levels: $3.'],
  [/^S=0\.3 → أحمر \((.+)\) و S=0\.5 → أزرق \((.+)\)\.$/, 'S=0.3 → red ($1) and S=0.5 → blue ($2).'],
  [/^نتيجة زوج Sharma المرجعي: (.+) والمطلوب 2\.0425\.$/, 'Sharma reference pair result: $1 (expected 2.0425).'],
  [/^S=0 ⇒ I_out = I_in: (نعم|لا) · S=1 ⇒ I_out = 0: (نعم|لا) · 0 ≤ A ≤ 1: (نعم|لا)\.$/, (m, a, b, c) => 'S=0 ⇒ I_out = I_in: ' + (a === 'نعم' ? 'yes' : 'no') + ' · S=1 ⇒ I_out = 0: ' + (b === 'نعم' ? 'yes' : 'no') + ' · 0 ≤ A ≤ 1: ' + (c === 'نعم' ? 'yes' : 'no') + '.'],
  [/^عناصر ناقصة: (.+)$/, 'Missing elements: $1'],
  [/^كل العناصر الأساسية موجودة وعددها (\d+)\.$/, 'All $1 core elements are present.'],
  [/^مقاسه الحالي (.+) بكسل\.$/, 'Current size $1 pixels.'],
  [/^التقارير والاستشهاد سيُنسبان إلى: (.+)\. لا تُنسب أي هوية تلقائياً\.$/, (m, who) => 'Reports and citations will be attributed to: ' + who.split('غير مُدخل').join('not entered') + '. No identity is assigned automatically.'],
  [/^هناك (\d+) خلل يمنع الفحص السليم — اصلحه أولاً من الأسفل\.$/, '$1 problem(s) prevent a sound check — fix them first, below.'],
  [/^المنصة تعمل، مع (\d+) ملاحظة غير حرجة تستحق الانتباه\.$/, 'The platform works, with $1 non-critical note(s) worth attention.'],
  [/^طيف مقاس: (.+) · (\d+) منحنى · (\d+) طول موجي$/, 'Measured spectrum: $1 · $2 curves · $3 wavelengths'],
  [/^طيف مقاس: (.+)$/, 'Measured spectrum: $1'],
  [/^(\d+) منحنى · (\d+) طول موجي$/, '$1 curves · $2 wavelengths']
];

const AR_CHAR = /[؀-ۿ]/;

export function t(text) {
  if (lang !== 'en' || typeof text !== 'string' || !AR_CHAR.test(text)) return text;
  const key = text.trim();
  const hit = EN.get(key);
  if (hit !== undefined) return text.replace(key, hit);
  for (let i = 0; i < PATTERNS.length; i += 1) {
    const p = PATTERNS[i];
    if (p[0].test(key)) return text.replace(key, key.replace(p[0], p[1]));
  }
  return text;
}

export function L(ar, en) {
  return lang === 'en' ? en : ar;
}

const ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
let busy = false;

function skip(node) {
  const el = node.nodeType === 1 ? node : node.parentElement;
  return !el || !!el.closest('script,style,textarea,[data-no-i18n]');
}

function translateText(node) {
  if (skip(node)) return;
  const v = node.nodeValue;
  if (!v || !AR_CHAR.test(v)) return;
  const n = t(v);
  if (n !== v) node.nodeValue = n;
}

function translateAttrs(el) {
  if (skip(el)) return;
  for (let i = 0; i < ATTRS.length; i += 1) {
    const v = el.getAttribute(ATTRS[i]);
    if (v && AR_CHAR.test(v)) {
      const n = t(v);
      if (n !== v) el.setAttribute(ATTRS[i], n);
    }
  }
}

export function translateTree(root) {
  if (lang !== 'en' || !root) return;
  busy = true;
  if (root.nodeType === 3) {
    translateText(root);
  } else {
    if (root.nodeType === 1) translateAttrs(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n = walker.nextNode();
    while (n) {
      if (n.nodeType === 3) translateText(n);
      else translateAttrs(n);
      n = walker.nextNode();
    }
  }
  busy = false;
}

function observe() {
  const mo = new MutationObserver(function (list) {
    if (busy) return;
    for (let i = 0; i < list.length; i += 1) {
      const m = list[i];
      if (m.type === 'characterData') translateTree(m.target);
      else if (m.type === 'attributes') translateTree(m.target.nodeType === 1 ? m.target : null);
      else for (let k = 0; k < m.addedNodes.length; k += 1) translateTree(m.addedNodes[k]);
    }
  });
  mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

export function setLang(next) {
  if (next !== 'ar' && next !== 'en') return;
  try {
    localStorage.setItem(LANG_KEY, next);
  } catch (e) {
    void e;
  }
  window.location.reload();
}

function mountToggle() {
  const btn = document.getElementById('btn-lang');
  if (!btn) return;
  btn.textContent = lang === 'en' ? 'العربية' : 'English';
  btn.setAttribute('lang', lang === 'en' ? 'ar' : 'en');
  btn.title = lang === 'en' ? 'التبديل إلى العربية' : 'Switch to English';
  btn.addEventListener('click', function () { setLang(lang === 'en' ? 'ar' : 'en'); });
}

function boot() {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  if (lang === 'en') {
    document.title = t(document.title);
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', t(meta.getAttribute('content')));
    translateTree(document.body);
    observe();
  }
  mountToggle();
  root.classList.remove('i18n-pending');
}

boot();
