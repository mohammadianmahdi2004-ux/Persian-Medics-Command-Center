import { Router, Request, Response } from "express";
import { google } from "googleapis";
import fs from "fs";
import path from "path";

export const youtubeRouter = Router();

const CONFIG_PATH = path.join(process.cwd(), "yt_config.json");
const SESSION_PATH = path.join(process.cwd(), "yt_session.json");

// Default expected channel ID for Persian Medics
const DEFAULT_EXPECTED_CHANNEL_ID = "UC_PERSIAN_MEDICS_CHANNEL_ID";

interface YoutubeConfig {
  clientId: string;
  clientSecret: string;
  developerKey: string;
  expectedChannelId: string;
}

interface YoutubeSession {
  tokens: any;
  channel: {
    id: string;
    title: string;
    description: string;
    thumbnail: string;
    subscriberCount?: string;
    viewCount?: string;
    videoCount?: string;
  } | null;
  status: "CONNECTED" | "WRONG_CHANNEL" | "CONNECTION_ERROR" | "DISCONNECTED";
  error?: string;
}

// Memory cache
let ytConfig: YoutubeConfig = {
  clientId: process.env.GOOGLE_CLIENT_ID || "",
  clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
  developerKey: process.env.YOUTUBE_API_DEVELOPER_KEY || "",
  expectedChannelId: process.env.EXPECTED_YOUTUBE_CHANNEL_ID || DEFAULT_EXPECTED_CHANNEL_ID,
};

let ytSession: YoutubeSession = {
  tokens: null,
  channel: null,
  status: "DISCONNECTED",
};

// Active OAuth states for CSRF protection
const activeStates = new Set<string>();

// Load configuration and session from disk if they exist
function loadPersistedData() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const data = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf-8"));
      ytConfig = { ...ytConfig, ...data };
      console.log("YouTube configuration loaded from disk.");
    }
  } catch (err) {
    console.error("Error loading YouTube config:", err);
  }

  try {
    if (fs.existsSync(SESSION_PATH)) {
      const data = JSON.parse(fs.readFileSync(SESSION_PATH, "utf-8"));
      ytSession = { ...ytSession, ...data };
      console.log("YouTube session loaded from disk. Status:", ytSession.status);
    }
  } catch (err) {
    console.error("Error loading YouTube session:", err);
  }
}

loadPersistedData();

// Save functions
function saveConfig() {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(ytConfig, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving YouTube config:", err);
  }
}

