import React, { useState, useEffect } from "react";
import { 
  Stethoscope, 
  LayoutDashboard, 
  FileVideo, 
  Cpu, 
  Award, 
  Settings, 
  Coins, 
  Menu, 
  X,
  Youtube,
  MessageSquare
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import { SeoResult, AnalysisInput, SavedAnalysis, ShortsSeoResult } from "./types";
import { extractAndCompressAudio, extractVideoFrames } from "./utils/audio";

import { DashboardView } from "./components/DashboardView";
import { VideosView } from "./components/VideosView";
import { SeoAnalyzerView } from "./components/SeoAnalyzerView";
import { CommentAdminView } from "./components/CommentAdminView";
import { BrainView } from "./components/BrainView";
import { SettingsView } from "./components/SettingsView";

export default function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "videos" | "analyzer" | "comments" | "brain" | "settings">("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Archive & Input States
  const [archive, setArchive] = useState<SavedAnalysis[]>(() => {
    const saved = localStorage.getItem("persian_medics_archive");
    return saved ? JSON.parse(saved) : [];
  });

  const [input, setInput] = useState<AnalysisInput>({
    videoTopic: "",
    draftDetails: "",
    tone: "آموزشی و علمی (با لحن صمیمی و جذاب)",
    keywords: "",
    duration: "10"
  });

  const [selectedModel, setSelectedModel] = useState("gemini-3.7-flash");
  
  // Results states
  const [result, setResult] = useState<SeoResult | null>(null);
  const [shortsResult, setShortsResult] = useState<ShortsSeoResult | null>(null);

  // Token Quota states
  const [totalQuota, setTotalQuota] = useState<number>(() => {
    const saved = localStorage.getItem("pm_total_quota");
    return saved ? parseInt(saved, 10) : 1000000;
  });
  const [spentTokens, setSpentTokens] = useState<number>(() => {
    const saved = localStorage.getItem("pm_spent_tokens");
    return saved ? parseInt(saved, 10) : 124500;
  });
  const [tokenHistory, setTokenHistory] = useState<any[]>(() => {
    const saved = localStorage.getItem("pm_token_history");
    return saved ? JSON.parse(saved) : [
      { id: "tx-1", action: "آنالیز اولیه سئو کبد چرب", modelUsed: "gemini-3.7-flash", tokens: 14500, timestamp: Date.now() - 3600000 },
      { id: "tx-2", action: "پیشنهاد عنوان درمان تنبلی تخمدان", modelUsed: "gemini-3.7-flash", tokens: 8200, timestamp: Date.now() - 7200000 }
    ];
  });

  // Loading and Transcribing states
  const [isLoading, setIsLoading] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [fileMimeType, setFileMimeType] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [visualFrames, setVisualFrames] = useState<string[]>([]);
  const [transcriptionError, setTranscriptionError] = useState<string | null>(null);

  // Real-time YouTube Connection Status State
  const [ytStatus, setYtStatus] = useState<any>({
    isConnected: false,
    status: "DISCONNECTED",
    channel: null,
    expectedChannelId: ""
  });

  const fetchYtStatus = async () => {
    try {
      const res = await fetch("/api/youtube/status");
      if (res.ok) {
        const data = await res.json();
        setYtStatus(data);
      }
    } catch (err) {
      console.error("Error fetching YouTube status:", err);
    }
  };

  useEffect(() => {
    fetchYtStatus();
  }, []);

  // Listener for OAuth success/error messages from callback window popup
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith(".run.app") && !origin.includes("localhost") && !origin.includes("127.0.0.1")) {
        return;
      }
      if (event.data?.type === "OAUTH_AUTH_SUCCESS") {
        fetchYtStatus();
      }
      if (event.data?.type === "OAUTH_AUTH_ERROR") {
        alert(`خطا در احراز هویت یوتیوب: ${event.data.error || "نامعلوم"}`);
        fetchYtStatus();
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const handleConnectYoutube = async (writeAccess = false) => {
    setYtStatus((prev: any) => ({
      ...prev,
      status: "CONNECTING",
      error: undefined
    }));

    try {
      // Simulate/ensure a brief connecting feedback duration for the user
      await new Promise(resolve => setTimeout(resolve, 800));

      const res = await fetch(`/api/youtube/auth-url${writeAccess ? "?writeAccess=true" : ""}`);
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "تنظیمات اتصال یوتیوب هنوز پیکربندی نشده است. (YouTube connection is not configured yet.)");
      }
      const { url } = await res.json();
      
      const width = 600;
      const height = 700;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;
      
      const popup = window.open(
        url,
        "youtube_oauth_popup",
        `width=${width},height=${height},top=${top},left=${left}`
      );
      
      if (!popup) {
        alert("باز شدن پاپ‌آپ مسدود شده است. لطفا پاپ‌آپ‌ها را برای این صفحه مجاز کنید.");
      }

      // Refresh status after popup is opened or when state gets updated
      await fetchYtStatus();
    } catch (error: any) {
      const errMsg = error.message || "تنظیمات اتصال یوتیوب هنوز پیکربندی نشده است. (YouTube connection is not configured yet.)";
      setYtStatus((prev: any) => ({
        ...prev,
        isConnected: false,
        status: "CONNECTION_ERROR",
        error: errMsg
      }));
      alert(errMsg);
    }
  };

  const handleDemoLogin = async () => {
    try {
      const res = await fetch("/api/youtube/demo-login", { method: "POST" });
      if (res.ok) {
        await fetchYtStatus();
        alert("حساب یوتیوب پرشین مدیکس به عنوان دمو متصل شد. هم‌اکنون می‌توانید تمامی امکانات را تست کنید!");
      } else {
        alert("خطا در ورود به حساب آزمایشی.");
      }
    } catch (err) {
      console.error("Error logging in as demo:", err);
      alert("خطای شبکه در اتصال دمو.");
    }
  };

  const handleDisconnectYoutube = async () => {
    if (!confirm("آیا از قطع اتصال حساب یوتیوب اطمینان دارید؟")) {
      return;
    }
    try {
      const res = await fetch("/api/youtube/disconnect", { method: "POST" });
      if (res.ok) {
        setYtStatus({
          isConnected: false,
          status: "DISCONNECTED",
          channel: null,
          expectedChannelId: ytStatus.expectedChannelId
        });
        alert("اتصال حساب یوتیوب قطع شد.");
      } else {
        alert("خطا در قطع ارتباط.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Sync to LocalStorage
  useEffect(() => {
    localStorage.setItem("persian_medics_archive", JSON.stringify(archive));
  }, [archive]);

  useEffect(() => {
    localStorage.setItem("pm_total_quota", totalQuota.toString());
  }, [totalQuota]);

  useEffect(() => {
    localStorage.setItem("pm_spent_tokens", spentTokens.toString());
  }, [spentTokens]);

  useEffect(() => {
    localStorage.setItem("pm_token_history", JSON.stringify(tokenHistory));
  }, [tokenHistory]);

  const addTokenTransaction = (action: string, modelUsed: string, tokens: number) => {
    const newTx = {
      id: `tx-${Math.random().toString(36).substring(2, 9)}`,
      action,
      modelUsed,
      tokens,
      timestamp: Date.now()
    };
    setTokenHistory(prev => [newTx, ...prev]);
    setSpentTokens(prev => prev + tokens);
  };

  const handleResetQuota = () => {
    setSpentTokens(0);
    setTokenHistory([]);
  };

  const handleRechargeQuota = () => {
    setTotalQuota(prev => prev + 1000000);
  };

  const handleFileSelect = async (file: File) => {
    setTranscriptionError(null);
    setUploadedFile(file);
    setFileName(file.name);
    setFileSize(file.size);
    setFileMimeType(file.type);
    setIsTranscribing(true);

    const isVideo = file.type.startsWith("video/");
    const isAudio = file.type.startsWith("audio/");

    if (isVideo || isAudio) {
      try {
        const audioResult = await extractAndCompressAudio(file, (status) => {
          console.log("Extraction progress:", status);
        });
        
        if (audioResult) {
          setFileBase64(audioResult.base64);
          setFileMimeType("audio/wav");
          
          // Request transcription from the server
          const response = await fetch("/api/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64: audioResult.base64,
              videoTopic: input.videoTopic || "ویدیو پرشین مدیکس",
              draftDetails: input.draftDetails
            })
          });

          if (response.ok) {
            const data = await response.json();
            if (data.transcription) {
              setInput(prev => ({
                ...prev,
                draftDetails: prev.draftDetails 
                  ? `${prev.draftDetails}\n\n[متن ترنسکرایب شده]:\n${data.transcription}`
                  : data.transcription
              }));
            }
          }
        }
      } catch (err: any) {
        console.error("Transcription pipeline error:", err);
        setTranscriptionError("خطایی در استخراج یا ترجمه صوت رخ داد. اما می‌توانید تحلیل متنی را بدون فایل ادامه دهید.");
      } finally {
        setIsTranscribing(false);
      }
    } else {
      setIsTranscribing(false);
    }
  };

  // Perform full standard video analysis
  const handleAnalyzeStandard = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setProgressText("مرحله ۱: دریافت متن و اطلاعات سناریو...");
    
    try {
      const payload = {
        ...input,
        fileBase64,
        fileMimeType,
        fileName,
        visualFrames,
        model: selectedModel
      };

      setProgressText("مرحله ۲: پردازش داده‌ها در موتور هوش مصنوعی پرشین مدیکس...");
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error("ارتباط با سرور سئو با خطا مواجه شد.");
      }

      const data = await response.json();
      setResult(data);
      setShortsResult(null);
      
      // Charge tokens
      addTokenTransaction("آنالیز کامل سئو و متادیتا", selectedModel, 18400);
    } catch (err) {
      console.error("Standard analysis failed:", err);
      alert("خطایی در انجام آنالیز ویدیو رخ داد. لطفاً فیلدهای ورودی را بررسی نمایید.");
    } finally {
      setIsLoading(false);
      setProgressText("");
    }
  };

  // Perform Shorts analysis
  const handleAnalyzeShorts = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setProgressText("در حال بهینه‌سازی سناریو شورتز با الگوهای وایرال پرشین مدیکس...");

    try {
      const payload = {
        videoTopic: input.videoTopic || "شورتز جدید",
        draftDetails: input.draftDetails,
        tone: input.tone,
        keywords: input.keywords,
        youtubeUrl: input.youtubeUrl,
        model: selectedModel
      };

      const response = await fetch("/api/analyze-shorts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error("خطا در بهینه‌سازی شورت ویدیو");
      }

      const data = await response.json();
      setShortsResult(data);
      setResult(null);

      addTokenTransaction("بهینه‌سازی سئو شورتز", selectedModel, 9500);
    } catch (err) {
      console.error("Shorts analysis failed:", err);
      alert("انجام فرآیند بهینه‌سازی شورتز با خطا مواجه شد.");
    } finally {
      setIsLoading(false);
      setProgressText("");
    }
  };

  const handleSaveToArchive = () => {
    if (!result && !shortsResult) return;

    const newEntry: SavedAnalysis = {
      id: `analysis-${Date.now()}`,
      timestamp: Date.now(),
      title: input.videoTopic || "ویدیو پرشین مدیکس",
      input: { ...input },
      date: new Date().toLocaleDateString("fa-IR"),
      score: result ? 92 : 88,
      result: result || {
        targetAudience: "مخاطبین شورتز حوزه سلامت",
        seoAnalysis: "بهینه شده برای الگوریتم فید شورتز یوتیوب",
        titles: (shortsResult?.titles || []).map(t => ({ text: t.text, type: t.hookType, explanation: t.explanation })),
        description: {
          intro: shortsResult?.description || "",
          chapters: "",
          body: "",
          channelInfo: "",
          disclaimer: "بیانیه سلب مسئولیت پزشکی پرشین مدیکس: اطلاعات این ویدیو صرفاً جنبه آموزشی دارد."
        },
        tags: shortsResult?.tags || [],
        hashtags: shortsResult?.hashtags || [],
        similarVideos: [],
        thumbnailPrompts: { aiPrompt: "", designerSuggestions: "" }
      } as any
    } as any;

    setArchive(prev => [newEntry, ...prev]);
    alert("پکیج سئوی این ویدیو با موفقیت در آرشیو کانال ذخیره شد!");
  };

  const handleDeleteVideo = (id: string) => {
    setArchive(prev => prev.filter(item => item.id !== id));
  };

  const handleLoadVideo = (entry: SavedAnalysis) => {
    setInput(entry.input);
    if (entry.result.titles && entry.result.titles[0] && (entry.result.titles[0] as any).hookType) {
      // Shorts
      setShortsResult({
        titles: entry.result.titles.map(t => ({ text: t.text, hookType: t.type, explanation: t.explanation })),
        description: entry.result.description.intro,
        tags: entry.result.tags,
        hashtags: entry.result.hashtags
      });
      setResult(null);
    } else {
      setResult(entry.result);
      setShortsResult(null);
    }
  };

  const handleReset = () => {
    setInput({
      videoTopic: "",
      draftDetails: "",
      tone: "آموزشی و علمی (با لحن صمیمی و جذاب)",
      keywords: "",
      duration: "10"
    });
    setResult(null);
    setShortsResult(null);
    setUploadedFile(null);
    setFileBase64(null);
    setFileMimeType(null);
    setFileName(null);
    setVisualFrames([]);
  };

  // Navigations links
  const navLinks = [
    { id: "dashboard", label: "داشبورد", icon: LayoutDashboard },
    { id: "videos", label: "ویدیوها", icon: FileVideo },
    { id: "analyzer", label: "آنالیزور سئو", icon: Cpu },
    { id: "comments", label: "پاسخ‌دهنده کامنت‌ها", icon: MessageSquare },
    { id: "brain", label: "مغز پرشین مدیکس AI", icon: Award },
    { id: "settings", label: "تنظیمات", icon: Settings }
  ] as const;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-rose-500/30 selection:text-white" dir="rtl">
      {/* Top Professional Command Header */}
      <header className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
            className="p-1.5 hover:bg-slate-900 rounded-lg lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-rose-500 to-rose-700 flex items-center justify-center text-white shadow-lg shadow-rose-950/20">
            <Stethoscope className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <h1 className="font-black text-sm text-white tracking-wide">اتاق فرمان پرشین مدیکس</h1>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Persian Medics Command Center</p>
          </div>
        </div>

        {/* Quick Token Indicator */}
        <div className="hidden sm:flex items-center gap-3 bg-slate-900 border border-slate-800 px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-300">
          <Coins className="h-4 w-4 text-amber-500" />
          <span>سهمیه هوش مصنوعی:</span>
          <span className="font-mono font-black text-rose-500">
            {(Math.max(0, (totalQuota || 0) - (spentTokens || 0))).toLocaleString("fa-IR")}
          </span>
          <span className="text-[10px] text-slate-500 font-normal">توکن باقی‌مانده</span>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 bg-slate-950 border-l border-slate-800 p-6 space-y-6">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block px-3">بخش‌های اتاق فرمان:</span>
            <nav className="space-y-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = activeTab === link.id;
                
                return (
                  <button
                    key={link.id}
                    onClick={() => setActiveTab(link.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold transition text-right cursor-pointer ${
                      isActive 
                        ? "bg-rose-600/10 border border-rose-500/20 text-rose-400" 
                        : "text-slate-400 hover:text-white hover:bg-slate-900/40"
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                    <span>{link.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.5 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-black z-40 lg:hidden"
              />
              <motion.aside 
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", bounce: 0, duration: 0.3 }}
                className="fixed top-0 right-0 h-full w-64 bg-slate-950 border-l border-slate-800 p-6 space-y-6 z-50 lg:hidden"
              >
                <div className="flex justify-between items-center pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Stethoscope className="h-5 w-5 text-rose-500" />
                    <span className="font-bold text-xs">پرشین مدیکس</span>
                  </div>
                  <button onClick={() => setMobileMenuOpen(false)} className="p-1 hover:bg-slate-900 rounded-lg">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="space-y-1.5">
                  {navLinks.map((link) => {
                    const Icon = link.icon;
                    const isActive = activeTab === link.id;
                    
                    return (
                      <button
                        key={link.id}
                        onClick={() => {
                          setActiveTab(link.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold transition text-right cursor-pointer ${
                          isActive 
                            ? "bg-rose-600/10 border border-rose-500/20 text-rose-400" 
                            : "text-slate-400 hover:text-white hover:bg-slate-900/40"
                        }`}
                      >
                        <Icon className="h-4.5 w-4.5" />
                        <span>{link.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main Work Area */}
        <main className="flex-1 p-6 lg:p-8 max-w-7xl mx-auto overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {(activeTab === "analyzer" || activeTab === "brain" || activeTab === "videos") && ytStatus.status === "WRONG_CHANNEL" ? (
                <div className="bg-slate-900 border border-red-950/40 rounded-3xl p-8 max-w-2xl mx-auto my-12 text-center space-y-6 shadow-2xl">
                  <div className="mx-auto h-16 w-16 bg-red-950/40 border border-red-500 rounded-full flex items-center justify-center text-red-400">
                    <Youtube className="h-8 w-8" />
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-xl font-extrabold text-white">خطای تایید هویت کانال یوتیوب</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      کاربر گرامی، حساب یوتیوب متصل شده با شناسه کانال رسمی **Persian Medics** همخوانی ندارد. 
                      به دلیل حساسیت‌های امنیتی، دسترسی به بخش‌های مدیریتی سیستم به حالت تعلیق درآمده است.
                    </p>
                  </div>
                  <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 text-right space-y-1 font-mono text-xs text-slate-400">
                    <div>کانال متصل شده: <span className="text-red-400 font-bold">{ytStatus.channel?.title || "نامشخص"}</span></div>
                    <div>شناسه متصل شده: <span className="text-red-400 font-bold">{ytStatus.channel?.id || "نامشخص"}</span></div>
                    <div>شناسه رسمی پرشین مدیکس: <span className="text-emerald-400 font-bold">{ytStatus.expectedChannelId}</span></div>
                  </div>
                  <div className="flex gap-4 justify-center pt-2">
                    <button
                      onClick={() => setActiveTab("settings")}
                      className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition cursor-pointer"
                    >
                      تنظیمات درگاه یوتیوب
                    </button>
                    <button
                      onClick={handleDisconnectYoutube}
                      className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-lg shadow-red-950/20"
                    >
                      قطع اتصال و تغییر حساب
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {activeTab === "dashboard" && (
                    <DashboardView 
                      archive={archive} 
                      onNavigate={(tab) => setActiveTab(tab)}
                      onLoadVideo={(video) => handleLoadVideo(video)}
                      ytStatus={ytStatus}
                      onConnectYoutube={handleConnectYoutube}
                      onDisconnectYoutube={handleDisconnectYoutube}
                      onDemoLogin={handleDemoLogin}
                    />
                  )}

                  {activeTab === "videos" && (
                    <VideosView 
                      archive={archive} 
                      onLoadVideo={(video) => handleLoadVideo(video)}
                      onDeleteVideo={(id) => handleDeleteVideo(id)}
                      onNavigate={(tab) => setActiveTab(tab)}
                      ytStatus={ytStatus}
                      onConnectYoutube={handleConnectYoutube}
                      onSelectForAnalysis={(video) => {
                        setInput({
                          videoTopic: video.title || "",
                          draftDetails: video.description || "",
                          tone: "آموزشی و علمی (با لحن صمیمی و جذاب)",
                          keywords: (video.tags || []).join(", "),
                          duration: video.duration ? video.duration.split(":")[0] || "15" : "15",
                          channelName: ytStatus.channel?.title || "پرشین مدیکس | Persian Medics",
                          channelNiche: "پزشکی و سلامتی",
                          youtubeUrl: `https://www.youtube.com/watch?v=${video.id}`
                        });
                        setResult(null);
                        setShortsResult(null);
                        setActiveTab("analyzer");
                      }}
                    />
                  )}

                  {activeTab === "analyzer" && (
                    <SeoAnalyzerView 
                      input={input}
                      onChangeInput={(field, val) => setInput(prev => ({ ...prev, [field]: val }))}
                      selectedModel={selectedModel}
                      onChangeModel={(model) => setSelectedModel(model)}
                      onAnalyze={handleAnalyzeStandard}
                      onAnalyzeShorts={handleAnalyzeShorts}
                      isLoading={isLoading}
                      progressText={progressText}
                      result={result}
                      shortsResult={shortsResult}
                      onSaveToArchive={handleSaveToArchive}
                      onReset={handleReset}
                      uploadedFile={uploadedFile}
                      onFileSelect={handleFileSelect}
                      isTranscribing={isTranscribing}
                      transcriptionError={transcriptionError}
                      ytStatus={ytStatus}
                      onConnectYoutube={handleConnectYoutube}
                      onRefreshYtStatus={fetchYtStatus}
                    />
                  )}

                  {activeTab === "comments" && (
                    <CommentAdminView 
                      currentVideoTopic={input.videoTopic || "آموزش پزشکی و سلامت پرشین مدیکس"}
                      selectedModel={selectedModel}
                      onAddTokens={(toks) => addTokenTransaction("پاسخ هوشمند به کامنت یوتیوب", selectedModel, toks)}
                    />
                  )}

                  {activeTab === "brain" && (
                    <BrainView />
                  )}

                  {activeTab === "settings" && (
                    <SettingsView 
                      totalQuota={totalQuota}
                      spentTokens={spentTokens}
                      onResetQuota={handleResetQuota}
                      onRechargeQuota={handleRechargeQuota}
                      tokenHistory={tokenHistory}
                      ytStatus={ytStatus}
                      onConnectYoutube={handleConnectYoutube}
                      onDisconnectYoutube={handleDisconnectYoutube}
                      onRefreshYtStatus={fetchYtStatus}
                      onDemoLogin={handleDemoLogin}
                    />
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
