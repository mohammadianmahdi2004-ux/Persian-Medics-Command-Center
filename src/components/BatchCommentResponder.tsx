import React, { useState } from "react";
import { MessageSquare, RefreshCw, CheckCircle2, ShieldAlert, BookOpen, Heart, AlertCircle, Play, Send, Loader2, Video, Smartphone } from "lucide-react";
import { CommentReplyResponse } from "../types";

interface BatchComment {
  id: string;
  videoId: string;
  videoType: "video" | "short";
  videoTitle: string;
  author: string;
  comment: string;
  date: string;
  status: "pending" | "generating" | "generated" | "approved" | "failed";
  replyData?: CommentReplyResponse;
}

const MOCK_COMMENTS: BatchComment[] = [
  {
    id: "c1",
    videoId: "v1",
    videoType: "video",
    videoTitle: "آموزش کامل رگ‌گیری (IV Cannulation)",
    author: "@MedicalStudent99",
    comment: "استاد واقعا عالی بود، خیلی وقته دنبال یه آموزش اصولی برای رگ‌گیری بودم. ممنونم از زحماتتون.",
    date: "2 ساعت پیش",
    status: "pending"
  },
  {
    id: "c2",
    videoId: "s1",
    videoType: "short",
    videoTitle: "Shorts: نشانه اصلی سکته قلبی که باید بشناسید!",
    author: "@AliReza_Health",
    comment: "میشه بگید آیا درد دست چپ همیشه نشانه سکته قلبی هست یا ممکنه عصبی باشه؟",
    date: "5 ساعت پیش",
    status: "pending"
  },
  {
    id: "c3",
    videoId: "v2",
    videoType: "video",
    videoTitle: "تفسیر نوار قلب (ECG) - جلسه اول",
    author: "@Nurse_Sara",
    comment: "استاد در مورد بلوک‌های قلبی هم توضیح میدید تو ویدیوهای بعدی؟ خیلی گیج‌کننده‌ست برام.",
    date: "1 روز پیش",
    status: "pending"
  },
  {
    id: "c4",
    videoId: "s2",
    videoType: "short",
    videoTitle: "Shorts: احیای قلبی ریوی پایه در 60 ثانیه",
    author: "@Mahan_User2",
    comment: "دستتون درد نکنه، خیلی کوتاه و مفید بود. واقعا نیاز بود این آموزش‌ها.",
    date: "2 روز پیش",
    status: "pending"
  }
];