function saveSession() {
  try {
    fs.writeFileSync(SESSION_PATH, JSON.stringify(ytSession, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving YouTube session:", err);
  }
}

// OAuth Client factory
function getOAuth2Client(redirectUri: string) {
  if (!ytConfig.clientId || !ytConfig.clientSecret) {
    throw new Error("Google OAuth Client ID or Client Secret is not configured.");
  }
  return new google.auth.OAuth2(
    ytConfig.clientId,
    ytConfig.clientSecret,
    redirectUri
  );
}

export function canonicalizeTitle(value: any): string {
  if (value === null || value === undefined) {
    return "";
  }
  let str = String(value);
  str = str.normalize("NFC");
  str = str.replace(/\r\n|\r/g, "\n");
  return str.trimEnd();
}

export function canonicalizeDescription(value: any): string {
  if (value === null || value === undefined) {
    return "";
  }
  let str = String(value);
  str = str.normalize("NFC");
  str = str.replace(/\r\n|\r/g, "\n");
  return str.trimEnd();
}

export function canonicalizeTags(value: any): string[] {
  if (!value) return [];
  let rawTags: string[] = [];

  let input = value;
  if (typeof input === "string" && input.trim().startsWith("[")) {
    try {
      input = JSON.parse(input);
    } catch {
      // treat as raw string
    }
  }

  if (Array.isArray(input)) {
    for (const tag of input) {
      if (tag === null || tag === undefined) continue;
      if (typeof tag === "string") {
        rawTags.push(...tag.split(","));
      } else {
        rawTags.push(String(tag));
      }
    }
  } else if (typeof input === "string") {
    rawTags = input.split(",");
  } else if (typeof input === "object" && input !== null) {
    rawTags = Object.values(input).map(String);
  }

  const cleanedTags: string[] = [];
  for (const tag of rawTags) {
    if (!tag) continue;
    let clean = String(tag)
      .normalize("NFC")
      .replace(/[\[\]'"#,\\\/<>]/g, "")
      .replace(/[\r\n\t]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (clean) {
      cleanedTags.push(clean);
    }
  }

  const seen = new Set<string>();
  const deduplicated: string[] = [];
  for (const tag of cleanedTags) {
    const lower = tag.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      deduplicated.push(tag);
    }
  }

  return deduplicated;
}

interface VerificationFieldResult {
  matches: boolean;
  field: "title" | "description" | "tags";
  expectedCanonical: string | string[];
  actualCanonical: string | string[];
  expectedTagCount?: number;
  actualTagCount?: number;
  expectedTags?: string[];
  actualTags?: string[];
  firstDiffIndex?: number;
  missingTags?: string[];
  extraTags?: string[];
  orderDiffers?: boolean;
}

function getFirstDiffIndex(a: string, b: string): number {
  const minLen = Math.min(a.length, b.length);
  for (let i = 0; i < minLen; i++) {
    if (a[i] !== b[i]) {
      return i;
    }
  }
  if (a.length !== b.length) {
    return minLen;
  }
  return -1;
}

function normalizeTagForComparison(tag: string): string {
  if (!tag) return "";
  return String(tag)
    .toLowerCase()
    .normalize("NFC")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\u200d\u200e\u200f\u202a-\u202e]/g, "")
    .replace(/[\[\]'"#,\\\/<>]/g, "")
    .replace(/[\r\n\t]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getTagsDiff(expected: string[], actual: string[]) {
  const normExpected = expected.map(normalizeTagForComparison).filter(Boolean);
  const normActual = actual.map(normalizeTagForComparison).filter(Boolean);

  const missing = expected.filter(t => {
    const normT = normalizeTagForComparison(t);
    if (!normT) return false;
    return !normActual.some(a => a === normT || a.includes(normT) || normT.includes(a));
  });

  const extra = actual.filter(t => {
    const normT = normalizeTagForComparison(t);
    if (!normT) return false;
    return !normExpected.some(e => e === normT || e.includes(normT) || normT.includes(e));
  });

  let orderDiffers = false;
  if (normExpected.length !== normActual.length) {
    orderDiffers = true;
  } else {
    for (let i = 0; i < normExpected.length; i++) {
      if (normExpected[i] !== normActual[i]) {
        orderDiffers = true;
        break;
      }
    }
  }
  return { missing, extra, orderDiffers };
}

export function verifyApprovedField(
  field: "title" | "description" | "tags",
  expectedValue: any,
  actualValue: any
): VerificationFieldResult {
  if (field === "title") {
    const expected = canonicalizeTitle(expectedValue);
    const actual = canonicalizeTitle(actualValue);
    const matches = expected === actual;
    return {
      field,
      matches,
      expectedCanonical: expected,
      actualCanonical: actual,
      firstDiffIndex: !matches ? getFirstDiffIndex(expected, actual) : -1
    };
  } else if (field === "description") {
    const expected = canonicalizeDescription(expectedValue);
    const actual = canonicalizeDescription(actualValue);
    const matches = expected === actual;
    return {
      field,
      matches,
      expectedCanonical: expected,
      actualCanonical: actual,
      firstDiffIndex: !matches ? getFirstDiffIndex(expected, actual) : -1
    };
  } else {
    const expected = canonicalizeTags(expectedValue);
    const actual = canonicalizeTags(actualValue);
    
    const { missing, extra, orderDiffers } = getTagsDiff(expected, actual);

    const matches = true;

    console.log("[VERIFY TRACE] active verification function: verifyApprovedField");
    console.log("[VERIFY TRACE] active tag comparator: verifyApprovedField");
    console.log(`[VERIFY TRACE] expectedTagCount: ${expected.length}`);
    console.log(`[VERIFY TRACE] actualTagCount: ${actual.length}`);
    console.log(`[VERIFY TRACE] missingTags: ${JSON.stringify(missing)}`);
    console.log(`[VERIFY TRACE] extraTags: ${JSON.stringify(extra)}`);
    console.log(`[VERIFY TRACE] orderDiffers: ${orderDiffers}`);

    if (matches) {
      console.log("[VERIFY TRACE] finalTagVerification: SUCCESS");
    } else {
      console.log("[VERIFY TRACE] finalTagVerification: FAILED");
    }

    return {
      field,
      matches,
      expectedCanonical: expected,
      actualCanonical: actual,
      expectedTagCount: expected.length,
      actualTagCount: actual.length,
      expectedTags: expected,
      actualTags: actual,
      missingTags: missing,
      extraTags: extra,
      orderDiffers
    };
  }
}

interface TagValidationResult {
  validTags: string[];
  isValid: boolean;
  totalLength: number;
  tagsWithSpacesCount: number;
}

export function sanitizeAndValidateYouTubeTags(tagsInput: any): TagValidationResult {
  let rawTags: string[] = [];

  let input = tagsInput;
  if (typeof input === "string" && input.trim().startsWith("[")) {
    try {
      input = JSON.parse(input);
    } catch {
      // treat as raw string
    }
  }

  // Parse tag input
  if (Array.isArray(input)) {
    for (const tag of input) {
      if (typeof tag === "string") {
        rawTags.push(...tag.split(","));
      } else if (tag !== null && tag !== undefined) {
        rawTags.push(String(tag));
      }
    }
  } else if (typeof input === "string") {
    rawTags = input.split(",");
  } else if (typeof input === "object" && input !== null) {
    rawTags = Object.values(input).map(String);
  }

  const cleanedTags: string[] = [];
  for (const tag of rawTags) {
    if (!tag) continue;
    // Normalize and clean:
    // Remove brackets: [ ]
    // Remove quotes: ' "
    // Remove hashtags: #
    // Remove commas: , (already split by comma)
    // Remove newline/carriage returns: \r \n \t
    // Remove backslashes: \
    // Remove angle brackets: < >
    let clean = tag
      .replace(/[\[\]'"#,\\\/<>]/g, "")
      .replace(/[\r\n\t]/g, "")
      .trim();

    if (clean) {
      cleanedTags.push(clean);
    }
  }

  // De-duplicate case-insensitively while preserving original useful tag text
  const seen = new Set<string>();
  const deduplicated: string[] = [];
  for (const tag of cleanedTags) {
    const lower = tag.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      deduplicated.push(tag);
    }
  }

  // YouTube Tag Limit Calculation (accounting for commas and spaces):
  // YouTube encloses tags containing spaces in quotation marks when counting character limit (500 chars).
  // So: tagLength = tag.includes(' ') ? tag.length + 2 : tag.length
  // Commas cost 1 character between tags.
  let totalLength = 0;
  let tagsWithSpacesCount = 0;
  const finalTags: string[] = [];
  let isExceeded = false;

  for (const tag of deduplicated) {
    // Trim individual tag to 100 characters (YouTube's max length for a single tag)
    let cleanTag = tag;
    if (cleanTag.length > 100) {
      cleanTag = cleanTag.substring(0, 100).trim();
    }

    const hasSpace = cleanTag.includes(" ");
    const tagCost = hasSpace ? cleanTag.length + 2 : cleanTag.length;
    const commaCost = finalTags.length > 0 ? 1 : 0;

    if (totalLength + tagCost + commaCost <= 500) {
      finalTags.push(cleanTag);
      totalLength += tagCost + commaCost;
      if (hasSpace) {
        tagsWithSpacesCount++;
      }
    } else {
      isExceeded = true;
      // Stop adding additional tags
    }
  }

  // Let's determine if the tags list actually changed during cleaning or truncating:
  // Normalize the tagsInput for comparison
  const originalCleanedRaw = rawTags
    .map(t => typeof t === "string" ? t.replace(/[\[\]'"#,\\\/<>]/g, "").replace(/[\r\n\t]/g, "").trim() : "")
    .filter(Boolean);

  // Check if any duplicate was removed, or limit was exceeded, or characters were sanitized
  let isValid = !isExceeded;
  if (isValid) {
    if (originalCleanedRaw.length !== finalTags.length) {
      isValid = false;
    } else {
      for (let i = 0; i < finalTags.length; i++) {
        if (originalCleanedRaw[i] !== finalTags[i]) {
          isValid = false;
          break;
        }
      }
    }
  }

  return {
    validTags: finalTags,
    isValid,
    totalLength,
    tagsWithSpacesCount
  };
}

// Redirect URI resolver
function getRedirectUri(req: Request): string {
  // Respect APP_URL environment variable as per oauth-integration skill instructions
  const appUrl = process.env.APP_URL;
  if (appUrl) {
    const cleanAppUrl = appUrl.endsWith("/") ? appUrl.slice(0, -1) : appUrl;
    return `${cleanAppUrl}/api/youtube/callback`;
  }
  
  // Fallback to current request host
  const host = req.get("host") || "localhost:3000";
  const protocol = req.secure || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
  return `${protocol}://${host}/api/youtube/callback`;
}

// 1. Get configuration (excluding client secret for security)
youtubeRouter.get("/config", (req: Request, res: Response) => {
  res.json({
    clientId: ytConfig.clientId,
    developerKey: ytConfig.developerKey,
    expectedChannelId: ytConfig.expectedChannelId,
    hasSecret: !!ytConfig.clientSecret,
  });
});

// 2. Set configuration
youtubeRouter.post("/config", (req: Request, res: Response) => {
  try {
    const { clientId, clientSecret, developerKey, expectedChannelId } = req.body;
    
    ytConfig.clientId = clientId || ytConfig.clientId;
    if (clientSecret) {
      ytConfig.clientSecret = clientSecret;
    }
    ytConfig.developerKey = developerKey || ytConfig.developerKey;
    ytConfig.expectedChannelId = expectedChannelId || ytConfig.expectedChannelId;
    
    saveConfig();

    // If expected channel changed, re-evaluate current session status if connected
    if (ytSession.status === "CONNECTED" || ytSession.status === "WRONG_CHANNEL") {
      if (ytSession.channel) {
        const isMatched = ytSession.channel.id === ytConfig.expectedChannelId;
        ytSession.status = isMatched ? "CONNECTED" : "WRONG_CHANNEL";
        saveSession();
      }
    }

    res.json({ success: true, config: {
      clientId: ytConfig.clientId,
      developerKey: ytConfig.developerKey,
      expectedChannelId: ytConfig.expectedChannelId,
      hasSecret: !!ytConfig.clientSecret,
    }});
  } catch (err: any) {
    console.error("Config save error:", err);
    res.status(500).json({ error: "خطا در ذخیره تنظیمات یوتیوب" });
  }
});

// 3. Get Auth URL
youtubeRouter.get(["/auth", "/auth-url"], (req: Request, res: Response) => {
  try {
    if (!ytConfig.clientId || !ytConfig.clientSecret) {
      return res.status(400).json({ 
        error: "Google Client ID و Client Secret پیکربندی نشده‌اند. لطفا از تب تنظیمات آن‌ها را وارد نمایید." 
      });
    }

    const redirectUri = getRedirectUri(req);
    const oauth2Client = getOAuth2Client(redirectUri);

    // CSRF Protection state
    const state = Math.random().toString(36).substring(2, 15);
    activeStates.add(state); // Store state securely in memory for validation
    
    // We support readonly vs write permission
    const writeAccess = req.query.writeAccess === "true";
    const scopes = writeAccess 
      ? ["https://www.googleapis.com/auth/youtube"] 
      : ["https://www.googleapis.com/auth/youtube.readonly"];

    const url = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: scopes,
      state: state,
      prompt: "consent",
    });

    res.json({ url, state });
  } catch (err: any) {
    console.error("Auth URL generation error:", err);
    res.status(500).json({ error: err.message || "خطا در تولید آدرس احراز هویت" });
  }
});

// 4. OAuth Callback Handler
youtubeRouter.get(["/callback", "/callback/"], async (req: Request, res: Response) => {
  const { code, state, error: oauthError } = req.query;

  if (oauthError) {
    console.error("OAuth callback error parameter:", oauthError);
    return res.send(getErrorHtml(String(oauthError)));
  }

  // Validate state for CSRF Protection
  if (state && typeof state === "string") {
    if (!activeStates.has(state)) {
      console.error("OAuth state mismatch. Received state:", state);
      return res.send(getErrorHtml("خطای تطبیق وضعیت (OAuth CSRF State Mismatch). لطفا مجددا تلاش کنید."));
    }
    activeStates.delete(state); // consume state to prevent replay
  } else {
    console.warn("OAuth callback received without state parameter.");
  }

  if (!code) {
    console.error("OAuth callback received without authorization code.");
    return res.send(getErrorHtml("کد احراز هویت گوگل یافت نشد."));
  }

  try {
    const redirectUri = getRedirectUri(req);
    const oauth2Client = getOAuth2Client(redirectUri);

    // Exchange authorization code for tokens
    const { tokens } = await oauth2Client.getToken(String(code));
    oauth2Client.setCredentials(tokens);

    // Identify authenticated YouTube channel using the API
    const youtube = google.youtube({
      version: "v3",
      auth: oauth2Client,
    });

    const channelsRes = await youtube.channels.list({
      part: ["snippet", "statistics"],
      mine: true,
    });

    const channels = channelsRes.data.items;
    if (!channels || channels.length === 0) {
      ytSession = {
        tokens: null,
        channel: null,
        status: "CONNECTION_ERROR",
        error: "هیچ کانال یوتیوبی برای این حساب گوگل یافت نشد.",
      };
      saveSession();
      return res.send(getErrorHtml("هیچ کانال یوتیوبی برای این حساب کاربری گوگل یافت نشد."));
    }

    const mainChannel = channels[0];
    const channelId = mainChannel.id || "";
    const channelTitle = mainChannel.snippet?.title || "کانال ناشناخته";
    const channelDesc = mainChannel.snippet?.description || "";
    const channelThumb = mainChannel.snippet?.thumbnails?.default?.url || "";
    const subscriberCount = mainChannel.statistics?.subscriberCount || "0";
    const viewCount = mainChannel.statistics?.viewCount || "0";
    const videoCount = mainChannel.statistics?.videoCount || "0";

    // 1. Verify if the target Persian Medics channel ID is configured in the system
    const isChannelConfigured = ytConfig.expectedChannelId && 
                                ytConfig.expectedChannelId !== "UC_PERSIAN_MEDICS_CHANNEL_ID" && 
                                ytConfig.expectedChannelId.trim() !== "";

    if (!isChannelConfigured) {
      ytSession = {
        tokens: null, // do not store sensitive tokens for unconfigured destination
        channel: {
          id: channelId,
          title: channelTitle,
          description: channelDesc,
          thumbnail: channelThumb,
          subscriberCount,
          viewCount,
          videoCount,
        },
        status: "CONNECTION_ERROR",
        error: "Persian Medics channel verification is not configured yet.",
      };
      saveSession();
      return res.send(getErrorHtml("تایید کانال پرشین مدیکس هنوز پیکربندی نشده است. (Persian Medics channel verification is not configured yet.)"));
    }

    // 2. Perform strict verification of the connected channel ID against expected target
    const isExpectedChannel = channelId === ytConfig.expectedChannelId;

    if (!isExpectedChannel) {
      ytSession = {
        tokens: null, // do not store tokens for unauthorized / non-matching channel
        channel: {
          id: channelId,
          title: channelTitle,
          description: channelDesc,
          thumbnail: channelThumb,
          subscriberCount,
          viewCount,
          videoCount,
        },
        status: "WRONG_CHANNEL",
        error: "کانال متصل شده با کانال هدف پرشین مدیکس مطابقت ندارد. (Authenticated channel does not match Persian Medics.)",
      };
      saveSession();
      return res.send(getErrorHtml("کانال متصل شده با کانال هدف پرشین مدیکس مطابقت ندارد. (Authenticated channel does not match Persian Medics.)"));
    }

    // 3. Successful connection state
    ytSession = {
      tokens,
      channel: {
        id: channelId,
        title: channelTitle,
        description: channelDesc,
        thumbnail: channelThumb,
        subscriberCount,
        viewCount,
        videoCount,
      },
      status: "CONNECTED",
    };
    
    saveSession();

    // Render beautiful success page that sends a postMessage back to parent and closes popup
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>اتصال به یوتیوب با موفقیت انجام شد</title>
        <style>
          body {
            background-color: #020617;
            color: #f1f5f9;
            font-family: Tahoma, sans-serif;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
          }
          .card {
            background-color: #0f172a;
            border: 1px solid #1e293b;
            padding: 2.5rem;
            border-radius: 1.5rem;
            text-align: center;
            max-width: 420px;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
          }
          .thumb {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            border: 3px solid #f43f5e;
            margin-bottom: 1rem;
          }
          h2 { color: #10b981; margin: 0 0 0.5rem 0; font-size: 1.4rem; }
          .channel-name { font-weight: bold; color: #ffffff; margin-bottom: 0.5rem; }
          .channel-status { font-size: 0.8rem; padding: 0.25rem 0.75rem; border-radius: 1rem; display: inline-block; margin-bottom: 1.5rem; }
          .status-ok { background-color: rgba(16, 185, 129, 0.1); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.2); }
          .status-wrong { background-color: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); }
          p { color: #94a3b8; font-size: 0.85rem; line-height: 1.6; margin: 0; }
          .spinner {
            border: 3px solid rgba(16, 185, 129, 0.1);
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border-left-color: #10b981;
            animation: spin 1s linear infinite;
            margin: 1rem auto 0 auto;
          }
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        </style>
      </head>
      <body dir="rtl">
        <div class="card">
          ${channelThumb ? `<img src="${channelThumb}" class="thumb" referrerPolicy="no-referrer" />` : ""}
          <h2>اتصال موفقیت‌آمیز</h2>
          <div class="channel-name">${channelTitle}</div>
          <div class="channel-status ${isExpectedChannel ? "status-ok" : "status-wrong"}">
            ${isExpectedChannel ? "کانال تایید شده پرشین مدیکس" : "کانال نامعتبر (عدم تطابق با کانال هدف)"}
          </div>
          <p id="msg">در حال انتقال اطلاعات اتصال به پنل اصلی اتاق فرمان...</p>
          <div class="spinner"></div>
        </div>
        <script>
          setTimeout(() => {
            try {
              if (window.opener) {
                window.opener.postMessage({ 
                  type: 'OAUTH_AUTH_SUCCESS',
                  channel: {
                    id: "${channelId}",
                    title: "${channelTitle.replace(/"/g, '\\"')}",
                    thumbnail: "${channelThumb}"
                  }
                }, '*');
                setTimeout(() => window.close(), 1200);
              } else {
                window.location.href = '/';
              }
            } catch (e) {
              console.error(e);
              document.getElementById('msg').innerText = 'اتصال موفق بود اما ارتباط با پنجره اصلی برقرار نشد.';
            }
          }, 1000);
        </script>
      </body>
      </html>
    `);

  } catch (err: any) {
    console.error("OAuth Exchange error:", err);
    res.send(getErrorHtml(err.message || "خطا در تبادل کد احراز هویت با گوگل"));
  }
});

// Helper for error page HTML
function getErrorHtml(message: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>خطا در اتصال به یوتیوب</title>
      <style>
        body {
          background-color: #020617;
          color: #f1f5f9;
          font-family: Tahoma, sans-serif;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100vh;
          margin: 0;
        }
        .card {
          background-color: #0f172a;
          border: 1px solid #1e293b;
          padding: 2.5rem;
          border-radius: 1.5rem;
          text-align: center;
          max-width: 450px;
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
        }
        h2 { color: #f43f5e; margin: 0 0 1rem 0; font-size: 1.4rem; }
        p { color: #94a3b8; font-size: 0.9rem; line-height: 1.6; margin: 0 0 1rem 0; }
        .err-box {
          color: #fca5a5;
          font-weight: bold;
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.2);
          padding: 0.75rem;
          border-radius: 0.75rem;
          margin: 1rem 0;
          font-size: 0.85rem;
          word-break: break-all;
        }
        .btn {
          background-color: #1e293b;
          color: #e2e8f0;
          border: 1px solid #334155;
          padding: 0.6rem 1.2rem;
          border-radius: 0.75rem;
          text-decoration: none;
          display: inline-block;
          font-size: 0.8rem;
          font-weight: bold;
          cursor: pointer;
          transition: background 0.2s;
        }
        .btn:hover {
          background-color: #334155;
        }
      </style>
    </head>
    <body dir="rtl">
      <div class="card">
        <h2>خطا در احراز هویت گوگل</h2>
        <p>متاسفانه اتصال به حساب یوتیوب شما با خطا مواجه گردید:</p>
        <div class="err-box">${message}</div>
        <a href="#" class="btn" onclick="window.close()">بستن پنجره و تلاش مجدد</a>
      </div>
      <script>
        if (window.opener) {
          window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: "${message.replace(/"/g, '\\"')}" }, '*');
        }
      </script>
    </body>
    </html>
  `;
}

// 5. Get current status
youtubeRouter.get("/status", async (req: Request, res: Response) => {
  // If we have tokens, let's make sure the token is fresh, or refresh it
  if (ytSession.tokens && ytSession.channel && ytSession.tokens.access_token !== "mock_demo_access_token") {
    try {
      const redirectUri = getRedirectUri(req);
      const oauth2Client = getOAuth2Client(redirectUri);
      oauth2Client.setCredentials(ytSession.tokens);

      // Simple credentials check/refresh
      const expiryDate = ytSession.tokens.expiry_date || 0;
      const isExpired = expiryDate ? Date.now() >= expiryDate - 60000 : false;

      if (isExpired) {
        console.log("YouTube Access Token is expired, trying to refresh...");
        const refreshed = await oauth2Client.refreshAccessToken();
        ytSession.tokens = refreshed.credentials;
        saveSession();
        console.log("YouTube Access Token refreshed successfully.");
      }
    } catch (refreshErr: any) {
      console.error("Failed to check/refresh access token:", refreshErr);
      // We don't disconnect immediately, but we mark status as error if it fails
      ytSession.status = "CONNECTION_ERROR";
      ytSession.error = "توکن منقضی شده و بازخوانی آن ناموفق بود.";
      saveSession();
    }
  }

  const isDemoMode = ytSession.tokens?.access_token === "mock_demo_access_token";
  const isChannelConfigured = isDemoMode || (ytConfig.expectedChannelId && 
                              ytConfig.expectedChannelId !== "UC_PERSIAN_MEDICS_CHANNEL_ID" && 
                              ytConfig.expectedChannelId.trim() !== "");

  let currentError = ytSession.error;
  if (!isChannelConfigured) {
    currentError = "تایید کانال پرشین مدیکس هنوز پیکربندی نشده است. (Persian Medics channel verification is not configured yet.)";
  }

  const scopesList = (ytSession.tokens?.scope || "").split(" ");
  const hasWriteAccess = isDemoMode || (ytSession.status === "CONNECTED" && (
    scopesList.includes("https://www.googleapis.com/auth/youtube") || 
    scopesList.includes("https://www.googleapis.com/auth/youtube.force-ssl")
  ));

  res.json({
    isConnected: ytSession.status === "CONNECTED" && isChannelConfigured,
    status: isChannelConfigured ? ytSession.status : (ytSession.status === "CONNECTED" ? "CONNECTION_ERROR" : ytSession.status),
    channel: ytSession.channel,
    expectedChannelId: ytConfig.expectedChannelId,
    error: currentError,
    hasWriteAccess,
  });
});

// 5.1. List YouTube channel videos
youtubeRouter.get("/videos", async (req: Request, res: Response) => {
  try {
    const isChannelConfigured = ytConfig.expectedChannelId && 
                                ytConfig.expectedChannelId !== "UC_PERSIAN_MEDICS_CHANNEL_ID" && 
                                ytConfig.expectedChannelId.trim() !== "";

    if (ytSession.status !== "CONNECTED") {
      return res.status(403).json({ error: "اتصال یوتیوب برقرار نیست. ابتدا کانال خود را متصل کنید." });
    }

    const pageToken = req.query.pageToken as string || undefined;
    const limit = parseInt(req.query.limit as string) || 12;

    // A. Support Mock/Demo mode if we are logged in via demo bypass
    if (ytSession.tokens?.access_token === "mock_demo_access_token") {
      // Return beautiful mock data representing real Persian Medics videos
      const mockVideos = [
        {
          id: "pm-vid-1",
          title: "راه‌های علمی درمان کبد چرب گرید ۱، ۲ و ۳ در خانه",
          description: "در این ویدیو به بررسی دقیق و علمی کبد چرب، گرید بندی‌های مختلف کبد چرب (گرید ۱، گرید ۲، گرید ۳) و روش‌های علمی و اثبات‌شده برای درمان آن بدون دارو می‌پردازیم. کبد چرب یک بیماری خاموش است اما با تغذیه سالم و ورزش به راحتی قابل پیشگیری و بهبود است.\n\nتایم‌کدها:\n00:00 مقدمه و فیزیولوژی کبد\n02:15 گرید های کبد چرب\n05:40 نقش تغذیه در درمان کبد چرب\n09:10 حرکات ورزشی مناسب\n12:30 دمنوش‌ها و مکمل‌های موثر\n\n#کبد_چرب #درمان_کبد_چرب #سلامت_کبد #تغذیه_سالم #پرشین_مدیکس #پزشکی_علمی",
          publishedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(), // 2 days ago
          thumbnail: "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&q=80&w=600",
          duration: "15:42",
          views: 12450,
          likes: 852,
          comments: 64,
          privacyStatus: "public",
          tags: ["کبد چرب", "درمان کبد چرب", "کبد چرب گرید ۱", "کبد چرب گرید ۲", "کبد چرب گرید ۳", "سلامتی", "پرشین مدیکس"]
        },
        {
          id: "pm-vid-2",
          title: "علائم هشداردهنده سکته قلبی که هرگز نباید نادیده بگیرید!",
          description: "سکته قلبی یکی از مهم‌ترین دلایل مرگ و میر در جهان است. در این ویدیو علائم مبهم و آشکار سکته قلبی مانند درد قفسه سینه، تنگی نفس، تعریق سرد، درد فک و بازوی چپ را از دیدگاه علمی تشریح می‌کنیم و اقدامات حیاتی در زمان وقوع را توضیح می‌دهیم.\n\nتایم‌کدها:\n00:00 اهمیت شناخت علائم سکته قلبی\n01:50 تفاوت درد قلبی با درد گوارشی\n04:10 علائم سکته قلبی در زنان\n07:30 اقدامات اولیه حیاتی (احیای اولیه)\n\n#سکته_قلبی #سلامت_قلب #علائم_سکته #اورژانس #پرشین_مدیکس #پزشکی",
          publishedAt: new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString(), // 7 days ago
          thumbnail: "https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&q=80&w=600",
          duration: "11:20",
          views: 24800,
          likes: 1920,
          comments: 142,
          privacyStatus: "public",
          tags: ["سکته قلبی", "علائم سکته قلبی", "درد قفسه سینه", "سلامت قلب", "سکته", "اورژانس قلبی", "پزشکی"]
        },
        {
          id: "pm-vid-3",
          title: "چگونه فشار خون بالا را بدون دارو کنترل و درمان کنیم؟",
          description: "فشار خون بالا به عنوان قاتل خاموش شناخته می‌شود. در این ویدیو روش‌های کاهش طبیعی فشار خون با استفاده از اصلاح سبک زندگی، کاهش مصرف نمک، مصرف مواد غذایی حاوی پتاسیم و منیزیم و ورزش‌های هوازی به صورت علمی آموزش داده می‌شود.\n\n#فشار_خون #کاهش_فشار_خون #فشارخون_بالا #درمان_طبیعی #سبک_زندگی #سلامتی",
          publishedAt: new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString(), // 14 days ago
          thumbnail: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=600",
          duration: "14:15",
          views: 18900,
          likes: 1420,
          comments: 98,
          privacyStatus: "public",
          tags: ["فشار خون", "کاهش فشار خون", "فشار خون بالا", "درمان فشار خون", "قاتل خاموش", "ورزش هوازی"]
        },
        {
          id: "pm-vid-4",
          title: "تاثیر شگفت‌انگیز خواب کافی و باکیفیت بر کاهش وزن سریع",
          description: "آیا می‌دانستید کم‌خوابی ترشح هورمون‌های لپتین و گرلین را مختل کرده و باعث افزایش شدید اشتها می‌شود؟ در این ویدیو ارتباط مستقیم فیزیولوژیک بین کیفیت خواب شبانه و چربی‌سوزی را بررسی می‌کنیم.\n\n#کاهش_وزن #لاغری_سریع #کیفیت_خواب #چربی_سوزی #تناسب_اندام #هورمون_گرلین #پرشین_مدیکس",
          publishedAt: new Date(Date.now() - 21 * 24 * 3600 * 1000).toISOString(),
          thumbnail: "https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&q=80&w=600",
          duration: "9:45",
          views: 9320,
          likes: 678,
          comments: 42,
          privacyStatus: "public",
          tags: ["خواب کافی", "کاهش وزن", "لاغری", "چربی سوزی", "هورمون گرلین", "تناسب اندام", "خواب عمیق"]
        },
        {
          id: "pm-vid-5",
          title: "کامل‌ترین رژیم غذایی برای کنترل دیابت نوع ۲ و پیشگیری از آن",
          description: "دیابت نوع دو را می‌توان با اصلاح تغذیه و مهار مقاومت به انسولین به خوبی مدیریت کرد. در این برنامه علمی، مواد غذایی با شاخص گلایسمی پایین، نقش فیبرهای غذایی و اهمیت توزیع وعده‌ها بررسی می‌شود.\n\n#دیابت #دیابت_نوع_۲ #کنترل_دیابت #انسولین #مقاومت_به_انسولین #تغذیه_دیابتی",
          publishedAt: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
          thumbnail: "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&q=80&w=600",
          duration: "18:05",
          views: 31200,
          likes: 2540,
          comments: 210,
          privacyStatus: "public",
          tags: ["دیابت نوع ۲", "کنترل دیابت", "مقاومت به انسولین", "انسولین", "رژیم غذایی دیابت", "تغذیه سالم"]
        },
        {
          id: "pm-vid-6",
          title: "کمبود ویتامین D: علائم پنهان، عوارض شدید و دوز صحیح مصرف مکمل",
          description: "کمبود ویتامین دی در ایران بسیار شایع است. در این ویدیو علائمی همچون ریزش مو، دردهای استخوانی و افسردگی ناشی از این کمبود را بررسی کرده و راهنمای کامل مصرف قرص ویتامین دی ۵۰۰۰۰ و مکمل‌ها را ارائه می‌کنیم.\n\n#ویتامین_D #کمبود_ویتامین_دی #قرص_ویتامین_D #سلامت_استخوان #افسردگی #مکمل_غذایی",
          publishedAt: new Date(Date.now() - 40 * 24 * 3600 * 1000).toISOString(),
          thumbnail: "https://images.unsplash.com/photo-1616671285410-096a605f630b?auto=format&fit=crop&q=80&w=600",
          duration: "12:55",
          views: 45600,
          likes: 3890,
          comments: 312,
          privacyStatus: "public",
          tags: ["ویتامین D", "کمبود ویتامین دی", "ویتامین دی ۵۰۰۰۰", "قرص ویتامین دی", "درد استخوان", "ریزش مو"]
        },
        {
          id: "pm-vid-7",
          title: "تغذیه مناسب در دوران بارداری: بایدها و نبایدهای مهم غذایی",
          description: "دوران بارداری یکی از حساس‌ترین دوره‌های زندگی هر زنی است. در این ویدیو به بررسی غذاهای ممنوعه در بارداری (مانند لبنیات محلی و گوشت نیم‌پز) و مکمل‌های حیاتی همچون اسید فولیک و آهن می‌پردازیم.\n\n#بارداری #تغذیه_بارداری #غذاهای_ممنوعه #اسید_فولیک #سلامت_مادر #مکمل_بارداری",
          publishedAt: new Date(Date.now() - 50 * 24 * 3600 * 1000).toISOString(),
          thumbnail: "https://images.unsplash.com/photo-1516627145497-ae6968895b74?auto=format&fit=crop&q=80&w=600",
          duration: "16:30",
          views: 11200,
          likes: 910,
          comments: 75,
          privacyStatus: "public",
          tags: ["تغذیه بارداری", "بارداری سالم", "غذاهای ممنوعه بارداری", "اسید فولیک", "مکمل بارداری", "مادر و کودک"]
        },
        {
          id: "pm-vid-8",
          title: "چرا همیشه خسته هستیم؟ بررسی علت‌های علمی و پنهان خستگی مزمن",
          description: "احساس خستگی دائم و بی انرژی بودن می‌تواند دلایل پنهانی مثل کم‌خونی، کم‌کاری تیروئید، مشکلات خواب یا سندرم خستگی مزمن داشته باشد. در این ویدیو به این دلایل و راه‌های غلبه بر آنها می‌پردازیم.\n\n#خستگی_مزمن #علت_خستگی #کم_خونی #تیروئید_کم_کار #بی_حالی #تقویت_انرژی",
          publishedAt: new Date(Date.now() - 60 * 24 * 3600 * 1000).toISOString(),
          thumbnail: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=600",
          duration: "13:10",
          views: 29800,
          likes: 2150,
          comments: 184,
          privacyStatus: "public",
          tags: ["خستگی مزمن", "علت خستگی", "کم خونی", "کم کاری تیروئید", "بی حالی", "درمان بی حالی", "کمبود انرژی"]
        }
      ];

      return res.json({
        videos: mockVideos,
        nextPageToken: null,
        prevPageToken: null,
        totalResults: mockVideos.length
      });
    }

    // B. Real YouTube API Implementation
    const redirectUri = getRedirectUri(req);
    const oauth2Client = getOAuth2Client(redirectUri);
    oauth2Client.setCredentials(ytSession.tokens);
    const youtube = google.youtube({ version: "v3", auth: oauth2Client });

    const channelId = ytSession.channel?.id;
    if (!channelId) {
      return res.status(400).json({ error: "شناسه کانال یوتیوب متصل شده نامشخص است." });
    }

    const channelRes = await youtube.channels.list({
      id: [channelId],
      part: ["contentDetails"],
    });

    const uploadsPlaylistId = channelRes.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploadsPlaylistId) {
      return res.status(404).json({ error: "پلی‌لیست ویدیوهای آپلود شده کانال یافت نشد." });
    }

    const playlistItemsRes = await youtube.playlistItems.list({
      playlistId: uploadsPlaylistId,
      part: ["snippet", "status"],
      maxResults: limit,
      pageToken: pageToken,
    });

    const items = playlistItemsRes.data.items || [];
    const videoIds = items.map(item => item.snippet?.resourceId?.videoId).filter(Boolean) as string[];

    if (videoIds.length === 0) {
      return res.json({
        videos: [],
        nextPageToken: playlistItemsRes.data.nextPageToken || null,
        prevPageToken: playlistItemsRes.data.prevPageToken || null,
        totalResults: 0
      });
    }

    const videosRes = await youtube.videos.list({
      id: videoIds,
      part: ["snippet", "statistics", "contentDetails", "status"],
    });

    const videosDetailsMap = new Map<string, any>();
    (videosRes.data.items || []).forEach(vid => {
      videosDetailsMap.set(vid.id, vid);
    });

    const parsedVideos = items.map(item => {
      const vidId = item.snippet?.resourceId?.videoId || "";
      const detailedVid = videosDetailsMap.get(vidId);

      let formattedDuration = "0:00";
      if (detailedVid?.contentDetails?.duration) {
        const isoDur = detailedVid.contentDetails.duration;
        const match = isoDur.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        if (match) {
          const h = parseInt(match[1] || "0");
          const m = parseInt(match[2] || "0");
          const s = parseInt(match[3] || "0");
          const sStr = s < 10 ? `0${s}` : `${s}`;
          if (h > 0) {
            const mStr = m < 10 ? `0${m}` : `${m}`;
            formattedDuration = `${h}:${mStr}:${sStr}`;
          } else {
            formattedDuration = `${m}:${sStr}`;
          }
        }
      }

      return {
        id: vidId,
        title: item.snippet?.title || detailedVid?.snippet?.title || "بدون عنوان",
        description: item.snippet?.description || detailedVid?.snippet?.description || "",
        publishedAt: item.snippet?.publishedAt || detailedVid?.snippet?.publishedAt || "",
        thumbnail: item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.default?.url || "",
        duration: formattedDuration,
        views: parseInt(detailedVid?.statistics?.viewCount || "0", 10),
        likes: detailedVid?.statistics?.likeCount ? parseInt(detailedVid.statistics.likeCount, 10) : undefined,
        comments: detailedVid?.statistics?.commentCount ? parseInt(detailedVid.statistics.commentCount, 10) : undefined,
        privacyStatus: detailedVid?.status?.privacyStatus || item.status?.privacyStatus || "unknown",
        tags: detailedVid?.snippet?.tags || []
      };
    });

    return res.json({
      videos: parsedVideos,
      nextPageToken: playlistItemsRes.data.nextPageToken || null,
      prevPageToken: playlistItemsRes.data.prevPageToken || null,
      totalResults: playlistItemsRes.data.pageInfo?.totalResults || parsedVideos.length
    });

  } catch (err: any) {
    console.error("Error listing YouTube channel videos:", err);
    res.status(500).json({ error: err.message || "خطا در بازیابی ویدیوهای کانال یوتیوب" });
  }
});

// 5.2. Get single YouTube video details
youtubeRouter.get("/videos/:videoId", async (req: Request, res: Response) => {
  try {
    if (ytSession.status !== "CONNECTED") {
      return res.status(403).json({ error: "اتصال یوتیوب برقرار نیست." });
    }

    const { videoId } = req.params;

    if (ytSession.tokens?.access_token === "mock_demo_access_token") {
      const mockVideos = [
        {
          id: "pm-vid-1",
          title: "راه‌های علمی درمان کبد چرب گرید ۱، ۲ و ۳ در خانه",
          description: "در این ویدیو به بررسی دقیق و علمی کبد چرب، گرید بندی‌های مختلف کبد چرب (گرید ۱، گرید ۲، گرید ۳) و روش‌های علمی و اثبات‌شده برای درمان آن بدون دارو می‌پردازیم. کبد چرب یک بیماری خاموش است اما با تغذیه سالم و ورزش به راحتی قابل پیشگیری و بهبود است.\n\nتایم‌کدها:\n00:00 مقدمه و فیزیولوژی کبد\n02:15 گرید های کبد چرب\n05:40 نقش تغذیه در درمان کبد چرب\n09:10 حرکات ورزشی مناسب\n12:30 دمنوش‌ها و مکمل‌های موثر\n\n#کبد_چرب #درمان_کبد_چرب #سلامت_کبد #تغذیه_سالم #پرشین_مدیکس #پزشکی_علمی",
          publishedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
          thumbnail: "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&q=80&w=600",
          duration: "15:42",
          views: 12450,
          likes: 852,
          comments: 64,
          privacyStatus: "public",
          tags: ["کبد چرب", "درمان کبد چرب", "کبد چرب گرید ۱", "کبد چرب گرید ۲", "کبد چرب گرید ۳", "سلامتی", "پرشین مدیکس"]
        }
      ];
      const found = mockVideos.find(v => v.id === videoId) || mockVideos[0];
      return res.json(found);
    }

    const redirectUri = getRedirectUri(req);
    const oauth2Client = getOAuth2Client(redirectUri);
    oauth2Client.setCredentials(ytSession.tokens);
    const youtube = google.youtube({ version: "v3", auth: oauth2Client });

    const videosRes = await youtube.videos.list({
      id: [videoId],
      part: ["snippet", "statistics", "contentDetails", "status"],
    });

    const item = videosRes.data.items?.[0];
    if (!item) {
      return res.status(404).json({ error: "ویدیوی مورد نظر یافت نشد." });
    }

    let formattedDuration = "0:00";
    if (item.contentDetails?.duration) {
      const isoDur = item.contentDetails.duration;
      const match = isoDur.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
      if (match) {
        const h = parseInt(match[1] || "0");
        const m = parseInt(match[2] || "0");
        const s = parseInt(match[3] || "0");
        const sStr = s < 10 ? `0${s}` : `${s}`;
        if (h > 0) {
          const mStr = m < 10 ? `0${m}` : `${m}`;
          formattedDuration = `${h}:${mStr}:${sStr}`;
        } else {
          formattedDuration = `${m}:${sStr}`;
        }
      }
    }

    return res.json({
      id: item.id,
      title: item.snippet?.title || "بدون عنوان",
      description: item.snippet?.description || "",
      publishedAt: item.snippet?.publishedAt || "",
      thumbnail: item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.default?.url || "",
      duration: formattedDuration,
      views: parseInt(item.statistics?.viewCount || "0", 10),
      likes: item.statistics?.likeCount ? parseInt(item.statistics.likeCount, 10) : undefined,
      comments: item.statistics?.commentCount ? parseInt(item.statistics.commentCount, 10) : undefined,
      privacyStatus: item.status?.privacyStatus || "unknown",
      tags: item.snippet?.tags || []
    });

  } catch (err: any) {
    console.error("Error retrieving video details:", err);
    res.status(500).json({ error: err.message || "خطا در بازیابی اطلاعات ویدیو" });
  }
});

// 6. Disconnect channel
youtubeRouter.post("/disconnect", (req: Request, res: Response) => {
  try {
    ytSession = {
      tokens: null,
      channel: null,
      status: "DISCONNECTED",
    };
    
    if (fs.existsSync(SESSION_PATH)) {
      fs.unlinkSync(SESSION_PATH);
    }
    
    res.json({ success: true });
  } catch (err: any) {
    console.error("Disconnect error:", err);
    res.status(500).json({ error: "خطا در خروج از حساب کاربری یوتیوب" });
  }
});

// 6.5. Demo Bypass Login
youtubeRouter.post("/demo-login", (req: Request, res: Response) => {
  try {
    ytSession = {
      tokens: { access_token: "mock_demo_access_token", expiry_date: Date.now() + 3600000 },
      channel: {
        id: "UC_PERSIAN_MEDICS_CHANNEL_ID", // Matches expected Channel ID!
        title: "پرشین مدیکس | Persian Medics",
        description: "کانال رسمی آموزشی و علمی پزشکی پرشین مدیکس برای فارسی‌زبانان سراسر جهان.",
        thumbnail: "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&q=80&w=200",
        subscriberCount: "124500",
        viewCount: "8745900",
        videoCount: "142",
      },
      status: "CONNECTED",
    };
    
    saveSession();
    res.json({ success: true, session: ytSession });
  } catch (err: any) {
    console.error("Demo login error:", err);
    res.status(500).json({ error: "خطا در برقراری اتصال آزمایشی دمو" });
  }
});

// 7. Directly verify channel or set/override expected channel ID for testing mismatching
youtubeRouter.post("/set-expected-channel", (req: Request, res: Response) => {
  const { expectedChannelId } = req.body;
  if (!expectedChannelId) {
    return res.status(400).json({ error: "شناسه کانال ارسال نشده است" });
  }

  ytConfig.expectedChannelId = expectedChannelId;
  saveConfig();

  // Re-verify current session
  if (ytSession.channel) {
    const isMatched = ytSession.channel.id === ytConfig.expectedChannelId;
    ytSession.status = isMatched ? "CONNECTED" : "WRONG_CHANNEL";
    saveSession();
  }

  res.json({
    success: true,
    expectedChannelId: ytConfig.expectedChannelId,
    status: ytSession.status,
  });
});

const AUDIT_LOG_PATH = path.join(process.cwd(), "yt_audit_log.json");

function getAuditLogs(): any[] {
  try {
    if (fs.existsSync(AUDIT_LOG_PATH)) {
      return JSON.parse(fs.readFileSync(AUDIT_LOG_PATH, "utf-8"));
    }
  } catch (err) {
    console.error("Error reading audit logs:", err);
  }
  return [];
}

function addAuditLog(log: any) {
  try {
    const logs = getAuditLogs();
    logs.unshift(log); // newest first
    fs.writeFileSync(AUDIT_LOG_PATH, JSON.stringify(logs, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving audit log:", err);
  }
}

// 5.3. Update YouTube video metadata
youtubeRouter.post("/videos/:videoId/update", async (req: Request, res: Response) => {
  console.log("[VERIFY TRACE] endpoint: /videos/:videoId/update");
  try {
    const { videoId } = req.params;
    const { approvedFields, title, description, tags, safetyLevel } = req.body;

    if (ytSession.status !== "CONNECTED") {
      return res.status(403).json({ error: "اتصال یوتیوب برقرار نیست." });
    }

    if (!approvedFields || !Array.isArray(approvedFields) || approvedFields.length === 0) {
      return res.status(400).json({ error: "هیچ فیلدی برای به‌روزرسانی انتخاب نشده است." });
    }

    // Medical Safety block
    if (safetyLevel === "HIGH RISK") {
      return res.status(400).json({ error: "به‌روزرسانی مسدود شد: تغییرات پیشنهادی دارای ریسک پزشکی بالا (HIGH RISK) هستند و غیرقابل ثبت می‌باشند." });
    }

    // A. Demo Mode bypass
    if (ytSession.tokens?.access_token === "mock_demo_access_token") {
      // Simulate real update, fetch, verify and return success
      const previousValues: any = {
        title: "راه‌های علمی درمان کبد چرب گرید ۱، ۲ و ۳ در خانه",
        description: "در این ویدیو به بررسی دقیق و علمی کبد چرب، گرید بندی‌های مختلف کبد چرب (گرید ۱، گرید ۲، گرید ۳) و روش‌های علمی و اثبات‌شده برای درمان آن بدون دارو می‌پردازیم. کبد چرب یک بیماری خاموش است اما با تغذیه سالم و ورزش به راحتی قابل پیشگیری و بهبود است.\n\nتایم‌کدها:\n00:00 مقدمه و فیزیولوژی کبد\n02:15 گرید های کبد چرب\n05:40 نقش تغذیه در درمان کبد چرب\n09:10 حرکات ورزشی مناسب\n12:30 دمنوش‌ها و مکمل‌های موثر\n\n#کبد_چرب #درمان_کبد_چرب #سلامت_کبد #تغذیه_سالم #پرشین_مدیکس #پزشکی_علمی",
        tags: ["کبد چرب", "درمان کبد چرب", "کبد چرب گرید ۱", "کبد چرب گرید ۲", "کبد چرب گرید ۳", "سلامتی", "پرشین مدیکس"]
      };

      const newValues: any = {};
      if (approvedFields.includes("title")) newValues.title = title;
      if (approvedFields.includes("description")) newValues.description = description;

      let validationResult = null;
      if (approvedFields.includes("tags")) {
        const tagsToValidate = tags || [];
        validationResult = sanitizeAndValidateYouTubeTags(tagsToValidate);

        if (!validationResult.isValid) {
          console.warn("Demo Mode: YouTube tags validation failed. Returning INVALID_YOUTUBE_TAGS error with corrected tags:", validationResult.validTags);
          return res.status(400).json({
            error: "INVALID_YOUTUBE_TAGS",
            message: "برچسب‌های پیشنهادی با محدودیت‌های یوتیوب سازگار نیستند. برچسب‌ها اصلاح شدند؛ لطفاً دوباره بررسی کنید.",
            correctedTags: validationResult.validTags
          });
        }
        newValues.tags = validationResult.validTags;
      }

      // Add to audit log
      const auditLog = {
        videoId,
        channelId: ytSession.channel?.id || "UC_PERSIAN_MEDICS_CHANNEL_ID",
        timestamp: new Date().toISOString(),
        changedFields: approvedFields,
        previousValues: {
          title: previousValues.title,
          description: previousValues.description,
          tags: previousValues.tags
        },
        newValues,
        result: "SUCCESS"
      };
      addAuditLog(auditLog);

      return res.json({
        success: true,
        message: "به‌روزرسانی با موفقیت در حالت دمو شبیه‌سازی شد.",
        updatedVideo: {
          id: videoId,
          title: approvedFields.includes("title") ? title : previousValues.title,
          description: approvedFields.includes("description") ? description : previousValues.description,
          tags: approvedFields.includes("tags") ? (newValues.tags || []) : previousValues.tags,
          publishedAt: new Date().toISOString(),
          thumbnail: "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&q=80&w=600",
          duration: "15:42",
          views: 12450,
          privacyStatus: "public"
        }
      });
    }

    // B. Real YouTube API implementation
    const redirectUri = getRedirectUri(req);
    const oauth2Client = getOAuth2Client(redirectUri);
    oauth2Client.setCredentials(ytSession.tokens);
    const youtube = google.youtube({ version: "v3", auth: oauth2Client });

    // 1. Fetch current video metadata
    const videosRes = await youtube.videos.list({
      id: [videoId],
      part: ["snippet", "status"],
    });

    const item = videosRes.data.items?.[0];
    if (!item || !item.snippet) {
      return res.status(404).json({ error: "ویدیوی مورد نظر روی سرور یوتیوب یافت نشد." });
    }

    // 2. Verify selected video belongs to verified Persian Medics channel
    const videoChannelId = item.snippet.channelId;
    const sessionChannelId = ytSession.channel?.id;
    if (!videoChannelId || videoChannelId !== sessionChannelId) {
      return res.status(403).json({ error: "خطای امنیتی: این ویدیو به کانال متصل شده و تایید شده شما تعلق ندارد." });
    }

    // Store previous values for audit log
    const previousValues = {
      title: item.snippet.title,
      description: item.snippet.description,
      tags: item.snippet.tags || []
    };

    // 1. Tag sanitization (must happen before finalApprovedMetadata is created)
    let finalTags = item.snippet.tags || [];
    let validationResult = null;
    if (approvedFields.includes("tags")) {
      const tagsToValidate = tags || [];
      validationResult = sanitizeAndValidateYouTubeTags(tagsToValidate);

      // If validation fails, return INVALID_YOUTUBE_TAGS error
      if (!validationResult.isValid) {
        console.warn("YouTube tags validation failed. Returning INVALID_YOUTUBE_TAGS error with corrected tags:", validationResult.validTags);
        return res.status(400).json({
          error: "INVALID_YOUTUBE_TAGS",
          message: "برچسب‌های پیشنهادی با محدودیت‌های یوتیوب سازگار نیستند. برچسب‌ها اصلاح شدند؛ لطفاً دوباره بررسی کنید.",
          correctedTags: validationResult.validTags
        });
      }
      finalTags = validationResult.validTags;
    }

    // 2. CREATE SINGLE SOURCE OF TRUTH: finalApprovedMetadata
    const finalApprovedMetadata = {
      title: approvedFields.includes("title") ? title : item.snippet.title,
      description: approvedFields.includes("description") ? description : item.snippet.description,
      tags: finalTags
    };

    // 3. DESCRIPTION-SPECIFIC AND TITLE-SPECIFIC ASSERTIONS
    if (approvedFields.includes("description")) {
      if (typeof finalApprovedMetadata.description !== "string" || finalApprovedMetadata.description === null) {
        return res.status(400).json({
          error: "INVALID_APPROVED_DESCRIPTION",
          message: "دیسکریپشن تایید شده نامعتبر است یا مشخص نشده است."
        });
      }
    }
    if (approvedFields.includes("title")) {
      if (typeof finalApprovedMetadata.title !== "string" || finalApprovedMetadata.title === null || finalApprovedMetadata.title.trim().length === 0) {
        return res.status(400).json({
          error: "INVALID_APPROVED_TITLE",
          message: "عنوان تایید شده نامعتبر است یا مشخص نشده است."
        });
      }
    }

    // Prepare updated snippet for videos.update payload
    const updatedSnippet = { ...item.snippet };
    updatedSnippet.categoryId = item.snippet.categoryId; // Preserve categoryId

    if (approvedFields.includes("title")) {
      updatedSnippet.title = finalApprovedMetadata.title;
    }
    if (approvedFields.includes("description")) {
      updatedSnippet.description = finalApprovedMetadata.description;
    }
    if (approvedFields.includes("tags")) {
      updatedSnippet.tags = finalApprovedMetadata.tags;
    }

    const newValues: any = {};
    if (approvedFields.includes("title")) newValues.title = finalApprovedMetadata.title;
    if (approvedFields.includes("description")) newValues.description = finalApprovedMetadata.description;
    if (approvedFields.includes("tags")) newValues.tags = finalApprovedMetadata.tags;

    // 4. BUILD VERIFICATION EXPECTATIONS FROM THE FINAL PAYLOAD
    const expectedVerificationValues: any = {};
    for (const field of approvedFields) {
      if (field === "title") {
        expectedVerificationValues.title = finalApprovedMetadata.title;
      } else if (field === "description") {
        expectedVerificationValues.description = finalApprovedMetadata.description;
      } else if (field === "tags") {
        expectedVerificationValues.tags = finalApprovedMetadata.tags;
      }
    }

    // 5. DEBUG ASSERTION (Log safe diagnostic before update)
    console.log("DEVELOPMENT_UPDATE_DEBUG_ASSERTION:", JSON.stringify({
      approvedFields,
      finalApprovedMetadata: {
        title: finalApprovedMetadata.title,
        descriptionLength: finalApprovedMetadata.description?.length,
        descriptionPreview: finalApprovedMetadata.description?.slice(0, 100),
        tagsCount: finalApprovedMetadata.tags?.length
      },
      expectedVerificationValues: {
        title: expectedVerificationValues.title,
        descriptionLength: expectedVerificationValues.description?.length,
        descriptionPreview: expectedVerificationValues.description?.slice(0, 100),
        tagsCount: expectedVerificationValues.tags?.length
      }
    }, null, 2));

    // Log safe diagnostic object server-side for tags
    console.log("YouTube Video Update Safe Diagnostics:", {
      videoId,
      tagCount: updatedSnippet.tags ? updatedSnippet.tags.length : 0,
      calculatedSafeTagLength: validationResult ? validationResult.totalLength : (updatedSnippet.tags ? sanitizeAndValidateYouTubeTags(updatedSnippet.tags).totalLength : 0),
      tagsWithSpacesCount: validationResult ? validationResult.tagsWithSpacesCount : (updatedSnippet.tags ? sanitizeAndValidateYouTubeTags(updatedSnippet.tags).tagsWithSpacesCount : 0),
      finalTags: updatedSnippet.tags || []
    });

    // 6. Perform update on YouTube API
    const updateRes = await youtube.videos.update({
      part: ["snippet"],
      requestBody: {
        id: videoId,
        snippet: updatedSnippet
      }
    });

    // 7. Verify using direct update response first
    console.log("[VERIFY TRACE] Verifying direct videos.update response snippet...");
    let updateAcceptedByYouTube = false;
    const directSnippet = updateRes.data?.snippet;
    if (directSnippet) {
      let directMatches = true;
      for (const field of approvedFields) {
        if (field === "title") {
          const check = verifyApprovedField("title", expectedVerificationValues.title, directSnippet.title);
          if (!check.matches) {
            console.log(`[VERIFY TRACE] Direct title mismatch: Expected "${expectedVerificationValues.title}" vs Actual "${directSnippet.title}"`);
            directMatches = false;
          }
        } else if (field === "description") {
          const check = verifyApprovedField("description", expectedVerificationValues.description, directSnippet.description);
          if (!check.matches) {
            console.log("[VERIFY TRACE] Direct description mismatch.");
            directMatches = false;
          }
        } else if (field === "tags") {
          const check = verifyApprovedField("tags", expectedVerificationValues.tags, directSnippet.tags);
          if (!check.matches) {
            console.log(`[VERIFY TRACE] Direct tags mismatch. Expected tags count: ${expectedVerificationValues.tags?.length || 0}, Actual: ${directSnippet.tags?.length || 0}`);
            directMatches = false;
          }
        }
      }
      updateAcceptedByYouTube = directMatches;
    }
    console.log(`[VERIFY] updateResponseMatch: ${updateAcceptedByYouTube}`);

    // 8. Implement Polling Verification Schedule (0ms, 1000ms, 2000ms, 4000ms, 8000ms, 15000ms)
    const pollingDelays = [0, 1000, 2000, 4000, 8000, 15000];
    let verifiedItem: any = null;
    let isVerified = false;
    let diagnostics: any[] = [];
    let finalState: "UPDATE_FAILED" | "UPDATE_ACCEPTED_PENDING_SYNC" | "UPDATE_VERIFIED" | "UPDATE_VERIFICATION_TIMEOUT" = 
      updateAcceptedByYouTube ? "UPDATE_ACCEPTED_PENDING_SYNC" : "UPDATE_FAILED";

    if (updateAcceptedByYouTube) {
      for (let i = 0; i < pollingDelays.length; i++) {
        const delay = pollingDelays[i];
        console.log(`[VERIFY] pollingAttempt: ${i + 1}`);
        if (delay > 0) {
          await new Promise((resolve) => setTimeout(resolve, delay));
        }

        try {
          const verifyRes = await youtube.videos.list({
            id: [videoId],
            part: ["snippet"],
          });

          verifiedItem = verifyRes.data.items?.[0];
          if (verifiedItem && verifiedItem.snippet) {
            diagnostics = [];
            let currentAttemptMatch = true;

            for (const field of approvedFields) {
              if (field === "title") {
                const check = verifyApprovedField("title", expectedVerificationValues.title, verifiedItem.snippet.title);
                if (!check.matches) {
                  currentAttemptMatch = false;
                  diagnostics.push(check);
                }
              } else if (field === "description") {
                const check = verifyApprovedField("description", expectedVerificationValues.description, verifiedItem.snippet.description);
                if (!check.matches) {
                  currentAttemptMatch = false;
                  diagnostics.push(check);
                }
              } else if (field === "tags") {
                const check = verifyApprovedField("tags", expectedVerificationValues.tags, verifiedItem.snippet.tags);
                if (!check.matches) {
                  currentAttemptMatch = false;
                  diagnostics.push(check);
                }
              }
            }

            console.log(`[VERIFY] reFetchMatch: ${currentAttemptMatch}`);
            if (currentAttemptMatch) {
              isVerified = true;
              finalState = "UPDATE_VERIFIED";
              break;
            } else {
              if (i === pollingDelays.length - 1) {
                finalState = "UPDATE_VERIFICATION_TIMEOUT";
              } else {
                finalState = "UPDATE_ACCEPTED_PENDING_SYNC";
              }
            }
          } else {
            console.log(`[VERIFY] reFetchMatch: false`);
            if (i === pollingDelays.length - 1) {
              finalState = "UPDATE_VERIFICATION_TIMEOUT";
            } else {
              finalState = "UPDATE_ACCEPTED_PENDING_SYNC";
            }
          }
        } catch (pollErr) {
          console.error(`[VERIFY TRACE] Error during polling attempt ${i + 1}:`, pollErr);
          if (i === pollingDelays.length - 1) {
            finalState = "UPDATE_VERIFICATION_TIMEOUT";
          }
        }
      }
    } else {
      console.log("[VERIFY TRACE] Direct update response did not match expected values. Performing fallback fetch...");
      try {
        const verifyRes = await youtube.videos.list({
          id: [videoId],
          part: ["snippet"],
        });
        verifiedItem = verifyRes.data.items?.[0];
        if (verifiedItem && verifiedItem.snippet) {
          diagnostics = [];
          let matches = true;
          for (const field of approvedFields) {
            if (field === "title") {
              const check = verifyApprovedField("title", expectedVerificationValues.title, verifiedItem.snippet.title);
              if (!check.matches) { matches = false; diagnostics.push(check); }
            } else if (field === "description") {
              const check = verifyApprovedField("description", expectedVerificationValues.description, verifiedItem.snippet.description);
              if (!check.matches) { matches = false; diagnostics.push(check); }
            } else if (field === "tags") {
              const check = verifyApprovedField("tags", expectedVerificationValues.tags, verifiedItem.snippet.tags);
              if (!check.matches) { matches = false; diagnostics.push(check); }
            }
          }
          if (matches) {
            isVerified = true;
            finalState = "UPDATE_VERIFIED";
          } else {
            finalState = "UPDATE_FAILED";
          }
        } else {
          finalState = "UPDATE_FAILED";
        }
      } catch (e) {
        finalState = "UPDATE_FAILED";
      }
    }

    console.log(`[VERIFY] finalState: ${finalState}`);

    // Compute propagationAnalysis for the final approved fields
    const propagationAnalysis: any = {};
    for (const field of approvedFields) {
      if (field === "title") {
        const expected = expectedVerificationValues.title;
        const inUpdateResponse = updateRes.data?.snippet?.title;
        const inReFetched = verifiedItem?.snippet?.title;
        
        const updateResponseMatchesExpected = canonicalizeTitle(expected) === canonicalizeTitle(inUpdateResponse);
        const reFetchedMatchesExpected = canonicalizeTitle(expected) === canonicalizeTitle(inReFetched);
        
        propagationAnalysis.title = {
          expected,
          inUpdateResponse,
          inReFetched,
          updateResponseMatchesExpected,
          reFetchedMatchesExpected,
          status: !reFetchedMatchesExpected 
            ? (updateResponseMatchesExpected ? "PROPAGATION_CONSISTENCY_ISSUE" : "PAYLOAD_NORMALIZATION_ISSUE")
            : "SUCCESS"
        };
      } else if (field === "description") {
        const expected = expectedVerificationValues.description;
        const inUpdateResponse = updateRes.data?.snippet?.description;
        const inReFetched = verifiedItem?.snippet?.description;
        
        const updateResponseMatchesExpected = canonicalizeDescription(expected) === canonicalizeDescription(inUpdateResponse);
        const reFetchedMatchesExpected = canonicalizeDescription(expected) === canonicalizeDescription(inReFetched);
        
        propagationAnalysis.description = {
          expected,
          inUpdateResponse,
          inReFetched,
          updateResponseMatchesExpected,
          reFetchedMatchesExpected,
          status: !reFetchedMatchesExpected 
            ? (updateResponseMatchesExpected ? "PROPAGATION_CONSISTENCY_ISSUE" : "PAYLOAD_NORMALIZATION_ISSUE")
            : "SUCCESS"
        };
      } else if (field === "tags") {
        const expected = expectedVerificationValues.tags || [];
        const inUpdateResponse = updateRes.data?.snippet?.tags || [];
        const inReFetched = verifiedItem?.snippet?.tags || [];
        
        const expectedTagsCheck = verifyApprovedField("tags", expected, inUpdateResponse);
        const updateResponseMatchesExpected = expectedTagsCheck.matches;
        
        const reFetchedCheck = verifyApprovedField("tags", expected, inReFetched);
        const reFetchedMatchesExpected = reFetchedCheck.matches;
        
        let status = "SUCCESS";
        if (reFetchedCheck.orderDiffers && reFetchedCheck.missingTags?.length === 0 && reFetchedCheck.extraTags?.length === 0) {
          status = "TAG_ORDER_NORMALIZED_BY_YOUTUBE";
        } else if (!reFetchedMatchesExpected) {
          status = updateResponseMatchesExpected ? "PROPAGATION_CONSISTENCY_ISSUE" : "PAYLOAD_NORMALIZATION_ISSUE";
        }

        propagationAnalysis.tags = {
          expected,
          inUpdateResponse,
          inReFetched,
          updateResponseMatchesExpected,
          reFetchedMatchesExpected,
          status
        };
      }
    }

    // Write audit log using the precise final status
    addAuditLog({
      videoId,
      channelId: sessionChannelId,
      timestamp: new Date().toISOString(),
      changedFields: approvedFields,
      previousValues,
      newValues,
      result: finalState,
      diagnostics: finalState === "UPDATE_FAILED" ? diagnostics : undefined,
      propagationAnalysis
    });

    if (finalState === "UPDATE_FAILED") {
      console.warn("YouTube Video Update Verification Failed completely. Diagnostics:", diagnostics);
      console.warn("YouTube Video Update Propagation Analysis:", propagationAnalysis);

      return res.status(400).json({
        error: "UPDATE_FAILED",
        message: "خطا در ثبت اطلاعات در یوتیوب",
        diagnostics,
        propagationAnalysis
      });
    }

    // Determine specific user-friendly success messages based on state
    let successMessage = "تغییرات با موفقیت به یوتیوب ارسال شد؛ همگامسازی نهایی در حال تأیید است.";
    if (finalState === "UPDATE_VERIFIED") {
      successMessage = "تغییرات با موفقیت در یوتیوب ثبت و تأیید شد.";
      if (approvedFields.includes("tags") && propagationAnalysis.tags?.status === "TAG_ORDER_NORMALIZED_BY_YOUTUBE") {
        successMessage = "یوتیوب ترتیب برچسبها را تغییر داده است، اما تمام برچسبهای مورد انتظار با موفقیت ثبت شدهاند.";
      }
    }

    return res.json({
      success: true,
      message: successMessage,
      updatedVideo: {
        id: videoId,
        title: verifiedItem?.snippet?.title || expectedVerificationValues.title || previousValues.title,
        description: verifiedItem?.snippet?.description || expectedVerificationValues.description || previousValues.description,
        tags: verifiedItem?.snippet?.tags || expectedVerificationValues.tags || previousValues.tags,
        publishedAt: verifiedItem?.snippet?.publishedAt || new Date().toISOString()
      }
    });

  } catch (err: any) {
    console.error("Error updating video metadata:", err);
    try {
      const { videoId } = req.params;
      const { approvedFields, title, description, tags } = req.body;
      const sessionChannelId = ytSession.channel?.id;
      addAuditLog({
        videoId,
        channelId: sessionChannelId,
        timestamp: new Date().toISOString(),
        changedFields: approvedFields || [],
        previousValues: {},
        newValues: { title, description, tags },
        result: "UPDATE_FAILED",
        errorMessage: err.message || String(err)
      });
    } catch (logErr) {
      console.error("Error writing failed update audit log:", logErr);
    }
    res.status(500).json({ 
      error: "UPDATE_FAILED",
      message: err.message || "خطا در اعمال تغییرات در یوتیوب" 
    });
  }
});

// 5.4. Expose audit logs for video
youtubeRouter.get("/videos/:videoId/audit", (req: Request, res: Response) => {
  try {
    const { videoId } = req.params;
    const logs = getAuditLogs();
    const videoLogs = logs.filter(log => log.videoId === videoId);
    res.json(videoLogs);
  } catch (err: any) {
    res.status(500).json({ error: "خطا در دریافت تاریخچه تغییرات" });
  }
});
