import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const DATA_DIR = path.join(process.cwd(), 'data');
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');
const VIDEOS_FILE = path.join(DATA_DIR, 'videos.json');
const ANALYTICS_FILE = path.join(DATA_DIR, 'analytics.json');

export interface VideoMetadata {
  id: string;
  filename: string;
  duration: number;
  createdAt: string;
}

export interface VideoAnalytics {
  videoId: string;
  views: number;
  maxCompletionPercentage: number;
}

// Ensure directories exist
export function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!fs.existsSync(VIDEOS_FILE)) {
    fs.writeFileSync(VIDEOS_FILE, JSON.stringify([]));
  }
  if (!fs.existsSync(ANALYTICS_FILE)) {
    fs.writeFileSync(ANALYTICS_FILE, JSON.stringify([]));
  }
}

// Video operations
export function saveVideo(file: Buffer, duration: number): VideoMetadata {
  ensureDirectories();
  const id = uuidv4();
  const filename = `${id}.webm`;
  const filepath = path.join(UPLOADS_DIR, filename);
  
  fs.writeFileSync(filepath, file);
  
  const metadata: VideoMetadata = {
    id,
    filename,
    duration,
    createdAt: new Date().toISOString(),
  };
  
  const videos = getAllVideos();
  videos.push(metadata);
  fs.writeFileSync(VIDEOS_FILE, JSON.stringify(videos, null, 2));
  
  return metadata;
}

export function getAllVideos(): VideoMetadata[] {
  ensureDirectories();
  const data = fs.readFileSync(VIDEOS_FILE, 'utf-8');
  return JSON.parse(data);
}

export function getVideoById(id: string): VideoMetadata | null {
  const videos = getAllVideos();
  return videos.find(v => v.id === id) || null;
}

// Analytics operations
export function getAnalytics(videoId: string): VideoAnalytics {
  ensureDirectories();
  const data = fs.readFileSync(ANALYTICS_FILE, 'utf-8');
  const analytics: VideoAnalytics[] = JSON.parse(data);
  const existing = analytics.find(a => a.videoId === videoId);
  
  if (existing) {
    return existing;
  }
  
  return {
    videoId,
    views: 0,
    maxCompletionPercentage: 0,
  };
}

export function incrementViews(videoId: string): void {
  ensureDirectories();
  const data = fs.readFileSync(ANALYTICS_FILE, 'utf-8');
  const analytics: VideoAnalytics[] = JSON.parse(data);
  const index = analytics.findIndex(a => a.videoId === videoId);
  
  if (index >= 0) {
    analytics[index].views++;
  } else {
    analytics.push({
      videoId,
      views: 1,
      maxCompletionPercentage: 0,
    });
  }
  
  fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(analytics, null, 2));
}

export function updateCompletion(videoId: string, percentage: number): void {
  ensureDirectories();
  const data = fs.readFileSync(ANALYTICS_FILE, 'utf-8');
  const analytics: VideoAnalytics[] = JSON.parse(data);
  const index = analytics.findIndex(a => a.videoId === videoId);
  
  if (index >= 0) {
    if (percentage > analytics[index].maxCompletionPercentage) {
      analytics[index].maxCompletionPercentage = percentage;
    }
  } else {
    analytics.push({
      videoId,
      views: 0,
      maxCompletionPercentage: percentage,
    });
  }
  
  fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(analytics, null, 2));
}
