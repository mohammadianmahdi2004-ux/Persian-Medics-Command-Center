import React, { useState } from "react";
import { 
  Zap, 
  Cpu, 
  RotateCcw, 
  HelpCircle, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles,
  ChevronRight,
  TrendingUp,
  FileText,
  Mic,
  Image as ImageIcon,
  Video
} from "lucide-react";
import { motion } from "motion/react";

interface TokenTransaction {
  id: string;
  timestamp: number;
  actionName: string;
  modelUsed: string;
  promptTokens: number;
  responseTokens: number;
  totalTokens: number;
  isOffline?: boolean;
}

interface TokenWalletProps {
  totalQuota: number;
  spentTokens: number;
  history: TokenTransaction[];
  onReset: () => void;
  onRecharge: (amount: number) => void;
}

export const TokenWallet: React.FC<TokenWalletProps> = ({
  totalQuota,
  spentTokens,
  history,
  onReset,
  onRecharge
}) => {
  const [showGuide, setShowGuide] = useState(false);
  const remainingTokens = Math.max(0, totalQuota - spentTokens);
  const usagePercentage = Math.min(100, (spentTokens / totalQuota) * 100);

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("fa-IR").format(num);
  };

  const getActionIcon = (actionName: string) => {
    const name = (actionName || "").toLowerCase();
    if (name.includes("آنالیز") || name.includes("seo") || name.includes("سئو")) {
      return <Cpu className="h-4 w-4 text-rose-500" />;
    }
    if (name.includes("رونویسی") || name.includes("صدا") || name.includes("گفتار")) {
      return <Mic className="h-4 w-4 text-emerald-500" />;
    }
    if (name.includes("تصویر") || name.includes("کاور") || name.includes("عکس")) {
      return <ImageIcon className="h-4 w-4 text-indigo-500" />;
    }
    if (name.includes("ویدیو") || name.includes("فیلم") || name.includes("b-roll")) {
      return <Video className="h-4 w-4 text-amber-500" />;
    }
    return <Zap className="h-4 w-4 text-slate-400" />;
  };

  return (
    <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 shadow-xl relative overflow-hidden" id="token-wallet-panel">
      {/* Background glow effects */}
      <div className="absolute -top-12 -left-12 w-48 h-48 bg-rose-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800 mb-6">
        <div>
          <h3 className="font-bold text-lg text-white flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-400 animate-pulse" />
            کیف پول و مدیریت سهمیه توکن هوش مصنوعی (AI Token Quota)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            مشاهده لحظه‌ای هزینه‌های محاسباتی، توکن‌های مصرف‌شده و باقیمانده سهمیه API گوگل دِوپُلوپرز
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowGuide(!showGuide)}
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 transition bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700 cursor-pointer"
          >
            <HelpCircle className="h-4 w-4" />
            <span>راهنمای مصرف</span>
          </button>
          <button
            onClick={onReset}
            className="text-xs text-rose-400 hover:text-white flex items-center gap-1.5 transition bg-rose-500/10 hover:bg-rose-600/20 px-3 py-1.5 rounded-lg border border-rose-500/20 cursor-pointer"
            title="ریست کردن تمام آمارهای مصرف"
          >
            <RotateCcw className="h-4 w-4" />
            <span>پاکسازی آمار</span>
          </button>
        </div>
      </div>

      {showGuide && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 bg-slate-950/80 border border-slate-800/80 p-4 rounded-2xl text-xs text-slate-300 leading-relaxed space-y-2.5"
        >
          <h4 className="font-bold text-slate-200 flex items-center gap-1.5 text-sm mb-1">
            <Sparkles className="h-4 w-4 text-amber-400" />
            توکن چیست و چگونه محاسبه می‌شود؟
          </h4>
          <p>
            ۱. <strong>توکن (Token):</strong> کوچک‌ترین واحد متنی است که هوش مصنوعی درک می‌کند (تقریباً معادل ۴ کاراکتر انگلیسی یا ۱.۵ کاراکتر فارسی). زبان‌های راست‌به‌چپ مانند فارسی به دلیل رمزگذاری متفاوت، توکن بیشتری مصرف می‌کنند.
          </p>
          <p>
            ۲. <strong>توکن ورودی (Input):</strong> شامل موضوع، کلمات کلیدی، نام کانال و فریم‌های تصویری یا ویدیویی آپلود شده است. هر فریم استخراج شده از ویدیو معادل تقریباً ۲۵۸ توکن ورودی برای پردازش بینایی ماشین مصرف می‌کند.
          </p>
          <p>
            ۳. <strong>توکن خروجی (Output):</strong> محتوای متنی غنی شامل ۵ طرح عنوان، دیسکریپشن تفصیلی، جدول تگ‌ها و تحلیل‌های رقیب است که توسط مدل تولید می‌شود.
          </p>
          <p>
            ۴. <strong>سیستم بازیابی آفلاین:</strong> در صورتی که سهمیه API واقعی شما تمام شود، برنامه به طور خودکار به ژنراتور آفلاین سوئیچ می‌کند که در این حالت <strong>۰ توکن</strong> مصرف شده و سهمیه شما کاملاً حفظ می‌شود!
          </p>
        </motion.div>
      )}

      {/* Primary Quota Gauge */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Progress Bar Display */}
        <div className="md:col-span-8 space-y-4">
          <div className="flex justify-between items-end">
            <div className="space-y-1">
              <span className="text-xs text-slate-400 block">سهمیه باقیمانده</span>
              <span className="text-2xl font-black text-emerald-400 font-mono tracking-tight">
                {formatNumber(remainingTokens)} <span className="text-xs font-normal text-slate-400">توکن</span>
              </span>
            </div>
            <div className="text-left space-y-1">
              <span className="text-xs text-slate-400 block">کل سهمیه شبیه‌سازی‌شده</span>
              <span className="text-lg font-bold text-slate-300 font-mono">
                {formatNumber(totalQuota)} <span className="text-xs font-normal text-slate-400">توکن</span>
              </span>
            </div>
          </div>

          {/* Progress Bar Container */}
          <div className="h-3 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-800 p-0.5">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${100 - usagePercentage}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className={`h-full rounded-full ${
                remainingTokens / totalQuota > 0.5 
                  ? "bg-gradient-to-r from-emerald-500 to-teal-400" 
                  : remainingTokens / totalQuota > 0.2
                    ? "bg-gradient-to-r from-amber-500 to-yellow-400"
                    : "bg-gradient-to-r from-rose-600 to-rose-400"
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 pt-1">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>مصرف شده: <strong>{formatNumber(spentTokens)} توکن</strong> ({usagePercentage.toFixed(1)}%)</span>
            </span>
            {remainingTokens < 200000 && (
              <span className="flex items-center gap-1 text-amber-400 animate-pulse font-semibold">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>سهمیه رو به اتمام است!</span>
              </span>
            )}
            <button
              onClick={() => onRecharge(500000)}
              className="text-[10px] bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/20 rounded px-2 py-1 transition cursor-pointer"
            >
              ⚡ شارژ فوری سهمیه (+۵۰۰k توکن)
            </button>
          </div>
        </div>

        {/* Small stats summary cards */}
        <div className="md:col-span-4 grid grid-cols-2 gap-3">
          <div className="bg-slate-950 rounded-2xl border border-slate-850 p-3 text-center">
            <span className="text-[10px] text-slate-400 block mb-1">تعداد عملیات‌ها</span>
            <span className="text-xl font-black text-indigo-400 font-mono">{formatNumber(history.length)}</span>
            <span className="text-[9px] text-slate-500 block mt-0.5">درخواست کل</span>
          </div>
          <div className="bg-slate-950 rounded-2xl border border-slate-850 p-3 text-center">
            <span className="text-[10px] text-slate-400 block mb-1">متوسط هزینه هر کار</span>
            <span className="text-xl font-black text-rose-400 font-mono">
              {history.length > 0 
                ? formatNumber(Math.round(spentTokens / history.filter(h => !h.isOffline).length || 0)) 
                : "۰"
              }
            </span>
            <span className="text-[9px] text-slate-500 block mt-0.5">توکن / عملیات</span>
          </div>
        </div>
      </div>

      {/* Transaction Log Table */}
      {history.length > 0 ? (
        <div className="mt-6">
          <span className="text-xs font-bold text-slate-200 block mb-3 flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-indigo-400" />
            ریز جزئیات توکن‌های مصرف‌شده در عملیات‌های اخیر
          </span>
          <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-slate-950/40">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-950 text-slate-400 text-[10px] font-bold uppercase tracking-wider border-b border-slate-800">
                  <th className="py-2.5 px-4">نوع عملیات و مدل استفاده‌شده</th>
                  <th className="py-2.5 px-4 text-center">توکن ورودی (Input)</th>
                  <th className="py-2.5 px-4 text-center">توکن خروجی (Output)</th>
                  <th className="py-2.5 px-4 text-center">مجموع هزینه</th>
                  <th className="py-2.5 px-4 text-left">زمان ثبت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-xs">
                {history.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-900/50 transition">
                    <td className="py-3 px-4 flex items-center gap-2">
                      <div className="p-1.5 bg-slate-900 rounded-lg border border-slate-800">
                        {getActionIcon(tx.actionName)}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-200 block leading-tight">{tx.actionName}</span>
                        <span className="text-[10px] text-slate-500 block font-mono mt-0.5">{tx.modelUsed}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-slate-400">
                      {tx.isOffline ? "—" : formatNumber(tx.promptTokens)}
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-slate-400">
                      {tx.isOffline ? "—" : formatNumber(tx.responseTokens)}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold">
                      {tx.isOffline ? (
                        <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 text-[9px] font-sans">
                          ۰ توکن (آفلاین)
                        </span>
                      ) : (
                        <span className="text-slate-200">{formatNumber(tx.totalTokens)}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-left text-[10px] text-slate-500 font-mono">
                      {new Date(tx.timestamp).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="mt-5 border border-dashed border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-400">
          <Zap className="h-8 w-8 text-slate-600 mx-auto mb-2.5 animate-pulse" />
          <span>هنوز هیچ درخواستی ثبت نشده است. پس از شروع اولین آنالیز سئو یا کارهای تولید کاور، گزارش مصرف توکن‌ها در اینجا ظاهر می‌شود.</span>
        </div>
      )}
    </div>
  );
};
