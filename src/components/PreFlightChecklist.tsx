import React, { useState, useEffect } from "react";
import { 
  CheckCircle2, 
  Circle, 
  ListChecks, 
  Plus, 
  Trash2, 
  RotateCcw, 
  Sparkles, 
  ShieldCheck, 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  Filter,
  Info,
  CheckSquare,
  Square
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export interface ChecklistItem {
  id: string;
  category: "seo" | "studio" | "safety" | "custom";
  title: string;
  description: string;
  isRequired: boolean;
  checked: boolean;
}

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  {
    id: "chk-title-keyword",
    category: "seo",
    title: "تراکم و قرارگیری کلمه کلیدی اصلی در عنوان",
    description: "مطمئن شوید کلمه کلیدی هدف در ۳۰ کاراکتر اول عنوان قرار دارد و جذابیت کلیک (CTR) بالا دارد.",
    isRequired: true,
    checked: false,
  },
  {
    id: "chk-desc-hook",
    category: "seo",
    title: "قرارگیری کلمه کلیدی در ۲ سطر اول توضیحات",
    description: "خطوط اولیه توضیحات در نتایج جستجوی یوتیوب نمایش داده می‌شوند و باید شامل عبارات اصلی باشند.",
    isRequired: true,
    checked: false,
  },
  {
    id: "chk-tags-limit",
    category: "seo",
    title: "بررسی طول و استاندارد برچسب‌ها (کمتر از ۵۰۰ کاراکتر)",
    description: "تگ‌ها باید ترکیب عبارات تک‌کلمه‌ای و چندکلمه‌ای باشند و از کاراکترهای غیرمجاز پاک‌سازی شده باشند.",
    isRequired: true,
    checked: false,
  },
  {
    id: "chk-hashtags",
    category: "seo",
    title: "درج ۳ الی ۵ هشتگ اصلی در انتهای توضیحات",
    description: "هشتگ‌های کلیدی (مانند #پزشکی #سلامت) باعث دسته‌بندی بهتر ویدیو در پیشنهادات یوتیوب می‌شوند.",
    isRequired: false,
    checked: false,
  },
  {
    id: "chk-endscreen",
    category: "studio",
    title: "تنظیم صفحه پایان (End Screen)",
    description: "افزودن حداقل یک ویدیوی پیشنهادی مرتبط و دکمه سابسکرایب در ۲۰ ثانیه پایانی ویدیو.",
    isRequired: true,
    checked: false,
  },
  {
    id: "chk-infocards",
    category: "studio",
    title: "افزودن کارت‌های تعاملی (Info Cards)",
    description: "قرار دادن ۱ الی ۳ کارت تعاملی در دقایقی که به سایر ویدیوها یا لیست‌های پخش ارجاع داده می‌شود.",
    isRequired: false,
    checked: false,
  },
  {
    id: "chk-language-sub",
    category: "studio",
    title: "تنظیم زبان ویدیو (فارسی) و بارگذاری زیرنویس",
    description: "زبان اصلی روی Persian تنظیم شده و فایل زیرنویس یا توضیحات زمانی (CC) فعال شده است.",
    isRequired: true,
    checked: false,
  },
  {
    id: "chk-made-for-kids",
    category: "studio",
    title: "تعیین دقیق رده‌سنی (Not Made for Kids)",
    description: "تنظیم گزینه عدم ساخت برای کودکان جهت فعال بودن کامنت‌ها و نوتیفیکیشن زنگوله.",
    isRequired: true,
    checked: false,
  },
  {
    id: "chk-thumbnail",
    category: "safety",
    title: "کاور / تامبنیل اختصاصی با کنتراست بالا (1080p)",
    description: "تصویر باکیفیت، متن درشت و خوانا در صفحه موبایل بدون شلوغی بصری زیاد.",
    isRequired: true,
    checked: false,
  },
  {
    id: "chk-medical-disclaimer",
    category: "safety",
    title: "درج سلب مسئولیت پزشکی (Medical Disclaimer)",
    description: "تضمین وجود متن عدم جایگزینی توصیه پزشک در ابتدای دیسکریپشن طبق ممیزی پرشین مدیکس.",
    isRequired: true,
    checked: false,
  },
  {
    id: "chk-no-exaggeration",
    category: "safety",
    title: "عدم استفاده از ادعاهای مبالغه‌آمیز علمی («معجزه» / «درمان قطعی»)",
    description: "حذف عباراتی که می‌تواند منجر به جریمه الگوریتم ممیزی سلامت یوتیوب شود.",
    isRequired: true,
    checked: false,
  },
  {
    id: "chk-timestamps",
    category: "seo",
    title: "فصل‌بندی دقیق ویدیو (Timestamps شروع از 00:00)",
    description: "زمان‌بندی فصل‌ها باید با 00:00 شروع شود و حداقل ۳ فصل با طول بیش از ۱۰ ثانیه داشته باشد.",
    isRequired: false,
    checked: false,
  }
];

