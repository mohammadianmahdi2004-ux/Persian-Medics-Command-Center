/**
 * Utility to extract and compress the audio track from video/audio files
 * using the browser's Web Audio API and OfflineAudioContext.
 * This converts heavy video files (up to 200MB) into ultra-compact,
 * high-fidelity 16kHz mono PCM WAV files of only 1-8MB, bypassing any gateway payload limits.
 */

export function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numOfChan = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // raw PCM
  const bitDepth = 16;
  
  let result;
  if (numOfChan === 1) {
    result = buffer.getChannelData(0);
  } else {
    // Interleave channels if stereo
    const ch1 = buffer.getChannelData(0);
    const ch2 = buffer.getChannelData(1);
    result = new Float32Array(ch1.length + ch2.length);
    let index = 0;
    let inputIndex = 0;
    while (index < result.length) {
      result[index++] = ch1[inputIndex];
      result[index++] = ch2[inputIndex];
      inputIndex++;
    }
  }
  
  const bufferLength = result.length * 2;
  const wavBuffer = new ArrayBuffer(44 + bufferLength);
  const view = new DataView(wavBuffer);
  
  /* RIFF identifier */
  writeString(view, 0, 'RIFF');
  /* file length */
  view.setUint32(4, 36 + bufferLength, true);
  /* RIFF type */
  writeString(view, 8, 'WAVE');
  /* format chunk identifier */
  writeString(view, 12, 'fmt ');
  /* format chunk length */
  view.setUint32(16, 16, true);
  /* sample format (raw) */
  view.setUint16(20, format, true);
  /* channel count */
  view.setUint16(22, numOfChan, true);
  /* sample rate */
  view.setUint32(24, sampleRate, true);
  /* byte rate (sample rate * block align) */
  view.setUint32(28, sampleRate * numOfChan * (bitDepth / 8), true);
  /* block align (channel count * bytes per sample) */
  view.setUint16(32, numOfChan * (bitDepth / 8), true);
  /* bits per sample */
  view.setUint16(34, bitDepth, true);
  /* data chunk identifier */
  writeString(view, 36, 'data');
  /* data chunk length */
  view.setUint32(40, bufferLength, true);
  
  // Write PCM audio samples
  floatTo16BitPCM(view, 44, result);
  
  return new Blob([view], { type: 'audio/wav' });
}

function floatTo16BitPCM(output: DataView, offset: number, input: Float32Array) {
  for (let i = 0; i < input.length; i++, offset += 2) {
    let s = Math.max(-1, Math.min(1, input[i]));
    output.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

export async function extractAndCompressAudio(
  file: File,
  onProgress: (status: string) => void
): Promise<{ blob: Blob; base64: string } | null> {
  try {
    onProgress("در حال خواندن فایل دیجیتال...");
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const arrayBuffer = await file.arrayBuffer();
    
    onProgress("در حال استخراج و رمزگشایی صدای ویدیو (ممکن است چند ثانیه طول بکشد)...");
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    
    const originalDuration = audioBuffer.duration;
    // Limit to maximum 5 minutes of audio to ensure payload is under 8MB and save browser memory/network limits
    const maxDuration = 300; 
    const duration = Math.min(originalDuration, maxDuration);
    
    // Choose dynamic sample rate to optimize file size
    let targetSampleRate = 11025; // default for short videos (11kHz)
    if (duration > 180) { // > 3 mins, use 8kHz to keep file size ultra small (under 4.8MB)
      targetSampleRate = 8000;
    }
    
    if (originalDuration > maxDuration) {
      onProgress(`ویدیو طولانی است (${Math.floor(originalDuration / 60)} دقیقه). ۵ دقیقه ابتدایی جهت آنالیز سئو استخراج می‌شود...`);
    } else {
      onProgress(`در حال فشرده‌سازی و نمونه‌برداری به فرکانس بهینه ${targetSampleRate / 1000} کیلوهرتز تک‌کاناله...`);
    }
    
    const numberOfChannels = 1; // mono
    const targetLength = Math.floor(duration * targetSampleRate);
    
    // Create an OfflineAudioContext to render the downsampled mono audio
    const offlineCtx = new OfflineAudioContext(numberOfChannels, targetLength, targetSampleRate);
    
    // Create a source node
    const bufferSource = offlineCtx.createBufferSource();
    bufferSource.buffer = audioBuffer;
    bufferSource.connect(offlineCtx.destination);
    bufferSource.start();
    
    const renderedBuffer = await offlineCtx.startRendering();
    
    onProgress("در حال کدگذاری نهایی فایل صوتی WAV...");
    const wavBlob = audioBufferToWav(renderedBuffer);
    
    onProgress("فشرده‌سازی موفقیت‌آمیز!");
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve({
          blob: wavBlob,
          base64: reader.result as string
        });
      };
      reader.readAsDataURL(wavBlob);
    });
  } catch (err) {
    console.error("Audio extraction failed:", err);
    return null;
  }
}

export async function extractVideoFrames(
  file: File,
  maxFrames = 4,
  onProgress?: (status: string) => void
): Promise<string[]> {
  return new Promise((resolve) => {
    if (!file.type.startsWith("video/")) {
      resolve([]);
      return;
    }

    try {
      onProgress?.("در حال آماده‌سازی برای استخراج فریم‌های ویدیویی...");
      const video = document.createElement("video");
      video.preload = "auto";
      video.muted = true;
      video.playsInline = true;

      const fileURL = URL.createObjectURL(file);
      video.src = fileURL;

      video.onloadedmetadata = async () => {
        try {
          const duration = video.duration;
          if (!duration || isNaN(duration)) {
            URL.revokeObjectURL(fileURL);
            resolve([]);
            return;
          }

          const frames: string[] = [];
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");

          // Determine target timestamps (e.g. 10%, 35%, 60%, 85%)
          const targetTimes = Array.from({ length: maxFrames }, (_, i) => {
            const ratio = 0.1 + (i * 0.75) / (maxFrames - 1 || 1);
            return duration * ratio;
          });

          for (let i = 0; i < targetTimes.length; i++) {
            const time = targetTimes[i];
            onProgress?.(`در حال استخراج فریم تصویری ${i + 1} از ${maxFrames}...`);
            
            video.currentTime = time;
            
            await new Promise<void>((seekResolve) => {
              const onSeeked = () => {
                video.removeEventListener("seeked", onSeeked);
                seekResolve();
              };
              video.addEventListener("seeked", onSeeked);
              setTimeout(() => {
                video.removeEventListener("seeked", onSeeked);
                seekResolve();
              }, 1500);
            });

            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 360;
            
            const maxDimension = 640;
            if (canvas.width > maxDimension) {
              const ratio = maxDimension / canvas.width;
              canvas.width = maxDimension;
              canvas.height = Math.round(canvas.height * ratio);
            }

            if (ctx) {
              try {
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
                frames.push(dataUrl);
              } catch (e) {
                console.error("Failed to draw video frame:", e);
              }
            }
          }

          URL.revokeObjectURL(fileURL);
          resolve(frames);
        } catch (err) {
          console.error("Error during video frame processing:", err);
          URL.revokeObjectURL(fileURL);
          resolve([]);
        }
      };

      video.onerror = (e) => {
        console.warn("Video element load error:", e);
        URL.revokeObjectURL(fileURL);
        resolve([]);
      };

      setTimeout(() => {
        URL.revokeObjectURL(fileURL);
        resolve([]);
      }, 12000);

    } catch (error) {
      console.error("extractVideoFrames overall error:", error);
      resolve([]);
    }
  });
}

