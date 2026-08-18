import React, { useState, useEffect } from "react";
import { Brain, Save, Check, Stethoscope, ShieldAlert, FileText, Sparkles, RefreshCw } from "lucide-react";

export interface BrainConfig {
  channelName: string;
  channelNiche: string;
  contentCategories: string[];
  targetAudience: string;
  contentTone: string;
  writingStyle: string;
  preferredHookStyle: string;
  titleStyle: string;
  descriptionStyle: string;
  seoRules: string;
  medicalSafetyRules: string;
  wordsToAvoid: string[];
  preferredVideoFormats: string[];
  preferredVideoLength: string;
  shortsStrategy: string;
  longFormStrategy: string;
}

export const DEFAULT_BRAIN_CONFIG: BrainConfig = {
  channelName: "پرشین مدیکس (Persian Medics)",
  channelNiche: "آموزش پزشکی و دانستنی‌های سلامتی به زبان ساده و علمی برای مخاطبان فارسی‌زبان",
  contentCategories: [
    "سلامت عمومی و خودمراقبتی",
    "بیماری‌های شایع و پیشگیری",
    "تغذیه، رژیم غذایی و لاغری ایمن",
    "پوست، مو و زیبایی طبیعی",
    "گوارش، کبد چرب و دیابت",
    "سلامت قلب و عروق و فشار خون"
  ],
  targetAudience: "مخاطبان فارسی‌زبان در سراسر جهان که به دنبال اطلاعات پزشکی معتبر، علمی، دقیق و در عین حال ساده و کاربردی هستند. این مخاطبان برای تخصص و مدارک علمی ارزش قائل بوده و از شبه‌علم گریزانند.",
  contentTone: "آموزشی، صمیمی، دلسوزانه، علمی، معتبر و بدون مبالغه یا ایجاد ترس و وحشت نابجا در بیمار",
  writingStyle: "روان و بدون اصطلاحات پیچیده انگلیسی بدون ترجمه، سازمان‌دهی شده با تمایز واضح اصطلاحات، استفاده از کلمات ترغیب‌کننده اما کاملاً ایمن و علمی",
  preferredHookStyle: "شروع با یک سؤال کنجکاوی‌برانگیز یا اصلاح یک باور غلط پزشکی رایج که بلافاصله به مخاطب راه‌حل ایمن را نشان می‌دهد.",
  titleStyle: "جذاب و کنجکاوی‌برانگیز، حل‌کننده یک مشکل جدی، واضح و فاقد کلیک‌بیت‌های گمراه‌کننده، ترسناک یا دروغین",
  descriptionStyle: "بخش‌بندی شده و بسیار تمیز، شامل خلاصه موضوع، زمان‌بندی (چپترها)، مراجع علمی معتبر، و بیانیه سلب مسئولیت پزشکی رسمی در انتهای متن",
  seoRules: "چیدمان کلمات کلیدی اصلی در ۳ خط اول توضیحات و ابتدای عنوان، استفاده از عبارات جستجوی متداول کاربران در تگ‌ها، تکرار طبیعی کلمات کلیدی در طول متن بدون زیاده‌روی.",
  medicalSafetyRules: "انطباق کامل با سیاست‌های بهداشتی یوتیوب (YouTube Health Policies). عدم ادعای درمان قطعی بیماری‌های لاعلاج یا مزمن با روش‌های خانگی، ارائه هشدارهای لازم برای مراجعه به پزشک متخصص، عدم تجویز مستقیم دارو در محتوا.",
  wordsToAvoid: [
    "معجزه صد در صدی",
    "درمان قطعی سرطان",
    "راز پنهان پزشکان",
    "هرگز این را نخورید (ترس‌پراکنی)",
    "سم مهلک",
    "درمان در خانه بدون نیاز به پزشک"
  ],
  preferredVideoFormats: [
    "ویدیوهای توضیحی و کالبدشکافی بیماری‌ها",
    "بررسی و موشکافی شایعات سلامتی فضای مجازی",
    "بررسی رژیم‌ها و عادات غذایی از دیدگاه علمی",
    "پاسخ مستقیم به پرسش‌های رایج کاربران کامنت‌ها"
  ],
  preferredVideoLength: "۸ الی ۱۵ دقیقه برای ویدیوهای طولانی",
  shortsStrategy: "جذب مخاطب در ۳ ثانیه اول (قلاب طلایی)، پاسخ به یک سوال پرتکرار یا ارائه یک نکته کاربردی در کمتر از ۵۰ ثانیه با تکیه بر زیرنویس خوانا و افکت‌های بصری جذاب",
  longFormStrategy: "ایجاد مقدمه تعاملی و پرانرژی، بخش‌بندی ویدیو به چپترهای مشخص برای تجربه کاربری بالا، دعوت به سابسکرایب به عنوان 'حمایت از گسترش آگاهی سلامت عمومی'"
};

