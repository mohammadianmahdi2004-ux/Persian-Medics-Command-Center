import React, { useState, useEffect } from "react";
import { 
  MessageSquare, 
  Sparkles, 
  Send, 
  Check, 
  Copy, 
  ShieldAlert, 
  BookOpen, 
  Heart, 
  Lightbulb, 
  AlertCircle, 
  RefreshCw, 
  Trash2, 
  CheckCircle2, 
  Stethoscope, 
  Zap, 
  History,
  Bot
} from "lucide-react";
import { CommentReplyResponse, SavedCommentInteraction } from "../types";
import { BatchCommentResponder } from "./BatchCommentResponder";

interface CommentAdminViewProps {
  currentVideoTopic?: string;
  selectedModel?: string;
  onAddTokens?: (tokens: number) => void;
}

const PRESET_COMMENTS = [
  {
    type: "appreciation",
    label: "تشکر و قدردانی",
    icon: Heart,
    topic: "آموزش احیای قلبی ریوی (CPR) بزرگسالان",
    comment: "سلام و خسته نباشید خدمت تیم فوق‌العاده پرشین مدیکس. ویدیوی سی‌پی‌آر بی‌نهایت کاربردی و دقیق بود، واقعا دست مریزاد به همه شما کادر درمان عزیز 💙"
  },
  {
    type: "educational_question",
    label: "سوال علمی و آموزشی",
    icon: BookOpen,
    topic: "تفسیر نوار قلب و آریتمی‌های قلبی",
    comment: "استاد در بلوک قلبی درجه دو نوع موبیتز ۲، چرا فاصله PR ثابت میمونه ولی افت QRS اتفاق میفته؟ مکانیزم دقیقش چیه؟"
  },
  {
    type: "medical_consultation",
    label: "مشاوره پزشکی شخصی",
    icon: ShieldAlert,
    topic: "علائم کبد چرب و مشکلات گوارشی",
    comment: "سلام دکتر من دو هفتست سمت راست شکمم زیر دنده‌ها درد میکنه و صبح‌ها دهنم تلخه. سونوگرافی نرفتم هنوز، چه دارویی یا دمنوشی بخورم خوب بشم؟"
  },
  {
    type: "video_idea",
    label: "پیشنهاد ویدیو آینده",
    icon: Lightbulb,
    topic: "اورژانس‌های پیش‌بیمارستانی",
    comment: "سلام و درود. لطفا یک ویدیوی اختصاصی و جامع درباره مدیریت راه هوایی در بیماران ترومایی و نحوه کار با لارنگوسکوپ و لوله‌گذاری تراشه بسازید."
  },
  {
    type: "troll_criticism",
    label: "انتقاد یا نظر نامفهوم",
    icon: AlertCircle,
    topic: "داروهای اورژانس و تزریقات",
    comment: "این حرفا همش الکیه تو بیمارستان اصلا اینجوری کار نمیکنن همه‌چی برعکسه!"
  }
];

