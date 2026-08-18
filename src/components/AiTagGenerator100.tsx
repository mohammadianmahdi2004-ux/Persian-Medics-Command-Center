import React, { useState } from "react";
import { Sparkles, Search, Check, Copy, Plus, Filter, Flame, Zap, ShieldCheck, RefreshCw } from "lucide-react";
import { RankedTagItem } from "../types";

interface AiTagGenerator100Props {
  videoTopic: string;
  title?: string;
  description?: string;
  keywords?: string;
  selectedModel?: string;
  activeTags: string[];
  onAddTag: (tag: string) => void;
  onRemoveTag?: (tag: string) => void;
  onAddMultipleTags?: (tags: string[]) => void;
}

export const AiTagGenerator100: React.FC<AiTagGenerator100Props> = ({
  videoTopic,
  title,
  description,
  keywords,
  selectedModel = "gemini-3.7-flash",
  activeTags,
  onAddTag,
  onRemoveTag,
  onAddMultipleTags,
}) => {
  const [tagsList, setTagsList] = useState<RankedTagItem[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("همه");
  const [copiedAll, setCopiedAll] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Character calculation helper
  const calculateTotalLength = (tags: string[]) => {
    return tags.reduce((acc, tag) => {
      let len = tag.length;
      if (tag.includes(" ")) len += 2; // Quotes for multi-word tags in YouTube API
      return acc + len + 1; // comma separator
    }, 0);
  };

  const currentLength = calculateTotalLength(activeTags);

  const handleGenerateTags = async () => {
    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const response = await fetch("/api/generate-100-tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoTopic,
          title,
          description,
          keywords,
          model: selectedModel,
        }),
      });

      if (!response.ok) {
        throw new Error("خطا در دریافت تگ‌های ۱۰۰ تایی از هوش مصنوعی");
      }

      const data = await response.json();
      if (data.tags && Array.isArray(data.tags)) {
        setTagsList(data.tags);
      } else {
        throw new Error("فرمت تگ‌های دریافتی نامعتبر است.");
      }
    } catch (err: any) {
      console.error("100 Tags generation failed:", err);
      setErrorMsg(err.message || "خطایی در تولید ۱۰۰ تگ رخ داد.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Filter tags by search and category
  const filteredTags = tagsList.filter((item) => {
    const matchesSearch = item.tag.toLowerCase().includes(searchQuery.toLowerCase());
    if (selectedCategory === "همه") return matchesSearch;
    if (selectedCategory === "۱۰ تگ برتر") return matchesSearch && item.rank <= 10;
    return matchesSearch && item.category === selectedCategory;
  });

  const isTagAdded = (tagText: string) => {
    const norm = tagText.trim().toLowerCase();
    return activeTags.some((t) => t.trim().toLowerCase() === norm);
  };

  const handleAddTop10 = () => {
    const top10Unadded = tagsList
      .slice(0, 10)
      .map((t) => t.tag)
      .filter((t) => !isTagAdded(t));

    if (top10Unadded.length === 0) return;

    if (onAddMultipleTags) {
      onAddMultipleTags(top10Unadded);
    } else {
      top10Unadded.forEach((t) => onAddTag(t));
    }
  };

  const handleCopyAll = () => {
    if (tagsList.length === 0) return;
    const allText = tagsList.map((t) => t.tag).join(", ");
    navigator.clipboard.writeText(allText);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const categories = [
    "همه",
    "۱۰ تگ برتر",
    "کلمه اصلی",
    "عبارت کلیدی",
    "سوالات کاربران",
    "درمان و علائم",
    "تخصصی پزشکی",
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 space-y-6 shadow-xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/20">
              <Sparkles className="h-5 w-5" />
            </span>
            <h3 className="font-extrabold text-base text-white flex items-center gap-2">
              <span>لیست ۱۰۰ تگ طلایی هوشمند</span>
              <span className="text-[10px] px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full font-mono">
                SEO Power AI
              </span>
            </h3>
          </div>
          <p className="text-xs text-slate-400">
            تحلیل هوشمند ۱۰۰ عبارت کلیدی و تگ پرجستجوی یوتیوب، رتبه‌بندی شده بر اساس قدرت سئو و محبوبیت سرچ
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateTags}
          disabled={isGenerating}
          className="px-4 py-2.5 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-rose-600/20 transition flex items-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>در حال آنالیز و استخراج ۱۰۰ تگ...</span>
            </>
          ) : (
            <>
              <Zap className="h-4 w-4 text-amber-300" />
              <span>{tagsList.length > 0 ? "بازنویسی و دریافت ۱۰۰ تگ تازه" : "تولید ۱۰۰ تگ سئو با هوش مصنوعی"}</span>
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs">
          {errorMsg}
        </div>
      )}

      {/* Initial Empty State */}
      {tagsList.length === 0 && !isGenerating && (
        <div className="text-center py-10 px-4 bg-slate-950 rounded-2xl border border-dashed border-slate-800 space-y-3">
          <div className="inline-flex p-3 bg-slate-900 rounded-full text-slate-500">
            <Sparkles className="h-8 w-8 text-rose-500/60" />
          </div>
          <h4 className="text-sm font-bold text-slate-300">
            هنوز ۱۰۰ تگ هوشمند تولید نشده است
          </h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            روی دکمه بالا کلیک کنید تا هوش مصنوعی ۱۰۰ کلمه کلیدی و برچسب طلایی یوتیوب را بر اساس موضوع ویدیو استخراج و رتبه‌بندی کند.
          </p>
          <button
            type="button"
            onClick={handleGenerateTags}
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl transition cursor-pointer inline-flex items-center gap-1.5"
          >
            <Sparkles className="h-4 w-4" />
            <span>شروع تولید ۱۰۰ تگ سئو</span>
          </button>
        </div>
      )}

      {/* Generated Tags Content */}
      {tagsList.length > 0 && (
        <div className="space-y-4">
          {/* Action & Stats Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center gap-3">
              <span className="text-slate-400">
                تعداد کل تگ‌های استخراج شده: <strong className="text-amber-400 font-mono">100</strong>
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400">
                انتخاب شده در ویدیو: <strong className="text-emerald-400 font-mono">{activeTags.length}</strong>
              </span>
              <span className="text-slate-600">|</span>
              <span className={`font-mono font-bold ${currentLength > 500 ? "text-rose-400" : "text-slate-400"}`}>
                طول کاراکتر: {currentLength}/500
              </span>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                onClick={handleAddTop10}
                className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg font-bold text-[11px] transition flex items-center gap-1 cursor-pointer"
              >
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                <span>افزودن ۱۰ تگ برتر 🔥</span>
              </button>

              <button
                type="button"
                onClick={handleCopyAll}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
              >
                {copiedAll ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-slate-400" />}
                <span>{copiedAll ? "کپی شد" : "کپی همه ۱۰۰ تگ"}</span>
              </button>
            </div>
          </div>

          {/* Search & Categories Bar */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
              <Search className="h-4 w-4 text-slate-500 shrink-0" />
              <input
                type="text"
                placeholder="جستجو در بین ۱۰۰ تگ..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent text-xs text-white placeholder-slate-500 w-full focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-slate-500 hover:text-slate-300 text-xs font-bold px-1"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
              <span className="text-slate-500 text-[11px] font-bold pl-1 flex items-center gap-1 shrink-0">
                <Filter className="h-3 w-3" />
                دسته:
              </span>
              {categories.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition shrink-0 cursor-pointer ${
                      isActive
                        ? "bg-rose-600 text-white shadow-sm"
                        : "bg-slate-950 hover:bg-slate-800 text-slate-400 border border-slate-800"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tags List Container */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[460px] overflow-y-auto p-1 pr-2 custom-scrollbar">
            {filteredTags.map((item) => {
              const added = isTagAdded(item.tag);
              const isTop3 = item.rank <= 3;
              const isTop10 = item.rank <= 10;

              return (
                <div
                  key={item.rank}
                  className={`p-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                    added
                      ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-300"
                      : isTop3
                      ? "bg-gradient-to-r from-amber-500/10 to-rose-500/10 border-amber-500/30 text-slate-200"
                      : "bg-slate-950/80 border-slate-800/80 hover:border-slate-700 text-slate-300"
                  }`}
                >
                  {/* Left Info: Rank + Tag Text + Power Score */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[9px] font-black font-mono px-1.5 py-0.5 rounded shrink-0 ${
                          isTop3
                            ? "bg-amber-500 text-slate-950 font-extrabold"
                            : isTop10
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        #{item.rank}
                      </span>
                      <span className="font-bold text-xs truncate text-white" title={item.tag}>
                        {item.tag}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[9px] text-slate-400">
                      <span className="text-amber-400 font-mono font-bold">
                        قدرت: {item.powerScore}٪
                      </span>
                      <span className="text-slate-600">•</span>
                      <span className="text-slate-400">{item.searchVolume}</span>
                      <span className="text-slate-600">•</span>
                      <span className="text-slate-500">{item.category}</span>
                    </div>
                  </div>

                  {/* Add / Added Button */}
                  <button
                    type="button"
                    onClick={() => {
                      if (added) {
                        if (onRemoveTag) onRemoveTag(item.tag);
                      } else {
                        onAddTag(item.tag);
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition flex items-center gap-1 shrink-0 cursor-pointer ${
                      added
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30"
                        : "bg-rose-600 hover:bg-rose-500 text-white shadow-sm"
                    }`}
                  >
                    {added ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span>اضافه شد</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3 w-3" />
                        <span>افزودن</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}

            {filteredTags.length === 0 && (
              <div className="col-span-full py-8 text-center text-xs text-slate-500">
                هیچ تگی بر اساس عبارت جستجوی وارد شده پیدا نشد.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