interface BrainViewProps {
  onSave?: (config: BrainConfig) => void;
}

export const BrainView: React.FC<BrainViewProps> = ({ onSave }) => {
  const [config, setConfig] = useState<BrainConfig>(() => {
    const saved = localStorage.getItem("pm_brain_config");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse brain config", e);
      }
    }
    return DEFAULT_BRAIN_CONFIG;
  });

  const [isSaved, setIsSaved] = useState(false);
  const [newWord, setNewWord] = useState("");
  const [newCategory, setNewCategory] = useState("");

  const handleSave = () => {
    localStorage.setItem("pm_brain_config", JSON.stringify(config));
    setIsSaved(true);
    if (onSave) onSave(config);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handleReset = () => {
    if (window.confirm("آیا مایلید تمام تنظیمات مغز هوشمند کانال را به مقادیر پیش‌فرض بازگردانید؟")) {
      setConfig(DEFAULT_BRAIN_CONFIG);
      localStorage.setItem("pm_brain_config", JSON.stringify(DEFAULT_BRAIN_CONFIG));
      if (onSave) onSave(DEFAULT_BRAIN_CONFIG);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    }
  };

  const addWord = () => {
    if (newWord.trim() && !config.wordsToAvoid.includes(newWord.trim())) {
      setConfig(prev => ({
        ...prev,
        wordsToAvoid: [...prev.wordsToAvoid, newWord.trim()]
      }));
      setNewWord("");
    }
  };

  const removeWord = (word: string) => {
    setConfig(prev => ({
      ...prev,
      wordsToAvoid: prev.wordsToAvoid.filter(w => w !== word)
    }));
  };

  const addCategory = () => {
    if (newCategory.trim() && !config.contentCategories.includes(newCategory.trim())) {
      setConfig(prev => ({
        ...prev,
        contentCategories: [...prev.contentCategories, newCategory.trim()]
      }));
      setNewCategory("");
    }
  };

  const removeCategory = (cat: string) => {
    setConfig(prev => ({
      ...prev,
      contentCategories: prev.contentCategories.filter(c => c !== cat)
    }));
  };

  return (
    <div className="space-y-6" id="brain-config-component">
      {/* Header Banner */}
      <div className="bg-gradient-to-l from-slate-900 via-slate-900/90 to-rose-950/20 rounded-2xl border border-slate-800/80 p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-32 h-32 bg-rose-500/5 rounded-full blur-2xl pointer-events-none"></div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500">
              <Brain className="h-6 w-6 animate-pulse" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-white">مغز هوشمند پرشین مدیکس (Persian Medics AI Brain)</h3>
              <p className="text-xs text-slate-400 mt-1">هسته مرکزی فرمان‌ها، لحن نگارش، قوانین سئو و فیلترهای ارزیابی پزشکی کانال</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              className="px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl border border-slate-800 transition flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>بازنشانی به پیش‌فرض</span>
            </button>
            <button
              onClick={handleSave}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-lg ${
                isSaved 
                  ? "bg-emerald-600 text-white shadow-emerald-950/20" 
                  : "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/20"
              }`}
            >
              {isSaved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              <span>{isSaved ? "ذخیره شد!" : "ذخیره تغییرات"}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Basic Brand Configuration */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <h4 className="font-bold text-sm text-slate-200 flex items-center gap-2 pb-2 border-b border-slate-800">
            <Stethoscope className="h-4 w-4 text-rose-500" />
            <span>هویت و جهت‌گیری محتوایی کانال</span>
          </h4>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">نام کانال یوتیوب:</label>
              <input
                type="text"
                value={config.channelName}
                onChange={(e) => setConfig(prev => ({ ...prev, channelName: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">نیچ (Niche) و رسالت کانال:</label>
              <textarea
                rows={2}
                value={config.channelNiche}
                onChange={(e) => setConfig(prev => ({ ...prev, channelNiche: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 transition resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">مخاطبین هدف و پرسونای مخاطب:</label>
              <textarea
                rows={3}
                value={config.targetAudience}
                onChange={(e) => setConfig(prev => ({ ...prev, targetAudience: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 transition resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">دسته‌بندی‌های محتوایی پرشین مدیکس:</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {config.contentCategories.map((cat, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1 text-[10px] bg-slate-950 border border-slate-800 text-slate-300 px-2 py-1 rounded-lg">
                    <span>{cat}</span>
                    <button type="button" onClick={() => removeCategory(cat)} className="text-slate-500 hover:text-rose-400">×</button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="دسته‌بندی جدید..."
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCategory())}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addCategory}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs transition"
                >
                  افزودن
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Brand Copywriting & Writing Tone */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <h4 className="font-bold text-sm text-slate-200 flex items-center gap-2 pb-2 border-b border-slate-800">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <span>لحن نگارش و اصول متنی هوش مصنوعی</span>
          </h4>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">لحن عمومی کانال:</label>
              <input
                type="text"
                value={config.contentTone}
                onChange={(e) => setConfig(prev => ({ ...prev, contentTone: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">استایل و شیوه قلم متنی:</label>
              <input
                type="text"
                value={config.writingStyle}
                onChange={(e) => setConfig(prev => ({ ...prev, writingStyle: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">استایل ترجیحی قلاب (Hook):</label>
              <input
                type="text"
                value={config.preferredHookStyle}
                onChange={(e) => setConfig(prev => ({ ...prev, preferredHookStyle: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">قوانین تولید عنوان (Titles):</label>
              <input
                type="text"
                value={config.titleStyle}
                onChange={(e) => setConfig(prev => ({ ...prev, titleStyle: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">قوانین نگارش توضیحات (Description):</label>
              <input
                type="text"
                value={config.descriptionStyle}
                onChange={(e) => setConfig(prev => ({ ...prev, descriptionStyle: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 transition"
              />
            </div>
          </div>
        </div>

        {/* Medical Safety Rules & Word Filter */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <h4 className="font-bold text-sm text-slate-200 flex items-center gap-2 pb-2 border-b border-slate-800">
            <ShieldAlert className="h-4 w-4 text-red-500" />
            <span>قوانین ایمنی پزشکی و واژه‌های فیلتر شده (پزشکی مسولانه)</span>
          </h4>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">ملاحظات و قوانین خط‌قرمزهای یوتیوب سلامت:</label>
              <textarea
                rows={3}
                value={config.medicalSafetyRules}
                onChange={(e) => setConfig(prev => ({ ...prev, medicalSafetyRules: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 transition resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">کلمات ممنوعه و ادعاهای مبالغه‌آمیز (باید توسط هوش مصنوعی رد شوند):</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {config.wordsToAvoid.map((word, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1 text-[10px] bg-red-950/30 border border-red-900/30 text-red-300 px-2 py-1 rounded-lg">
                    <span>{word}</span>
                    <button type="button" onClick={() => removeWord(word)} className="text-red-500 hover:text-red-400">×</button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="کلمه یا عبارت ممنوعه جدید..."
                  value={newWord}
                  onChange={(e) => setNewWord(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addWord())}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-red-500"
                />
                <button
                  type="button"
                  onClick={addWord}
                  className="px-3 py-1.5 bg-red-900/30 border border-red-800/40 hover:bg-red-900/50 text-red-200 rounded-xl text-xs transition"
                >
                  افزودن
                </button>
              </div>
              <p className="text-[10px] text-slate-500 leading-normal mt-1.5">
                هوش مصنوعی پرشین مدیکس در زمان آنالیز ویدیوها، استفاده از این کلمات را به عنوان ریسک‌های کلیک‌بیت مبالغه‌آمیز شناسایی کرده و نمره نهایی ویدیو را کاهش می‌دهد.
              </p>
            </div>
          </div>
        </div>

        {/* SEO Rules & Video Formats */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <h4 className="font-bold text-sm text-slate-200 flex items-center gap-2 pb-2 border-b border-slate-800">
            <FileText className="h-4 w-4 text-sky-500" />
            <span>دستورالعمل‌های بهینه‌سازی الگوریتم و قالب‌ها</span>
          </h4>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">قوانین بهینه‌سازی سئو (SEO Rules):</label>
              <textarea
                rows={2}
                value={config.seoRules}
                onChange={(e) => setConfig(prev => ({ ...prev, seoRules: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 transition resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">استراتژی و قلاب ویدیوهای کوتاه شورتز (Shorts):</label>
              <textarea
                rows={2}
                value={config.shortsStrategy}
                onChange={(e) => setConfig(prev => ({ ...prev, shortsStrategy: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 transition resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">استراتژی نگهداری مخاطب در ویدیوهای بلند (Long-form):</label>
              <textarea
                rows={2}
                value={config.longFormStrategy}
                onChange={(e) => setConfig(prev => ({ ...prev, longFormStrategy: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 transition resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">طول زمان مطلوب ویدیوها:</label>
                <input
                  type="text"
                  value={config.preferredVideoLength}
                  onChange={(e) => setConfig(prev => ({ ...prev, preferredVideoLength: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-white focus:outline-none transition"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Save Button Sticky/Footer style */}
      <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between">
        <p className="text-[11px] text-slate-500">
          تغییرات فوق بلافاصله در پرامپت‌های تولید محتوای سئو و آنالیزور اعمال می‌شوند.
        </p>
        <button
          onClick={handleSave}
          className={`px-6 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-lg ${
            isSaved 
              ? "bg-emerald-600 text-white shadow-emerald-950/20" 
              : "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/20"
          }`}
        >
          {isSaved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          <span>{isSaved ? "مغز با موفقیت بروزرسانی شد" : "ذخیره نهایی مغز هوشمند کانال"}</span>
        </button>
      </div>
    </div>
  );
};
