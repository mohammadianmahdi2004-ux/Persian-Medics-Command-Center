export interface TitleOption {
  text: string;
  type: string;
  explanation: string;
}

export interface DescriptionData {
  intro: string;
  chapters: string;
  body: string;
  channelInfo: string;
  disclaimer: string;
}

export interface ThumbnailData {
  aiPrompt: string;
  farsiPrompt?: string;
  designerSuggestions: string;
}

export interface SimilarVideo {
  title: string;
  successTips: string[];
  views?: string;
}

export interface AbThumbnailConcept {
  conceptName: string;
  visualDescription: string;
  textOverlay: string;
}

export interface UsageMetadata {
  promptTokenCount: number;
  candidatesTokenCount: number;
  totalTokenCount: number;
  isOfflineFallback?: boolean;
  isImageGeneration?: boolean;
}

export interface SeoResult {
  targetAudience: string;
  seoAnalysis: string;
  titles: TitleOption[];
  description: DescriptionData;
  tags: string[];
  hashtags: string[];
  similarVideos: SimilarVideo[];
  thumbnailPrompts: ThumbnailData;
  recoveredFromQuota?: boolean;
  isDemoFallback?: boolean;
  originalQuotaError?: string;
  usageMetadata?: UsageMetadata;
  
  // NEW Advanced Features for the Complete AI Engine
  goldenHook?: string;
  audienceRetentionTips?: string;
  contentGaps?: string[];
  abThumbnailConcepts?: AbThumbnailConcept[];

  // Persian Medics Structured SEO Engine properties
  topicAnalysis?: string;
  searchIntent?: string;
  keywordStrategy?: {
    primary: string;
    secondary: string;
    variations: string;
    longTail: string;
    importance: string;
  };
  medicalSafetyAnalysis?: {
    guidelinesCompliance: string;
    unsupportedClaims: string[];
    fearMongeringWording: string[];
    checklistIssues: string[];
    safetyScore: number;
  };
  scoreBreakdown?: {
    titleQuality: number;
    searchIntentFit: number;
    keywordStrategy: number;
    descriptionQuality: number;
    channelFit: number;
    medicalSafety: number;
  };
  overallScore?: number;
}

export interface ShortsTitleOption {
  text: string;
  hookType: string;
  explanation: string;
}

export interface ShortsSeoResult {
  titles: ShortsTitleOption[];
  description: string;
  tags: string[];
  hashtags: string[];
  isOfflineFallback?: boolean;
  recoveredFromQuota?: boolean;
  usageMetadata?: UsageMetadata;
}

export interface AnalysisInput {
  videoTopic: string;
  draftDetails: string;
  tone: string;
  keywords: string;
  duration: string;
  channelName?: string;
  channelNiche?: string;
  youtubeUrl?: string;
}

export interface RankedTagItem {
  rank: number;
  tag: string;
  powerScore: number;
  searchVolume: "عالی" | "خیلی بالا" | "بالا" | "متوسط";
  competition: "کم" | "متوسط" | "رقابتی";
  category: string;
}

export interface CommentReplyRequest {
  comment: string;
  videoTopic?: string;
  videoTitle?: string;
  commentType?: "auto" | "appreciation" | "educational_question" | "medical_consultation" | "video_idea" | "troll_criticism";
  model?: string;
}

export interface CommentReplyResponse {
  reply: string;
  detectedType: "appreciation" | "educational_question" | "medical_consultation" | "video_idea" | "troll_criticism";
  detectedTypeFarsi: string;
  keyMedicalTermsUsed: string[];
  hasMedicalDisclaimer: boolean;
  modelUsed: string;
  tokensUsed?: number;
}

export interface SavedCommentInteraction {
  id: string;
  comment: string;
  reply: string;
  videoTopic?: string;
  detectedType: string;
  timestamp: number;
}

export interface SavedAnalysis {
  id: string;
  timestamp: number;
  title: string;
  input: AnalysisInput;
  result: SeoResult;
  customTags?: string[];
  deletedTags?: string[];
}

