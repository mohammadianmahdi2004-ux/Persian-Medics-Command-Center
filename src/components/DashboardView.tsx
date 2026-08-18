import React from "react";
import { 
  Award, 
  TrendingUp, 
  Zap, 
  FileVideo, 
  AlertTriangle, 
  Search, 
  ArrowRight, 
  Clock, 
  CheckCircle, 
  Cpu, 
  Play, 
  ShieldAlert,
  Youtube,
  MessageSquare
} from "lucide-react";
import { SavedAnalysis } from "../types";
import { motion } from "motion/react";

interface DashboardViewProps {
  archive: SavedAnalysis[];
  onNavigate: (tab: "dashboard" | "videos" | "analyzer" | "comments" | "brain" | "settings") => void;
  onLoadVideo: (entry: SavedAnalysis) => void;
  overallScore?: number;
  ytStatus: any;
  onConnectYoutube: () => Promise<void>;
  onDisconnectYoutube: () => Promise<void>;
  onDemoLogin?: () => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  archive,
  onNavigate,
  onLoadVideo,
  overallScore = 88,
  ytStatus,
  onConnectYoutube,
  onDisconnectYoutube,
  onDemoLogin
}) => {
  // Extract issues from archive
  const videosWithIssues = archive.filter(v => v.score !== undefined && v.score < 90);
  const totalAnalyzed = archive.length;

  return (
    <div className="space-y-6" id="dashboard-view-component">
      {/* Welcome & Channel Banner */}
      <div className="bg-gradient-to-l from-slate-900 via-slate-900/90 to-rose-950/20 rounded-3xl border border-slate-800 p-6 sm:p-8 relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-rose-600/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-600/5 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
              <Youtube className="h-3.5 w-3.5" />
              <span>اتاق کنترل وایرال‌سازی محتوای پرشین مدیکس</span>
            </div>
            <h2 className="font-black text-2xl sm:text-3xl text-white leading-tight">
              سلام، سردبیر پرشین مدیکس! 👋
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed max-w-xl">
              اینجا مغز متفکر هوش مصنوعی و بهینه‌ساز تخصصی سئو ویدیوی شماست. کلیه بخش‌ها مطابق دستورالعمل‌های سخت‌گیرانه سلامت یوتیوب و سبک اختصاصی **Persian Medics** تنظیم شده‌اند.
            </p>
          </div>

          {/* Quick Stats Panel */}
          <div className="bg-slate-950/80 border border-slate-800/80 p-5 rounded-2xl flex items-center gap-5 shadow-2xl backdrop-blur">
            <div className="relative h-20 w-20 flex items-center justify-center">
              <svg className="absolute inset-0 h-full w-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-slate-800"
                  strokeWidth="3"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <motion.path
                  initial={{ strokeDasharray: "0, 100" }}
                  animate={{ strokeDasharray: `${overallScore}, 100` }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                  className="text-rose-500"
                  strokeWidth="3.2"
                  strokeDasharray="88, 100"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="text-center">
                <span className="font-mono text-xl font-black text-white">{overallScore}</span>
                <span className="text-[8px] text-slate-500 font-bold block">امتیاز سئو کانال</span>
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-slate-400 font-semibold block">سلامت کانال:</span>
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                <CheckCircle className="h-4 w-4 shrink-0" />
                <span>کاملاً منطبق با قوانین سلامت</span>
              </span>
              <span className="text-[10px] text-slate-500 block">بدون گزارش ریسک یا کلیک‌بیت دروغین</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Widgets & Right Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (7 cols): Quick Actions & Recents */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Quick Action Bento */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
              <Cpu className="h-4 w-4 text-rose-500" />
              <span>عملیات‌های سریع اتاق فکر</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                onClick={() => onNavigate("analyzer")}
                className="group p-5 bg-gradient-to-br from-rose-950/20 to-slate-950/80 hover:from-rose-950/30 hover:to-slate-900/80 border border-rose-900/10 hover:border-rose-500/30 rounded-2xl text-right transition-all duration-300 shadow-lg shadow-rose-950/5 relative cursor-pointer overflow-hidden"
              >
                <div className="absolute -right-6 -bottom-6 w-20 h-20 bg-rose-500/5 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
                <div className="h-10 w-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-3 group-hover:scale-110 transition-transform">
                  <Zap className="h-5 w-5" />
                </div>
                <h4 className="font-extrabold text-white text-xs mb-1">آنالیز و سئو ویدیوی جدید</h4>
                <p className="text-[10px] text-slate-400 leading-normal">
                  بارگذاری صوت/ویدیو یا ارسال متن سناریو جهت دریافت پکیج سئوی طلایی
                </p>
                <div className="mt-4 flex items-center gap-1.5 text-[10px] font-bold text-rose-400 group-hover:text-rose-300">
                  <span>شروع فرآیند سئو</span>
                  <ArrowRight className="h-3 w-3 transform rotate-180 group-hover:-translate-x-1 transition-transform" />
                </div>
              </button>

              <button
                onClick={() => onNavigate("comments")}
                className="group p-5 bg-gradient-to-br from-emerald-950/20 to-slate-950/80 hover:from-emerald-950/30 hover:to-slate-900/80 border border-emerald-900/10 hover:border-emerald-500/30 rounded-2xl text-right transition-all duration-300 shadow-lg shadow-emerald-950/5 relative cursor-pointer overflow-hidden"
              >
                <div className="absolute -right-6 -bottom-6 w-20 h-20 bg-emerald-500/5 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
                <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-3 group-hover:scale-110 transition-transform">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <h4 className="font-extrabold text-white text-xs mb-1">پاسخ‌دهنده کامنت‌ها (ادمین)</h4>
                <p className="text-[10px] text-slate-400 leading-normal">
                  پاسخ‌گویی علمی، انسانی و همدلانه به کامنت‌های کاربران با اصطلاحات انگلیسی
                </p>
                <div className="mt-4 flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 group-hover:text-emerald-300">
                  <span>مدیریت تعاملات و کامنت‌ها</span>
                  <ArrowRight className="h-3 w-3 transform rotate-180 group-hover:-translate-x-1 transition-transform" />
                </div>
              </button>

              <button
                onClick={() => onNavigate("brain")}
                className="group p-5 bg-gradient-to-br from-indigo-950/20 to-slate-950/80 hover:from-indigo-950/30 hover:to-slate-900/80 border border-indigo-900/10 hover:border-indigo-500/30 rounded-2xl text-right transition-all duration-300 shadow-lg shadow-indigo-950/5 relative cursor-pointer overflow-hidden"
              >
                <div className="absolute -right-6 -bottom-6 w-20 h-20 bg-indigo-500/5 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
                <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-3 group-hover:scale-110 transition-transform">
                  <Award className="h-5 w-5" />
                </div>
                <h4 className="font-extrabold text-white text-xs mb-1">مغز هوشمند پرشین مدیکس</h4>
                <p className="text-[10px] text-slate-400 leading-normal">
                  شخصی‌سازی لحن، کلمات ممنوعه، استایل هوک و فیلترهای سئو کانال رسمی
                </p>
                <div className="mt-4 flex items-center gap-1.5 text-[10px] font-bold text-indigo-400 group-hover:text-indigo-300">
                  <span>بروزرسانی مغز هوش مصنوعی</span>
                  <ArrowRight className="h-3 w-3 transform rotate-180 group-hover:-translate-x-1 transition-transform" />
                </div>
              </button>
            </div>
          </div>

          {/* Recent Analyzed Videos */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
                <FileVideo className="h-4.5 w-4.5 text-rose-500" />
                <span>ویدیوهای اخیراً تحلیل‌شده در سیستم</span>
              </h3>
              <button 
                onClick={() => onNavigate("videos")}
                className="text-xs text-rose-400 hover:text-rose-300 font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>مشاهده آرشیو کامل ({totalAnalyzed})</span>
                <ArrowRight className="h-3.5 w-3.5 transform rotate-180" />
              </button>
            </div>

            {archive.length === 0 ? (
              <div className="text-center py-10 bg-slate-950/40 rounded-xl border border-slate-800/80">
                <p className="text-xs text-slate-500">هنوز ویدیویی در آرشیو کانال ذخیره نشده است.</p>
                <button
                  onClick={() => onNavigate("analyzer")}
                  className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>اولین ویدیوی خود را بهینه‌سازی کنید</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {archive.slice(0, 3).map((video) => (
                  <div
                    key={video.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-950/40 rounded-xl border border-slate-800 hover:border-slate-700 transition"
                  >
                    <div className="space-y-1 text-right mb-3 sm:mb-0">
                      <span className="inline-flex items-center gap-1 text-[9px] bg-slate-900 text-slate-400 px-2 py-0.5 rounded-md border border-slate-800">
                        <Clock className="h-3 w-3" />
                        <span>{video.date}</span>
                      </span>
                      <h4 className="font-bold text-white text-xs leading-snug">{video.topic}</h4>
                      <p className="text-[10px] text-slate-500 line-clamp-1">لحن: {video.input?.tone || "آموزشی"}</p>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      <div className="text-left">
                        <span className="text-[9px] text-slate-500 block font-bold">امتیاز کل</span>
                        <span className={`font-mono font-black text-sm ${
                          (video.score || 85) >= 90 ? "text-emerald-400" : "text-amber-400"
                        }`}>
                          {video.score || 85}/۱۰۰
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          onLoadVideo(video);
                          onNavigate("analyzer");
                        }}
                        className="p-2 bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white rounded-xl transition cursor-pointer flex items-center justify-center"
                        title="بارگذاری متادیتا"
                      >
                        <Play className="h-3.5 w-3.5 transform rotate-180" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Right Column (5 cols): Warnings & Health Rules Checklist */}
        <div className="lg:col-span-4 space-y-6">

          {/* Real YouTube OAuth Connection Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
              <Youtube className="h-4.5 w-4.5 text-red-500" />
              <span>اتصال یوتیوب پرشین مدیکس</span>
            </h3>
            
            {/* Disconnected state */}
            {ytStatus.status === "DISCONNECTED" && (
              <div className="space-y-3">
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-center text-xs text-slate-400">
                  <p className="font-semibold text-slate-300">درگاه یوتیوب غیرفعال است</p>
                  <p className="text-[10px] text-slate-500 mt-1">جهت واکشی ویدیوها و انتشار خودکار متادیتا، کانال یوتیوب پرشین مدیکس را متصل کنید.</p>
                </div>
                <button
                  type="button"
                  onClick={onConnectYoutube}
                  className="w-full bg-red-600 hover:bg-red-500 text-white rounded-xl py-2.5 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-red-950/20"
                >
                  <Youtube className="h-4 w-4" />
                  <span>CONNECT PERSIAN MEDICS YOUTUBE</span>
                </button>
                {onDemoLogin && (
                  <button
                    type="button"
                    onClick={onDemoLogin}
                    className="w-full bg-slate-800 hover:bg-slate-750 text-emerald-400 border border-slate-700 hover:border-slate-600 rounded-xl py-2.5 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    <span>اتصال تستی با اکانت دمو پرشین مدیکس</span>
                  </button>
                )}
              </div>
            )}

            {/* Connecting state */}
            {ytStatus.status === "CONNECTING" && (
              <div className="space-y-3 text-center py-4">
                <div className="h-8 w-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                <p className="text-xs text-slate-300 font-semibold">در حال برقراری ارتباط با یوتیوب...</p>
                <p className="text-[10px] text-slate-500">لطفاً صبور باشید، درگاه اتصال در حال آماده‌سازی است.</p>
              </div>
            )}

            {/* Connected state (Success) */}
            {ytStatus.status === "CONNECTED" && ytStatus.channel && (
              <div className="space-y-3">
                <div className="p-4 bg-emerald-950/20 border border-emerald-900/30 rounded-xl flex items-start gap-3">
                  {ytStatus.channel.thumbnail && (
                    <img 
                      src={ytStatus.channel.thumbnail} 
                      className="w-10 h-10 rounded-full border-2 border-emerald-500 shrink-0" 
                      alt="Thumbnail"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <div className="space-y-1 text-right">
                    <span className="font-bold text-white text-xs block">{ytStatus.channel.title}</span>
                    <span className="text-[10px] text-emerald-400 font-semibold block flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      <span>PERSIAN MEDICS YOUTUBE CONNECTED</span>
                    </span>
                    <span className="text-[9px] text-slate-400 block font-mono">ID: {ytStatus.channel.id}</span>
                  </div>
                </div>

                {/* Live Channel Stats */}
                <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-950 rounded-xl border border-slate-800 text-center text-[10px]">
                  <div>
                    <span className="text-slate-500 block">مشترکین</span>
                    <span className="font-mono font-bold text-white">
                      {parseInt(ytStatus?.channel?.subscriberCount || "0").toLocaleString("fa-IR")}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">کل بازدیدها</span>
                    <span className="font-mono font-bold text-white">
                      {parseInt(ytStatus?.channel?.viewCount || "0").toLocaleString("fa-IR")}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">تعداد ویدیو</span>
                    <span className="font-mono font-bold text-white">
                      {parseInt(ytStatus?.channel?.videoCount || "0").toLocaleString("fa-IR")}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onDisconnectYoutube}
                  className="w-full bg-slate-800 hover:bg-red-950/30 border border-slate-700 hover:border-red-900/40 text-slate-300 hover:text-red-400 rounded-xl py-2 text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>قطع اتصال کانال</span>
                </button>
              </div>
            )}

            {/* Wrong Channel (mismatch) */}
            {ytStatus.status === "WRONG_CHANNEL" && ytStatus.channel && (
              <div className="space-y-3">
                <div className="p-4 bg-red-950/20 border border-red-900/30 rounded-xl text-right">
                  <div className="flex items-start gap-3">
                    {ytStatus.channel.thumbnail && (
                      <img 
                        src={ytStatus.channel.thumbnail} 
                        className="w-10 h-10 rounded-full border-2 border-red-500 shrink-0" 
                        alt="Thumbnail"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <div className="space-y-1">
                      <span className="font-bold text-white text-xs block">{ytStatus.channel.title}</span>
                      <span className="text-[10px] text-red-400 font-bold block">مغایر با کانال رسمی پرشین مدیکس</span>
                      <span className="text-[9px] text-slate-400 block font-mono">ID: {ytStatus.channel.id}</span>
                    </div>
                  </div>
                  <div className="mt-3 p-2 bg-red-950/10 rounded-lg border border-red-900/10 text-[10px] text-red-300 leading-relaxed">
                    این سیستم منحصراً برای کانال پرشین مدیکس تنظیم شده است. لطفاً ارتباط را قطع کرده و با حساب کاربری پرشین مدیکس متصل شوید.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onDisconnectYoutube}
                  className="w-full bg-red-950/40 hover:bg-red-900/50 text-red-200 rounded-xl py-2 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>قطع اتصال و تلاش مجدد</span>
                </button>
              </div>
            )}

            {/* Connection Error */}
            {ytStatus.status === "CONNECTION_ERROR" && (
              <div className="space-y-3">
                <div className="p-4 bg-amber-950/20 border border-amber-900/30 rounded-xl text-right text-xs text-amber-300 space-y-1">
                  <p className="font-bold">خطا در ارتباط با یوتیوب</p>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    {ytStatus.error || "بارگیری مجدد اطلاعات کانال با خطا مواجه شد. ممکن است توکن شما منقضی شده باشد."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onConnectYoutube}
                  className="w-full bg-amber-600 hover:bg-amber-500 text-white rounded-xl py-2.5 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-950/20"
                >
                  <Youtube className="h-4 w-4" />
                  <span>تلاش مجدد برای اتصال</span>
                </button>
                <button
                  type="button"
                  onClick={onDisconnectYoutube}
                  className="w-full bg-slate-800 text-slate-300 rounded-xl py-1.5 text-xs font-semibold transition cursor-pointer"
                >
                  <span>حذف اطلاعات اتصال</span>
                </button>
              </div>
            )}
          </div>

          {/* Alert Widget: Needs Attention */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
              <ShieldAlert className="h-4.5 w-4.5 text-amber-500" />
              <span>پایش اخطارها و انطباق سلامت</span>
            </h3>

            {videosWithIssues.length === 0 ? (
              <div className="p-4 bg-emerald-950/20 border border-emerald-900/30 rounded-xl text-emerald-400 text-center text-xs">
                <p className="font-bold">هیچ ریسک یا تداخل سئویی ثبت نشده است.</p>
                <p className="text-[10px] text-slate-400 mt-1">کلیه ویدیوهای آنالیز شده شما در وضعیت «آماده انتشار» هستند.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[10px] text-slate-400 leading-normal">
                  ویدیوهای زیر دارای امتیازی کمتر از ۹۰ هستند و احتمالاً شامل مواردی چون ضعف متنی یا ریسک کلمات ممنوعه می‌باشند:
                </p>
                <div className="space-y-2">
                  {videosWithIssues.slice(0, 3).map((video) => (
                    <div key={video.id} className="p-3 bg-amber-950/15 border border-amber-900/25 rounded-xl flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <h4 className="font-bold text-amber-200 text-xs line-clamp-1">{video.topic}</h4>
                        <p className="text-[9px] text-slate-400">ریسک: بررسی مجدد مراجع علمی یا عدم همپوشانی کلمات کلیدی.</p>
                        <button
                          onClick={() => {
                            onLoadVideo(video);
                            onNavigate("analyzer");
                          }}
                          className="text-[9px] text-rose-400 font-bold hover:underline cursor-pointer"
                        >
                          اصلاح متادیتا با هوش مصنوعی ←
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* YouTube Health Policies Info */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
              <AlertTriangle className="h-4.5 w-4.5 text-rose-500" />
              <span>راهنمای سلامت یوتیوب (Health Policies)</span>
            </h3>

            <div className="space-y-3 text-[11px] text-slate-400 leading-relaxed">
              <p>
                به عنوان یک رسانه مرجع پزشکی، الگوریتم‌های یوتیوب حساسیت بسیار شدیدی بر روی کانال‌های حوزه سلامت دارند. پرشین مدیکس همواره باید موارد زیر را رعایت کند:
              </p>
              <ul className="list-disc pr-4 space-y-2 text-slate-300">
                <li>**عدم ارائه تشخیص‌های قطعی کاذب:** ادعای تشخیص بیماری فقط از روی علائم ساده ویدیویی ممنوع است.</li>
                <li>**تائید علمی روش‌های خانگی:** هرگز از عبارت «درمان تضمینی خانگی» استفاده نکنید؛ بگویید «درمان‌های کمکی».</li>
                <li>**دیسکلیمِر مسئولیت:** هر ویدیو در دیسکریپشن خود باید بیانیه سلب مسئولیت داشته باشد (تولید شده خودکار در بخش تحلیلور سئو).</li>
              </ul>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
