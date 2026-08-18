import React from "react";
import { 
  FileVideo, 
  Play, 
  Clock, 
  Award, 
  Search, 
  ArrowRight, 
  Eye, 
  Heart, 
  MessageSquare, 
  Calendar, 
  Sparkles, 
  Lock, 
  Globe, 
  EyeOff, 
  HelpCircle,
  RefreshCw
} from "lucide-react";
import { SavedAnalysis } from "../types";

interface VideosViewProps {
  archive: SavedAnalysis[];
  onLoadVideo: (entry: SavedAnalysis) => void;
  onDeleteVideo: (id: string) => void;
  onNavigate: (tab: "dashboard" | "videos" | "analyzer" | "brain" | "settings") => void;
  ytStatus: {
    isConnected: boolean;
    status: "CONNECTED" | "WRONG_CHANNEL" | "CONNECTION_ERROR" | "DISCONNECTED";
    channel: {
      id: string;
      title: string;
      description: string;
      thumbnail: string;
      subscriberCount?: string;
      viewCount?: string;
      videoCount?: string;
    } | null;
    expectedChannelId: string;
    error?: string;
  };
  onConnectYoutube: () => Promise<void>;
  onSelectForAnalysis: (video: any) => void;
}

export const VideosView: React.FC<VideosViewProps> = ({
  archive,
  onLoadVideo,
  onDeleteVideo,
  onNavigate,
  ytStatus,
  onConnectYoutube,
  onSelectForAnalysis,
}) => {
  const [videos, setVideos] = React.useState<any[]>([]);
  const [nextPageToken, setNextPageToken] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isLoadingMore, setIsLoadingMore] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<"newest" | "oldest" | "views_desc" | "views_asc">("newest");
  const [selectedVideo, setSelectedVideo] = React.useState<any | null>(null);

  const fetchVideos = async (token?: string, append = false) => {
    if (token) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
      setError(null);
    }

    try {
      const url = `/api/youtube/videos?limit=12${token ? `&pageToken=${token}` : ""}`;
      const res = await fetch(url);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "خطا در دریافت ویدیوها از یوتیوب");
      }
      const data = await res.json();
      
      if (append) {
        setVideos(prev => {
          const existingIds = new Set(prev.map(v => v.id));
          const newVideos = (data.videos || []).filter((v: any) => !existingIds.has(v.id));
          return [...prev, ...newVideos];
        });
      } else {
        setVideos(data.videos || []);
      }
      setNextPageToken(data.nextPageToken || null);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "خطا در ارتباط با سرور یا دریافت ویدیوهای یوتیوب");
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  React.useEffect(() => {
    if (ytStatus.isConnected) {
      fetchVideos();
    }
  }, [ytStatus.isConnected]);

  // Client-side filtering & sorting of retrieved videos
  const processedVideos = React.useMemo(() => {
    let result = [...videos];

    // 1. Search filter
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      result = result.filter(v => 
        (v.title || "").toLowerCase().includes(q) || 
        (v.description || "").toLowerCase().includes(q)
      );
    }

    // 2. Sorting
    result.sort((a, b) => {
      if (sortBy === "newest") {
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      }
      if (sortBy === "oldest") {
        return new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime();
      }
      if (sortBy === "views_desc") {
        return (b.views || 0) - (a.views || 0);
      }
      if (sortBy === "views_asc") {
        return (a.views || 0) - (b.views || 0);
      }
      return 0;
    });

    return result;
  }, [videos, searchQuery, sortBy]);

  // Format date helper
  const formatDate = (isoStr: string) => {
    try {
      return new Date(isoStr).toLocaleDateString("fa-IR", {
        year: "numeric",
        month: "long",
        day: "numeric"
      });
    } catch (e) {
      return isoStr;
    }
  };

  // Helper for privacy status render
  const renderPrivacyBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case "public":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-2 py-0.5 rounded-full">
            <Globe className="h-3 w-3" />
            <span>عمومی (Public)</span>
          </span>
        );
      case "unlisted":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] bg-amber-500/10 border border-amber-500/30 text-amber-400 px-2 py-0.5 rounded-full">
            <Lock className="h-3 w-3" />
            <span>غیرلیست‌شده</span>
          </span>
        );
      case "private":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] bg-rose-500/10 border border-rose-500/30 text-rose-400 px-2 py-0.5 rounded-full">
            <EyeOff className="h-3 w-3" />
            <span>خصوصی (Private)</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[10px] bg-slate-500/10 border border-slate-500/30 text-slate-400 px-2 py-0.5 rounded-full">
            <HelpCircle className="h-3 w-3" />
            <span>{status || "نامشخص"}</span>
          </span>
        );
    }
  };

  // 1. Connection-Required State
  if (!ytStatus.isConnected) {
    return (
      <div className="space-y-6" id="videos-view-disconnected">
        <div className="bg-gradient-to-l from-slate-900 via-slate-900/90 to-rose-950/20 rounded-2xl border border-slate-800 p-6 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500">
              <FileVideo className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-white">مدیریت ویدیوهای پرشین مدیکس</h3>
              <p className="text-xs text-slate-400 mt-1">اتصال به کانال رسمی یوتیوب جهت مدیریت، بررسی و بهینه‌سازی حرفه‌ای سئو</p>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center max-w-2xl mx-auto shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-48 h-48 bg-rose-500/5 rounded-full blur-3xl pointer-events-none"></div>
          <FileVideo className="h-16 w-16 text-slate-700 mx-auto mb-6" />
          <h4 className="font-extrabold text-white text-lg mb-3">اتصال به حساب یوتیوب الزامی است</h4>
          <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed mb-8">
            برای استفاده از بخش مدیریت ویدیوها، مشاهده آمار دقیق بازدید، نرخ لایک و تحلیل سئوی زنده ویدیوهای بارگذاری شده، باید ابتدا کانال رسمی پرشین مدیکس را متصل کنید.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={onConnectYoutube}
              className="px-8 py-3 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-sm font-black transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-rose-950/40"
            >
              <Sparkles className="h-4.5 w-4.5" />
              <span>اتصال آنی به یوتیوب</span>
            </button>
            <button
              onClick={() => onNavigate("settings")}
              className="px-8 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-bold transition cursor-pointer"
            >
              تنظیمات درگاه یوتیوب
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Video Detail View
  if (selectedVideo) {
    // Extract hashtags from description
    const hashtags = Array.from(selectedVideo.description.matchAll(/#\S+/g)).map(m => m[0]);

    return (
      <div className="space-y-6" id="video-detail-view">
        {/* Back header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <button
            onClick={() => setSelectedVideo(null)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <ArrowRight className="h-4 w-4" />
            <span>بازگشت به کتابخانه ویدیوها</span>
          </button>
          
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">شناسه ویدیو:</span>
            <code className="text-xs font-mono bg-slate-950 text-slate-400 px-2 py-1 rounded border border-slate-800/80">{selectedVideo.id}</code>
          </div>
        </div>

        {/* Overview Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Visual Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="relative aspect-video rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950 group">
              <img 
                src={selectedVideo.thumbnail} 
                alt={selectedVideo.title}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute bottom-3 right-3 bg-slate-950/80 backdrop-blur border border-slate-800 text-white font-mono text-xs px-2.5 py-1 rounded-lg">
                {selectedVideo.duration}
              </div>
            </div>

            {/* Quick Analytics Stats */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 grid grid-cols-3 gap-3">
              <div className="text-center p-2.5 bg-slate-950/40 rounded-xl border border-slate-800/60">
                <Eye className="h-4 w-4 text-slate-500 mx-auto mb-1.5" />
                <span className="text-[10px] text-slate-500 block">تعداد بازدید</span>
                <span className="text-sm font-mono font-bold text-white">{(selectedVideo.views || 0).toLocaleString("fa-IR")}</span>
              </div>
              <div className="text-center p-2.5 bg-slate-950/40 rounded-xl border border-slate-800/60">
                <Heart className="h-4 w-4 text-slate-500 mx-auto mb-1.5" />
                <span className="text-[10px] text-slate-500 block">تعداد لایک</span>
                <span className="text-sm font-mono font-bold text-white">
                  {selectedVideo.likes !== undefined ? (selectedVideo.likes || 0).toLocaleString("fa-IR") : "نامشخص"}
                </span>
              </div>
              <div className="text-center p-2.5 bg-slate-950/40 rounded-xl border border-slate-800/60">
                <MessageSquare className="h-4 w-4 text-slate-500 mx-auto mb-1.5" />
                <span className="text-[10px] text-slate-500 block">نظرات کاربران</span>
                <span className="text-sm font-mono font-bold text-white">
                  {selectedVideo.comments !== undefined ? (selectedVideo.comments || 0).toLocaleString("fa-IR") : "نامشخص"}
                </span>
              </div>
            </div>
          </div>

          {/* Details & SEO column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  {renderPrivacyBadge(selectedVideo.privacyStatus)}
                  <span className="text-[10px] text-slate-500 font-bold flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>انتشار در: {formatDate(selectedVideo.publishedAt)}</span>
                  </span>
                </div>
                <h3 className="font-extrabold text-lg text-white leading-relaxed">{selectedVideo.title}</h3>
              </div>

              {/* Action Button to Optimize */}
              <div className="p-4 bg-gradient-to-l from-rose-950/20 to-slate-950 rounded-xl border border-rose-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-xs text-rose-400">آماده بهینه‌سازی و بهبود سئو</h4>
                  <p className="text-[10px] text-slate-400 mt-1">عنوان، توضیحات و کلیدواژه‌های این ویدیو را با هوش مصنوعی پزشکی پرشین مدیکس ارتقا دهید</p>
                </div>
                <button
                  onClick={() => onSelectForAnalysis(selectedVideo)}
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-rose-950/30 self-start sm:self-auto"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>آنالیز هوشمند سئوی ویدیو (Analyze)</span>
                </button>
              </div>

              {/* Current Metadata Tabs */}
              <div className="space-y-4 pt-4 border-t border-slate-800/80">
                {/* Description block */}
                <div>
                  <h4 className="font-bold text-xs text-slate-300 mb-2">توضیحات فعلی ویدیو (Current Description)</h4>
                  <div className="bg-slate-950 border border-slate-850/60 rounded-xl p-4 max-h-48 overflow-y-auto text-xs text-slate-400 leading-relaxed whitespace-pre-line text-left" dir="ltr">
                    {selectedVideo.description || "بدون توضیحات"}
                  </div>
                </div>

                {/* Hashtags derived */}
                {hashtags.length > 0 && (
                  <div>
                    <h4 className="font-bold text-xs text-slate-300 mb-2">هشتگ‌های استفاده شده</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {hashtags.map((tag, i) => (
                        <span key={i} className="text-[10px] font-mono font-medium text-rose-400 bg-rose-500/5 border border-rose-500/10 px-2 py-0.5 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tags block */}
                <div>
                  <h4 className="font-bold text-xs text-slate-300 mb-2">برچسب‌های فعلی ویدیو (Current Tags)</h4>
                  {selectedVideo.tags && selectedVideo.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedVideo.tags.map((tag: string, i: number) => (
                        <span key={i} className="text-[10px] font-semibold text-slate-300 bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-lg">
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-slate-500 text-[11px] italic">هیچ تگی ثبت نشده است.</div>
                  )}
                </div>

                {/* Video Identity Panel */}
                <div className="pt-4 border-t border-slate-805/40 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px]">
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/60">
                    <span className="text-slate-500 font-bold block mb-1">نام کانال متصل شده</span>
                    <span className="text-slate-300 font-bold">{ytStatus.channel?.title || "پرشین مدیکس"}</span>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/60">
                    <span className="text-slate-500 font-bold block mb-1">شناسه کانال هدف</span>
                    <span className="text-slate-300 font-mono select-all">{ytStatus.channel?.id || "UC_PERSIAN_MEDICS_CHANNEL_ID"}</span>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. Primary Video Library
  return (
    <div className="space-y-6" id="videos-view-component">
      {/* Banner / Intro with connected channel summary */}
      <div className="bg-gradient-to-l from-slate-900 via-slate-900/90 to-rose-950/20 rounded-2xl border border-slate-800 p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-32 h-32 bg-rose-500/5 rounded-full blur-2xl pointer-events-none"></div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {ytStatus.channel?.thumbnail ? (
              <img 
                src={ytStatus.channel.thumbnail} 
                className="h-12 w-12 rounded-full border border-rose-500/30"
                alt="Channel"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="h-12 w-12 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500">
                <FileVideo className="h-6 w-6" />
              </div>
            )}
            <div>
              <h3 className="font-extrabold text-lg text-white">کتابخانه ویدیوهای {ytStatus.channel?.title || "پرشین مدیکس"}</h3>
              <p className="text-xs text-slate-400 mt-1">مدیریت، بررسی داده‌ها و بهبود هوشمند سئوی ویدیوها</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchVideos()}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition cursor-pointer"
              title="بروزرسانی لیست ویدیوها"
              disabled={isLoading}
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={() => onNavigate("analyzer")}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-lg shadow-rose-950/20"
            >
              <span>تحلیل ویدیوی آفلاین</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mini Stats Bento */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <span className="text-[10px] text-slate-500 font-bold block mb-1">کل ویدیوها</span>
          <span className="text-xl font-mono font-black text-white">
            {ytStatus.channel?.videoCount ? parseInt(ytStatus.channel.videoCount, 10).toLocaleString("fa-IR") : (videos.length || 0).toLocaleString("fa-IR")}
          </span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <span className="text-[10px] text-slate-500 font-bold block mb-1">کل سابسکرایبرهای کانال</span>
          <span className="text-xl font-mono font-black text-white">
            {ytStatus.channel?.subscriberCount ? parseInt(ytStatus.channel.subscriberCount, 10).toLocaleString("fa-IR") : "۰"}
          </span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <span className="text-[10px] text-slate-500 font-bold block mb-1">مجموع کل بازدید کانال</span>
          <span className="text-xl font-mono font-black text-white">
            {ytStatus.channel?.viewCount ? parseInt(ytStatus.channel.viewCount, 10).toLocaleString("fa-IR") : "۰"}
          </span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <span className="text-[10px] text-slate-500 font-bold block mb-1">وضعیت گواهی سلامت</span>
          <span className="text-xs font-bold text-emerald-400 block mt-1">تایید شده یوتیوب</span>
        </div>
      </div>

      {/* Filter and search bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <span className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-slate-500">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            placeholder="جستجو در بین ویدیوها با عنوان یا توضیحات..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-3 pr-9 py-2.5 bg-slate-950 border border-slate-800 focus:border-rose-500 text-white placeholder-slate-500 text-xs rounded-xl focus:outline-none transition"
          />
        </div>

        <div className="flex gap-2 w-full md:w-auto justify-end">
          <span className="text-xs text-slate-500 font-bold self-center">مرتب‌سازی:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-2 bg-slate-950 border border-slate-800 focus:border-rose-500 text-white text-xs rounded-xl focus:outline-none transition cursor-pointer"
          >
            <option value="newest">تاریخ انتشار: جدیدترین</option>
            <option value="oldest">تاریخ انتشار: قدیمی‌ترین</option>
            <option value="views_desc">پربازدیدترین ویدیوها</option>
            <option value="views_asc">کم‌بازدیدترین ویدیوها</option>
          </select>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold p-4 rounded-xl flex items-center justify-between">
          <span>{error}</span>
          <button 
            onClick={() => fetchVideos()} 
            className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg transition text-[10px] cursor-pointer"
          >
            تلاش مجدد
          </button>
        </div>
      )}

      {/* Loading Grid/Table */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 py-12">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-slate-900 border border-slate-800/60 rounded-2xl overflow-hidden animate-pulse">
              <div className="aspect-video bg-slate-950 w-full"></div>
              <div className="p-4 space-y-3">
                <div className="h-4 bg-slate-850 rounded w-3/4"></div>
                <div className="h-3 bg-slate-850 rounded w-1/2"></div>
                <div className="h-6 bg-slate-850 rounded-lg w-1/3 pt-2"></div>
              </div>
            </div>
          ))}
        </div>
      ) : processedVideos.length === 0 ? (
        <div className="text-center py-20 bg-slate-950/40 rounded-2xl border border-slate-800/80">
          <FileVideo className="h-14 w-14 text-slate-700 mx-auto mb-4" />
          <h5 className="font-extrabold text-slate-400 text-sm">هیچ ویدیویی یافت نشد</h5>
          <p className="text-xs text-slate-500 mt-2 max-w-sm mx-auto leading-relaxed">
            {searchQuery.trim() !== "" 
              ? "هیچ ویدیویی با عبارت مورد نظر شما مطابقت ندارد. لطفا عبارت دیگری را جستجو کنید."
              : "هنوز هیچ ویدیویی در این کانال بارگذاری نشده است یا سیستم اجازه دسترسی ندارد."}
          </p>
          {searchQuery.trim() !== "" && (
            <button
              onClick={() => setSearchQuery("")}
              className="mt-4 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
            >
              پاک کردن فیلتر جستجو
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Real Video Cards Library */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {processedVideos.map((video) => (
              <div 
                key={video.id}
                onClick={() => setSelectedVideo(video)}
                className="group bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition duration-300 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  {/* Thumbnail and duration overlay */}
                  <div className="relative aspect-video overflow-hidden bg-slate-950">
                    <img 
                      src={video.thumbnail} 
                      alt={video.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute bottom-2.5 right-2.5 bg-slate-950/80 backdrop-blur text-white font-mono text-[10px] px-2 py-0.5 rounded">
                      {video.duration}
                    </div>
                    <div className="absolute top-2.5 left-2.5">
                      {renderPrivacyBadge(video.privacyStatus)}
                    </div>
                  </div>

                  {/* Body info */}
                  <div className="p-4 space-y-2">
                    <h4 className="font-bold text-xs text-white line-clamp-2 leading-relaxed group-hover:text-rose-400 transition">
                      {video.title}
                    </h4>
                    <p className="text-[10px] text-slate-500 line-clamp-1">
                      {formatDate(video.publishedAt)}
                    </p>
                  </div>
                </div>

                {/* Footer specs */}
                <div className="p-4 pt-0 border-t border-slate-850/40 flex items-center justify-between text-slate-500 text-[10px] font-medium">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      <span>{(video.views || 0).toLocaleString("fa-IR")}</span>
                    </span>
                    {video.likes !== undefined && (
                      <span className="flex items-center gap-1">
                        <Heart className="h-3 w-3" />
                        <span>{(video.likes || 0).toLocaleString("fa-IR")}</span>
                      </span>
                    )}
                  </div>
                  
                  <span className="inline-flex items-center gap-1 text-rose-400 bg-rose-500/5 hover:bg-rose-500/10 px-2 py-1 rounded-lg border border-rose-500/10 font-bold">
                    <span>جزئیات و بهینه‌سازی</span>
                    <ArrowRight className="h-3 w-3 transform rotate-180" />
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Load More Button */}
          {nextPageToken && (
            <div className="text-center pt-4">
              <button
                onClick={() => fetchVideos(nextPageToken, true)}
                disabled={isLoadingMore}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl text-xs font-bold transition flex items-center gap-2 mx-auto disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoadingMore && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                <span>بارگذاری ویدیوهای بیشتر</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