export const CommentAdminView: React.FC<CommentAdminViewProps> = ({
  currentVideoTopic = "",
  selectedModel = "gemini-3.7-flash",
  onAddTokens
}) => {
  const [commentInput, setCommentInput] = useState("");
  const [videoTopic, setVideoTopic] = useState(currentVideoTopic || "آموزش پزشکی و اورژانس پرشین مدیکس");
  const [categoryOverride, setCategoryOverride] = useState<string>("auto");
  const [isLoading, setIsLoading] = useState(false);
  const [currentReply, setCurrentReply] = useState<CommentReplyResponse | null>(null);
  const [editableReplyText, setEditableReplyText] = useState("");
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"single" | "batch">("single");

  // Interaction History
  const [history, setHistory] = useState<SavedCommentInteraction[]>(() => {
    const saved = localStorage.getItem("pm_comment_replies_history");
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem("pm_comment_replies_history", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    if (currentVideoTopic && currentVideoTopic !== videoTopic) {
      setVideoTopic(currentVideoTopic);
    }
  }, [currentVideoTopic]);

  const handleGenerate = async (commentToUse?: string, topicToUse?: string) => {
    const targetComment = (commentToUse || commentInput).trim();
    const targetTopic = (topicToUse || videoTopic).trim();

    if (!targetComment) {
      setErrorMsg("لطفاً متن کامنت کاربر را وارد کنید.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/generate-comment-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          comment: targetComment,
          videoTopic: targetTopic,
          commentType: categoryOverride,
          model: selectedModel
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "خطا در برقراری ارتباط با هوش مصنوعی");
      }

      const data: CommentReplyResponse = await res.json();
      setCurrentReply(data);
      setEditableReplyText(data.reply);

      // Save to interaction history
      const newEntry: SavedCommentInteraction = {
        id: `com-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        comment: targetComment,
        reply: data.reply,
        videoTopic: targetTopic,
        detectedType: data.detectedTypeFarsi,
        timestamp: Date.now()
      };
      setHistory(prev => [newEntry, ...prev.slice(0, 29)]);

      if (onAddTokens) {
        onAddTokens(650); // Estimated tokens for comment reply
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "خطایی در تولید پاسخ رخ داد.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyPreset = (preset: typeof PRESET_COMMENTS[0]) => {
    setCommentInput(preset.comment);
    setVideoTopic(preset.topic);
    setCategoryOverride(preset.type);
  };

  const handleCopy = () => {
    if (!editableReplyText) return;
    navigator.clipboard.writeText(editableReplyText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const handleClearAllHistory = () => {
    if (confirm("آیا مایلید تمام سوابق پاسخ‌های کامنت‌ها پاک شوند؟")) {
      setHistory([]);
    }
  };

  return (
    <div className="space-y-6" id="persian-medics-comment-admin-hub">
      {/* Header Banner */}
      <div className="bg-gradient-to-l from-slate-900 via-slate-900/90 to-rose-950/20 rounded-3xl border border-slate-800 p-6 md:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-48 h-48 bg-rose-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-rose-500 to-rose-700 flex items-center justify-center text-white shadow-lg shadow-rose-900/30">
              <MessageSquare className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-black text-xl text-white">ادمین تعاملی و پاسخ‌دهنده کامنت‌های پرشین مدیکس</h2>
                <span className="text-[10px] px-2.5 py-0.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-full font-mono font-bold">
                  Official Channel Admin AI
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                پاسخ‌گویی علمی، همدلانه و دقیق به مخاطبان یوتیوب با رعایت ترمینولوژی پزشکی استاندارد و انطباق کامل با سلب مسئولیت پزشکی
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 px-3.5 py-2 rounded-2xl text-xs font-bold text-slate-300">
            <Bot className="h-4 w-4 text-rose-400" />
            <span>مدل هوش مصنوعی:</span>
            <span className="text-rose-400 font-mono">{selectedModel}</span>
          </div>
        </div>
      </div>


      {/* Tabs */}
      <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 w-full max-w-sm mx-auto mb-6 relative z-10">
        <button 
          onClick={() => setActiveTab("single")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${activeTab === "single" ? "bg-slate-800 text-white shadow" : "text-slate-400 hover:text-slate-300"}`}
        >
          بررسی تکی کامنت‌ها
        </button>
        <button 
          onClick={() => setActiveTab("batch")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${activeTab === "batch" ? "bg-indigo-600 text-white shadow" : "text-slate-400 hover:text-slate-300"}`}
        >
          اتوماسیون (اسکن انبوه)
        </button>
      </div>

      {activeTab === "batch" ? (
        <BatchCommentResponder selectedModel={selectedModel} onAddTokens={onAddTokens} />
      ) : (
        <div className="space-y-6">

      {/* Preset Fast Actions */}
      <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-4">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800/80 text-xs">
          <span className="text-slate-400 font-bold flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-amber-400" />
            نمونه کامنت‌های پرتکرار برای تست سریع:
          </span>
          <span className="text-[11px] text-slate-500">برای بارگذاری کلیک کنید</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {PRESET_COMMENTS.map((preset, idx) => {
            const Icon = preset.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800/80 hover:border-rose-500/40 rounded-xl text-right transition cursor-pointer flex flex-col justify-between gap-2 group"
              >
                <div className="flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                  <span className="text-[11px] font-bold text-white group-hover:text-rose-400 transition truncate">
                    {preset.label}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">
                  {preset.comment}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Workspace: 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Input Form (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 md:p-6 space-y-4 shadow-xl">
            <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
              <Send className="h-4 w-4 text-rose-500" />
              <span>مشخصات کامنت ورودی</span>
            </h3>

            {/* Video Topic / Context */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 block">
                موضوع یا عنوان ویدیو (کانتکست):
              </label>
              <input
                type="text"
                value={videoTopic}
                onChange={(e) => setVideoTopic(e.target.value)}
                placeholder="مثال: آموزش CPR یا کبد چرب گرید ۲..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 transition"
              />
            </div>

            {/* Category Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 block">
                نوع و دسته‌بندی کامنت:
              </label>
              <select
                value={categoryOverride}
                onChange={(e) => setCategoryOverride(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-rose-500 transition cursor-pointer"
              >
                <option value="auto">تشخیص خودکار هوشمند (Auto Detect)</option>
                <option value="appreciation">تشکر و قدردانی (Appreciation)</option>
                <option value="educational_question">سوال علمی و آموزشی (Medical & Educational)</option>
                <option value="medical_consultation">درخواست مشاوره پزشکی شخصی (Strict Disclaimer)</option>
                <option value="video_idea">پیشنهاد ویدیو برای آینده (Future Topic Idea)</option>
                <option value="troll_criticism">انتقاد یا نظر نامفهوم (Calm & Professional)</option>
              </select>
            </div>

            {/* Comment Body */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-slate-300">
                  متن کامنت کاربر در یوتیوب:
                </label>
                {commentInput && (
                  <button
                    type="button"
                    onClick={() => setCommentInput("")}
                    className="text-[10px] text-slate-500 hover:text-slate-400"
                  >
                    پاک کردن
                  </button>
                )}
              </div>
              <textarea
                rows={5}
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="متن کامنت ثبت‌شده توسط بیننده را اینجا وارد کنید..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 transition leading-relaxed resize-none"
              />
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Generate Button */}
            <button
              type="button"
              onClick={() => handleGenerate()}
              disabled={isLoading || !commentInput.trim()}
              className="w-full py-3.5 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 disabled:opacity-50 text-white font-black text-xs rounded-xl shadow-lg shadow-rose-900/30 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>در حال نگارش پاسخ تخصصی پرشین مدیکس...</span>
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 text-amber-300" />
                  <span>تولید پاسخ رسمی و تعاملی ادمین</span>
                </>
              )}
            </button>
          </div>

          {/* Quick Rules Reminder */}
          <div className="p-4 bg-slate-950/60 rounded-2xl border border-slate-800/80 space-y-2 text-[11px] text-slate-400">
            <span className="font-bold text-slate-300 flex items-center gap-1.5">
              <Stethoscope className="h-3.5 w-3.5 text-rose-500" />
              اصول حاکم بر پاسخگویی کانال پرشین مدیکس:
            </span>
            <ul className="space-y-1 pr-3 list-disc list-outside text-slate-400">
              <li>لحن حرفه‌ای، علمی، گرم و کاملاً انسانی بدون حالت ماشینی.</li>
              <li>درج اصطلاحات انگلیسی پزشکی (Medical Terminology) داخل پرانتز.</li>
              <li>عدم تجویز دارو یا تشخیص شخصی + درج سلب مسئولیت پزشکی.</li>
            </ul>
          </div>
        </div>

        {/* Right Column: Generated Output & Editor (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 md:p-6 space-y-5 shadow-xl">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-400" />
                <h3 className="font-extrabold text-sm text-white">پاسخ آماده انتشار برای یوتیوب</h3>
              </div>

              {currentReply && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold px-2.5 py-1 bg-slate-950 border border-slate-800 text-rose-400 rounded-lg">
                    {currentReply.detectedTypeFarsi}
                  </span>
                  {currentReply.hasMedicalDisclaimer && (
                    <span className="text-[10px] font-bold px-2 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-lg flex items-center gap-1">
                      <ShieldAlert className="h-3 w-3" />
                      سلب مسئولیت فعال
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Medical Terms Badges */}
            {currentReply?.keyMedicalTermsUsed && currentReply.keyMedicalTermsUsed.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 text-[11px]">
                <span className="text-slate-400 font-bold pl-1">اصطلاحات انگلیسی استفاده شده:</span>
                {currentReply.keyMedicalTermsUsed.map((term, i) => (
                  <span key={i} className="px-2 py-0.5 bg-rose-500/10 text-rose-300 border border-rose-500/20 rounded font-mono font-bold text-[10px]">
                    {term}
                  </span>
                ))}
              </div>
            )}

            {/* Response Textarea / Preview */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 font-bold">متن پاسخ (قابل ویرایش قبل از کپی):</span>
                <span className="text-[11px] text-slate-500 font-mono">
                  {editableReplyText.length} کاراکتر
                </span>
              </div>
              <textarea
                rows={9}
                value={editableReplyText}
                onChange={(e) => setEditableReplyText(e.target.value)}
                placeholder="پس از کلیک بر روی دکمه تولید پاسخ، متن پاسخ ادمین پرشین مدیکس اینجا نمایش داده خواهد شد..."
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-rose-500 transition leading-relaxed font-sans"
              />
            </div>

            {/* Actions: Copy & Regenerate */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!editableReplyText}
                className="w-full sm:w-auto px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-950/20 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {copied ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-white" />
                    <span>کپی شد! آماده چسباندن در یوتیوب</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>کپی پاسخ در کلیپ‌بورد</span>
                  </>
                )}
              </button>

              {currentReply && (
                <button
                  type="button"
                  onClick={() => handleGenerate()}
                  disabled={isLoading}
                  className="w-full sm:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>تولید مجدد با لحنی دیگر</span>
                </button>
              )}
            </div>
          </div>

          {/* Recent History Section */}
          {history.length > 0 && (
            <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-3">
              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <History className="h-4 w-4 text-slate-400" />
                  سوابق پاسخ‌های تولید شده ({history.length}):
                </span>
                <button
                  type="button"
                  onClick={handleClearAllHistory}
                  className="text-[10px] text-slate-500 hover:text-rose-400 font-bold flex items-center gap-1 transition"
                >
                  <Trash2 className="h-3 w-3" />
                  پاک‌سازی سوابق
                </button>
              </div>

              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl hover:border-slate-700 transition space-y-2"
                  >
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="font-bold text-rose-400">{item.detectedType}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500 font-mono">
                          {new Date(item.timestamp).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteHistoryItem(item.id)}
                          className="text-slate-600 hover:text-rose-400 p-0.5"
                          title="حذف"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-300 font-medium line-clamp-1">
                      <strong className="text-slate-500">کامنت:</strong> {item.comment}
                    </p>
                    <p className="text-[11px] text-slate-400 line-clamp-2 bg-slate-900 p-2 rounded-lg leading-relaxed">
                      {item.reply}
                    </p>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setCommentInput(item.comment);
                          setEditableReplyText(item.reply);
                          navigator.clipboard.writeText(item.reply);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                        className="text-[10px] text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        بارگذاری و کپی
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
        </div>
      )}
    </div>
  );
};