interface PreFlightChecklistProps {
  videoId?: string | null;
  onChecklistStatusChange?: (isComplete: boolean, completedCount: number, totalCount: number) => void;
  compactMode?: boolean;
}

export const PreFlightChecklist: React.FC<PreFlightChecklistProps> = ({
  videoId,
  onChecklistStatusChange,
  compactMode = false
}) => {
  const storageKey = videoId ? `preflight_checklist_${videoId}` : "preflight_checklist_default";

  const [items, setItems] = useState<ChecklistItem[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error("Failed to load preflight checklist from storage", e);
    }
    return DEFAULT_CHECKLIST;
  });

  const [activeCategory, setActiveCategory] = useState<"all" | "seo" | "studio" | "safety">("all");
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [isCollapsed, setIsCollapsed] = useState(compactMode);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch (e) {
      console.error("Failed to save preflight checklist", e);
    }

    const completed = items.filter(i => i.checked).length;
    const total = items.length;
    const isAllRequiredDone = items.filter(i => i.isRequired).every(i => i.checked);
    if (onChecklistStatusChange) {
      onChecklistStatusChange(isAllRequiredDone && completed === total, completed, total);
    }
  }, [items, storageKey, onChecklistStatusChange]);

  const toggleCheck = (id: string) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, checked: !item.checked } : item));
  };

  const handleCheckAll = () => {
    setItems(prev => prev.map(item => ({ ...item, checked: true })));
  };

  const handleUncheckAll = () => {
    setItems(prev => prev.map(item => ({ ...item, checked: false })));
  };

  const handleResetDefaults = () => {
    if (window.confirm("آیا از بازنشانی چک‌لیست به حالت پیش‌فرض اطمینان دارید؟")) {
      setItems(DEFAULT_CHECKLIST);
    }
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const newItem: ChecklistItem = {
      id: `chk-custom-${Date.now()}`,
      category: "custom",
      title: newTitle.trim(),
      description: newDesc.trim() || "آیتم سفارشی استانداردهای اختصاصی کانال",
      isRequired: false,
      checked: true,
    };
    setItems(prev => [...prev, newItem]);
    setNewTitle("");
    setNewDesc("");
    setShowAddCustom(false);
  };

  const handleDeleteItem = (id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
  };

  // Calculations
  const totalCount = items.length;
  const completedCount = items.filter(i => i.checked).length;
  const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  
  const requiredCount = items.filter(i => i.isRequired).length;
  const completedRequiredCount = items.filter(i => i.isRequired && i.checked).length;
  const isAllRequiredDone = requiredCount === completedRequiredCount;

  const filteredItems = items.filter(item => {
    if (activeCategory === "all") return true;
    if (activeCategory === "custom") return item.category === "custom";
    return item.category === activeCategory;
  });

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-xl text-right">
      {/* Header Bar */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-900 to-rose-950/30 border-b border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl border ${
            percentage === 100 
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" 
              : "bg-rose-500/10 border-rose-500/30 text-rose-400"
          }`}>
            <ListChecks className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm sm:text-base text-white">
                چک‌لیست قبل از پرواز سئو (Pre-Flight SEO Checklist)
              </h3>
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black border ${
                percentage === 100 
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" 
                  : "bg-amber-500/20 text-amber-300 border-amber-500/30"
              }`}>
                {percentage === 100 ? "۱۰۰٪ آماده انتشار" : `${completedCount} از ${totalCount} مورد`}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              کنترل کامل استانداردهای فنی، سئو و ایمنی قبل از ارسال نهایی به کانال یوتیوب
            </p>
          </div>
        </div>

        {/* Progress gauge & action */}
        <div className="flex items-center gap-3 self-end sm:self-auto">
          <div className="text-left">
            <div className="text-[10px] text-slate-400 font-bold">میزان انطباق با استانداردها</div>
            <div className={`font-mono font-black text-lg ${
              percentage === 100 ? "text-emerald-400" : percentage >= 70 ? "text-amber-400" : "text-rose-400"
            }`}>
              {percentage}%
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg border border-slate-800 transition cursor-pointer"
            title={isCollapsed ? "باز کردن چک‌لیست" : "بستن چک‌لیست"}
          >
            {isCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-900 h-1.5 overflow-hidden">
        <motion.div
          className={`h-full transition-all duration-500 ${
            percentage === 100 
              ? "bg-emerald-500" 
              : percentage >= 70 
                ? "bg-amber-500" 
                : "bg-rose-500"
          }`}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
        />
      </div>

      {/* Main Content Area */}
      {!isCollapsed && (
        <div className="p-4 sm:p-5 space-y-4">
          {/* Controls & Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-900">
            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setActiveCategory("all")}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  activeCategory === "all"
                    ? "bg-rose-600 text-white shadow"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                همه ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory("seo")}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  activeCategory === "seo"
                    ? "bg-rose-600 text-white shadow"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                سئو و کلمات کلیدی ({items.filter(i => i.category === "seo").length})
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory("studio")}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  activeCategory === "studio"
                    ? "bg-rose-600 text-white shadow"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                یوتیوب استودیو ({items.filter(i => i.category === "studio").length})
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory("safety")}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  activeCategory === "safety"
                    ? "bg-rose-600 text-white shadow"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                ایمنی و ممیزی ({items.filter(i => i.category === "safety").length})
              </button>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 text-[10px]">
              <button
                type="button"
                onClick={handleCheckAll}
                className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-emerald-400 rounded-lg border border-slate-800 font-bold transition cursor-pointer flex items-center gap-1"
              >
                <CheckSquare className="h-3.5 w-3.5" />
                <span>تیک همه</span>
              </button>

              <button
                type="button"
                onClick={handleUncheckAll}
                className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 rounded-lg border border-slate-800 font-bold transition cursor-pointer flex items-center gap-1"
              >
                <Square className="h-3.5 w-3.5" />
                <span>حذف تیک‌ها</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAddCustom(!showAddCustom)}
                className="px-2.5 py-1.5 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 rounded-lg border border-rose-500/30 font-bold transition cursor-pointer flex items-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>آیتم جدید</span>
              </button>

              <button
                type="button"
                onClick={handleResetDefaults}
                className="p-1.5 text-slate-500 hover:text-slate-300 transition cursor-pointer"
                title="بازنشانی چک‌لیست"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Add Custom Item Modal / Form */}
          <AnimatePresence>
            {showAddCustom && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleAddCustomItem}
                className="p-3.5 bg-slate-900/90 rounded-xl border border-rose-500/30 space-y-3"
              >
                <div className="text-xs font-bold text-rose-400">افزودن آیتم جدید به چک‌لیست پرواز:</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="عنوان معیار (مثلاً: اضافه کردن واترمارک کانال)"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
                  />
                  <input
                    type="text"
                    placeholder="توضیح کوتاه اختیاری..."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddCustom(false)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold transition cursor-pointer"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                  >
                    افزودن آیتم
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Checklist Items List */}
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => toggleCheck(item.id)}
                className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                  item.checked
                    ? "bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/40"
                    : "bg-slate-900/40 border-slate-800 hover:border-slate-700"
                }`}
              >
                {/* Checkbox Icon */}
                <div className="pt-0.5 shrink-0">
                  {item.checked ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400 fill-emerald-500/20" />
                  ) : (
                    <Circle className="h-5 w-5 text-slate-600 hover:text-slate-400" />
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold ${
                        item.checked ? "text-slate-200 line-through opacity-80" : "text-white"
                      }`}>
                        {item.title}
                      </span>
                      {item.isRequired && (
                        <span className="px-1.5 py-0.2 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded text-[8px] font-black">
                          الزامی
                        </span>
                      )}
                      <span className={`px-1.5 py-0.2 rounded text-[8px] font-bold ${
                        item.category === "seo"
                          ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                          : item.category === "studio"
                            ? "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                            : item.category === "safety"
                              ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                              : "bg-slate-800 text-slate-400"
                      }`}>
                        {item.category === "seo" ? "سئو" : item.category === "studio" ? "استودیو" : item.category === "safety" ? "ایمنی" : "سفارشی"}
                      </span>
                    </div>

                    {item.category === "custom" && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteItem(item.id);
                        }}
                        className="p-1 text-slate-600 hover:text-rose-400 transition"
                        title="حذف این آیتم"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}

            {filteredItems.length === 0 && (
              <div className="text-center py-8 text-slate-500 text-xs font-bold">
                هیچ آیتمی در این دسته‌بندی یافت نشد.
              </div>
            )}
          </div>

          {/* Footer Status Summary */}
          <div className="p-3.5 bg-slate-900/60 rounded-xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px]">
            <div className="flex items-center gap-2 text-slate-300">
              {percentage === 100 ? (
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              )}
              <span>
                {percentage === 100
                  ? "تمام موارد چک‌لیست قبل از پرواز با موفقیت تایید شدند. محتوا آماده انتشار کامل در کانال است."
                  : isAllRequiredDone
                    ? "موارد الزامی تایید شده‌اند. جهت حصول بهترین بازخورد، سایر موارد توصیه شده را نیز بررسی فرمایید."
                    : `توجه: هنوز ${requiredCount - completedRequiredCount} مورد الزامی تیک نخورده است.`}
              </span>
            </div>

            <div className="text-slate-400 font-mono text-[10px] shrink-0">
              {completedCount} / {totalCount} تایید شده
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
