import React, { useState, useEffect } from "react";
import { Youtube, Key, Database, RefreshCw, AlertCircle, ShieldCheck, CheckCircle2, Coins, ArrowRightLeft, HelpCircle } from "lucide-react";

interface SettingsViewProps {
  totalQuota: number;
  spentTokens: number;
  onResetQuota: () => void;
  onRechargeQuota: () => void;
  tokenHistory: any[];
  ytStatus: any;
  onConnectYoutube: () => Promise<void>;
  onDisconnectYoutube: () => Promise<void>;
  onRefreshYtStatus: () => Promise<void>;
  onDemoLogin?: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  totalQuota,
  spentTokens,
  onResetQuota,
  onRechargeQuota,
  tokenHistory,
  ytStatus,
  onConnectYoutube,
  onDisconnectYoutube,
  onRefreshYtStatus,
  onDemoLogin
}) => {
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [expectedChannelId, setExpectedChannelId] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch("/api/youtube/config");
        if (res.ok) {
          const data = await res.json();
          setClientId(data.clientId || "");
          setExpectedChannelId(data.expectedChannelId || "");
          setApiKey(data.developerKey || "");
          if (data.hasSecret) {
            setClientSecret("••••••••••••••••");
          }
        }
      } catch (err) {
        console.error("Error fetching Youtube configuration:", err);
      }
    };
    fetchConfig();
  }, []);

  const handleSaveConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/youtube/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          clientSecret: clientSecret === "••••••••••••••••" ? undefined : clientSecret,
          developerKey: apiKey,
          expectedChannelId
        })
      });
      if (res.ok) {
        alert("پیکربندی گوگل و یوتیوب با موفقیت بر روی سرور ذخیره شد.");
        await onRefreshYtStatus();
      } else {
        const err = await res.json();
        alert(`خطا در ذخیره پیکربندی: ${err.error || "مجهول"}`);
      }
    } catch (err) {
      console.error(err);
      alert("خطای شبکه در ذخیره اطلاعات.");
    } finally {
      setIsSaving(false);
    }
  };

  const formatTokens = (num: any) => {
    if (num === undefined || num === null || isNaN(Number(num))) {
      return "۰";
    }
    return Number(num).toLocaleString("fa-IR");
  };

  const isConnected = ytStatus.isConnected;

  return (
    <div className="space-y-6" id="settings-view-component">
      {/* Top Banner */}
      <div className="bg-gradient-to-l from-slate-900 via-slate-900/95 to-slate-950 rounded-2xl border border-slate-800 p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-32 h-32 bg-slate-500/5 rounded-full blur-2xl pointer-events-none"></div>
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
            <Database className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-white">تنظیمات و پیکربندی درگاه گوگل و یوتیوب</h3>
            <p className="text-xs text-slate-400 mt-1">مدیریت کلیدهای دسترسی API، اتصال با کانال رسمی پرشین مدیکس و سهمیه کوتای هوش مصنوعی</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* YouTube Integration Architecture */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h4 className="font-bold text-sm text-slate-200 flex items-center gap-2">
              <Youtube className="h-4.5 w-4.5 text-red-500" />
              <span>اتصال مستقیم کانال پرشین مدیکس (Google OAuth 2.0)</span>
            </h4>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1.5 ${
              isConnected 
                ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400" 
                : "bg-slate-950 border border-slate-800 text-slate-500"
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${isConnected ? "bg-emerald-500 animate-ping" : "bg-slate-600"}`}></span>
              <span>{ytStatus.status === "CONNECTED" ? "کانال متصل است" : ytStatus.status === "WRONG_CHANNEL" ? "کانال مغایر" : "آماده برای اتصال"}</span>
            </span>
          </div>

          <div className="bg-slate-950/40 border border-slate-800/60 p-4 rounded-xl text-xs text-slate-400 space-y-3">
            <p className="font-semibold text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>معماری انتقال داده کاملاً امن (امنیت در سطح سازمانی)</span>
            </p>
            <p className="leading-relaxed text-[11px]">
              جهت بارگذاری و اصلاح خودکار متادیتا و دریافت ویدیوها، این پنل از پروتکل امن **Google OAuth 2.0** و سرویس **YouTube Data API v3** استفاده می‌کند. کلیه توکن‌های دسترسی به صورت محلی و سرور-ساید رمزگذاری شده و هرگز در مرورگر کلاینت فاش نخواهند شد.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1.5 font-semibold text-[10px] text-slate-300">
              <div className="p-2 bg-slate-900 rounded-lg border border-slate-800 flex flex-col items-center justify-center text-center">
                <span className="text-rose-500 mb-1">۱. احراز هویت</span>
                <span className="text-[9px] text-slate-500">Google OAuth 2.0</span>
              </div>
              <div className="p-2 bg-slate-900 rounded-lg border border-slate-800 flex flex-col items-center justify-center text-center">
                <span className="text-rose-500 mb-1">۲. تحلیل سئو</span>
                <span className="text-[9px] text-slate-500">مغز هوشمند اختصاصی</span>
              </div>
              <div className="p-2 bg-slate-900 rounded-lg border border-slate-800 flex flex-col items-center justify-center text-center">
                <span className="text-rose-500 mb-1">۳. انتشار نهایی</span>
                <span className="text-[9px] text-slate-500">بروزرسانی تایید شده کابر</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveConnection} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 flex items-center gap-1">
                  <Key className="h-3.5 w-3.5 text-slate-500" />
                  <span>Google Client ID:</span>
                </label>
                <input
                  type="text"
                  placeholder="39402948-example.apps.googleusercontent.com"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 flex items-center gap-1">
                  <Key className="h-3.5 w-3.5 text-slate-500" />
                  <span>Google Client Secret:</span>
                </label>
                <input
                  type="password"
                  placeholder="••••••••••••••••••••••••"
                  value={clientSecret}
                  onChange={(e) => setClientSecret(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 flex items-center gap-1">
                  <Database className="h-3.5 w-3.5 text-slate-500" />
                  <span>YouTube API Developer Key (v3):</span>
                </label>
                <input
                  type="text"
                  placeholder="AIzaSy... (جهت دریافت آمار سئو)"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 flex items-center gap-1">
                  <Youtube className="h-3.5 w-3.5 text-slate-500" />
                  <span>Expected YouTube Channel ID:</span>
                </label>
                <input
                  type="text"
                  placeholder="UC... (شناسه رسمی پرشین مدیکس)"
                  value={expectedChannelId}
                  onChange={(e) => setExpectedChannelId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-rose-500 font-mono"
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-white rounded-xl py-2.5 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSaving ? "در حال ذخیره‌سازی..." : "ذخیره پیکربندی درگاه"}
                </button>
                
                {!isConnected ? (
                  <button
                    type="button"
                    disabled={ytStatus.status === "CONNECTING"}
                    onClick={onConnectYoutube}
                    className="flex-1 bg-rose-600 hover:bg-rose-500 text-white rounded-xl py-2.5 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-rose-950/20 disabled:opacity-60 disabled:cursor-wait"
                  >
                    {ytStatus.status === "CONNECTING" ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>در حال برقراری ارتباط...</span>
                      </>
                    ) : (
                      <>
                        <Youtube className="h-4 w-4" />
                        <span>اتصال به حساب گوگل و یوتیوب</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onDisconnectYoutube}
                    className="flex-1 bg-red-950/30 border border-red-900/40 hover:bg-red-900/50 text-red-200 rounded-xl py-2.5 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    قطع ارتباط و حذف توکن‌های دسترسی
                  </button>
                )}
              </div>

              {!isConnected && onDemoLogin && (
                <button
                  type="button"
                  onClick={onDemoLogin}
                  className="w-full bg-slate-950 hover:bg-slate-900 text-emerald-400 border border-slate-800 hover:border-slate-700 rounded-xl py-2 text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>اتصال سریع تستی با اکانت دمو پرشین مدیکس (بدون کلید)</span>
                </button>
              )}
            </div>
          </form>

          {ytStatus.status === "CONNECTED" && ytStatus.channel && (
            <div className="bg-emerald-950/20 border border-emerald-900/30 p-4 rounded-xl text-xs text-emerald-400 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">اتصال با کانال {ytStatus.channel.title} با موفقیت برقرار شد!</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  سیستم اکنون می‌تواند اطلاعات ویدیوها را مستقیماً از کانال رسمی واکشی کند. کلیه دسترسی‌ها فعال و معتبر هستند.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* AI System Quota & Telemetry Panel */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <h4 className="font-bold text-sm text-slate-200 flex items-center gap-2 pb-3 border-b border-slate-800">
            <Coins className="h-4.5 w-4.5 text-amber-500" />
            <span>مدیریت سهمیه هوش مصنوعی و توکن‌ها</span>
          </h4>

          <div className="space-y-4">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex justify-between items-center">
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">کل سهمیه اختصاص یافته:</span>
                <span className="text-xl font-mono font-black text-white">{formatTokens(totalQuota)}</span>
                <span className="text-[10px] text-slate-400"> توکن</span>
              </div>
              <div className="text-left">
                <span className="text-[10px] text-slate-500 font-bold block">توکن‌های مصرف شده:</span>
                <span className="text-xl font-mono font-black text-rose-500">{formatTokens(spentTokens)}</span>
                <span className="text-[10px] text-slate-400"> توکن</span>
              </div>
            </div>

            {/* Progress Bar */}
            <div>
              <div className="flex justify-between text-[10px] text-slate-400 font-bold mb-1">
                <span>سهمیه باقیمانده: {formatTokens(Math.max(0, totalQuota - spentTokens))} توکن</span>
                <span>{((spentTokens / totalQuota) * 100).toFixed(1)}% مصرف شده</span>
              </div>
              <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                <div 
                  className="bg-gradient-to-r from-rose-500 to-amber-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, (spentTokens / totalQuota) * 100)}%` }}
                ></div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onRechargeQuota}
                className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl py-2 text-xs font-semibold text-white transition flex items-center justify-center gap-1 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>شارژ کوتا (۱ میلیون توکن)</span>
              </button>
              <button
                type="button"
                onClick={onResetQuota}
                className="px-3 bg-red-950/20 hover:bg-red-950/40 border border-red-900/30 rounded-xl py-2 text-xs font-semibold text-red-300 transition cursor-pointer"
                title="ریست آمار"
              >
                ریست
              </button>
            </div>

            {/* Token usage history */}
            <div className="space-y-2">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">تاریخچه مصرف توکن اخیر:</span>
              {tokenHistory.length === 0 ? (
                <div className="text-center py-6 bg-slate-950/40 rounded-xl border border-slate-800 text-[11px] text-slate-500">
                  هیچ تراکنش توکنی ثبت نشده است.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                  {tokenHistory.slice(0, 4).map((h: any, idx: number) => (
                    <div key={idx} className="flex justify-between items-center p-2 bg-slate-950/50 rounded-lg border border-slate-800 text-[10px]">
                      <div className="text-right">
                        <span className="font-semibold text-slate-300 block leading-tight">{h.action}</span>
                        <span className="text-[9px] text-slate-500">{h.time || "کنون"}</span>
                      </div>
                      <span className="font-mono font-bold text-rose-400">-{formatTokens(h.tokens)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