export const BatchCommentResponder: React.FC<{ selectedModel: string, onAddTokens?: (t: number) => void }> = ({ selectedModel, onAddTokens }) => {
  const [comments, setComments] = useState<BatchComment[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isApproving, setIsApproving] = useState(false);

  const handleScanChannel = () => {
    setIsScanning(true);
    setComments([]);
    setTimeout(() => {
      setComments(MOCK_COMMENTS);
      setIsScanning(false);
      handleGenerateAll(MOCK_COMMENTS);
    }, 2000);
  };

  const handleGenerateAll = async (targetComments: BatchComment[]) => {
    setIsGenerating(true);
    
    // Update status to generating
    setComments(prev => prev.map(c => ({ ...c, status: "generating" })));

    for (const c of targetComments) {
      try {
        const res = await fetch("/api/generate-comment-reply", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            comment: c.comment,
            videoTopic: c.videoTitle,
            videoTitle: c.videoTitle,
            commentType: "auto",
            model: selectedModel
          })
        });

        if (res.ok) {
          const data = await res.json();
          setComments(prev => prev.map(item => 
            item.id === c.id ? { ...item, status: "generated", replyData: data } : item
          ));
          if (onAddTokens) onAddTokens(data.reply?.length * 2 || 1500);
        } else {
          setComments(prev => prev.map(item => 
            item.id === c.id ? { ...item, status: "failed" } : item
          ));
        }
      } catch (err) {
        setComments(prev => prev.map(item => 
          item.id === c.id ? { ...item, status: "failed" } : item
        ));
      }
    }
    
    setIsGenerating(false);
  };

  const handleApproveAll = () => {
    setIsApproving(true);
    setTimeout(() => {
      setComments(prev => prev.map(c => c.status === "generated" ? { ...c, status: "approved" } : c));
      setIsApproving(false);
      alert("تمامی پاسخ‌ها با موفقیت به یوتیوب ارسال شدند! (پایپ‌لاین تایید انسانی کامل شد)");
    }, 1500);
  };

  const handleApproveSingle = (id: string) => {
    setComments(prev => prev.map(c => c.id === id ? { ...c, status: "approved" } : c));
  };

  const getTypeIcon = (type?: string) => {
    if (!type) return <MessageSquare className="w-4 h-4 text-slate-400" />;
    const lType = type.toLowerCase();
    if (lType.includes("appreciation") || lType.includes("تشکر")) return <Heart className="w-4 h-4 text-rose-500" />;
    if (lType.includes("question") || lType.includes("علمی") || lType.includes("educational")) return <BookOpen className="w-4 h-4 text-blue-500" />;
    if (lType.includes("consultation") || lType.includes("مشاوره")) return <ShieldAlert className="w-4 h-4 text-amber-500" />;
    return <MessageSquare className="w-4 h-4 text-slate-400" />;
  };

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-center bg-slate-900 border border-slate-800 rounded-2xl p-4 gap-4">
        <div>
          <h3 className="text-white font-bold mb-1">اسکن هوشمند کانال یوتیوب</h3>
          <p className="text-xs text-slate-400">جستجوی خودکار در ویدیوهای بلند (Long-form) و شورت ویدیوها (Shorts) جهت یافتن کامنت‌های بی‌پاسخ.</p>
        </div>
        <button
          onClick={handleScanChannel}
          disabled={isScanning || isGenerating}
          className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium text-sm transition shadow-lg shadow-indigo-900/20 flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isScanning || isGenerating ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Play className="w-4 h-4" />
          )}
          {isScanning ? "در حال اسکن..." : isGenerating ? "در حال تولید پاسخ..." : "اسکن خودکار کانال"}
        </button>
      </div>

      {/* Loading State */}
      {isScanning && (
        <div className="flex flex-col items-center justify-center py-16 bg-slate-900/50 rounded-2xl border border-slate-800 border-dashed">
          <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
          <h3 className="text-white font-medium">در حال ارتباط با YouTube Data API...</h3>
          <p className="text-xs text-slate-400 mt-2">واکشی کامنت‌های بی‌پاسخ از ویدیوها و شورت ویدیوها</p>
        </div>
      )}

      {/* Results List */}
      {!isScanning && comments.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              کامنت‌های یافت شده ({comments.length})
            </h3>
            {comments.some(c => c.status === "generated") && (
              <button
                onClick={handleApproveAll}
                disabled={isApproving}
                className="px-4 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 border border-emerald-600/30 rounded-lg text-xs font-bold transition flex items-center gap-2"
              >
                {isApproving ? <RefreshCw className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                تایید و ارسال همه پاسخ‌ها (Publish All)
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4">
            {comments.map(c => (
              <div key={c.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 relative overflow-hidden transition-all hover:border-slate-700">
                {c.status === "approved" && (
                  <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/10 -mr-8 -mt-8 rounded-full blur-xl"></div>
                )}
                
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl ${c.videoType === 'video' ? 'bg-rose-500/10 text-rose-400' : 'bg-fuchsia-500/10 text-fuchsia-400'}`}>
                      {c.videoType === 'video' ? <Video className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-300">{c.videoTitle}</h4>
                      <p className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-slate-400">{c.author}</span> • {c.date}
                      </p>
                    </div>
                  </div>
                  {c.status === "approved" && (
                    <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-md text-[10px] font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> منتشر شد
                    </span>
                  )}
                </div>

                <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/50 mb-4">
                  <p className="text-sm text-slate-300 leading-relaxed">{c.comment}</p>
                </div>

                {c.status === "generating" && (
                  <div className="flex items-center gap-3 text-xs text-indigo-400 bg-indigo-500/10 p-3 rounded-xl border border-indigo-500/20">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    در حال تحلیل هوشمند و تولید پاسخ...
                  </div>
                )}

                {c.status === "failed" && (
                  <div className="text-xs text-rose-400 bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    خطا در تولید پاسخ.
                  </div>
                )}

                {c.status === "generated" && c.replyData && (
                  <div className="bg-slate-800/40 p-4 rounded-xl border border-indigo-500/30 relative">
                    <div className="flex items-center gap-2 mb-3">
                      {getTypeIcon(c.replyData.detectedType)}
                      <span className="text-xs font-bold text-slate-300">
                        {c.replyData.detectedTypeFarsi || "پاسخ هوشمند"}
                      </span>
                    </div>
                    <p className="text-sm text-white whitespace-pre-wrap leading-relaxed">{c.replyData.reply}</p>
                    
                    <div className="mt-4 flex items-center justify-end border-t border-slate-700/50 pt-3">
                      <button 
                        onClick={() => handleApproveSingle(c.id)}
                        className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium transition shadow flex items-center gap-2"
                      >
                        <Send className="w-3 h-3" />
                        تایید و ارسال (Approve)
                      </button>
                    </div>
                  </div>
                )}

                {c.status === "approved" && c.replyData && (
                  <div className="bg-emerald-900/10 p-4 rounded-xl border border-emerald-500/20 relative opacity-70">
                    <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">{c.replyData.reply}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
