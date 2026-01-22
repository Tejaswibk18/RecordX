# RecordX - Screen Recording MVP

A modern, browser-based screen recording application built with Next.js 14, TypeScript, and Tailwind CSS.

## Features

### 🎥 Screen Recording
- **MediaRecorder API Integration**: Capture screen + microphone audio
- **Real-time Timer**: Track recording duration
- **Start/Stop Controls**: Easy-to-use recording interface

### ✂️ Video Trimming
- **FFmpeg.wasm**: Client-side video trimming (no server processing needed)
- **Precise Control**: Set start and end times in seconds
- **Video Preview**: Watch your recording before uploading

### 📤 Upload & Sharing
- **File-based Storage**: Videos stored locally in `/public/uploads`
- **Instant Share Links**: Get shareable URLs immediately after upload
- **No Cloud Required**: 100% self-hosted solution

### 📊 Analytics
- **View Tracking**: Automatic view count on watch page load
- **Completion Percentage**: Track how much of the video viewers watch
- **Real-time Updates**: Analytics update as viewers watch

### 🎨 Modern UI
- **Dark Theme**: Professional slate color scheme
- **Red Accents**: Crimson gradient primary colors (#DC2626)
- **Responsive Design**: Works on all screen sizes
- **shadcn/ui Components**: Beautiful, accessible UI components

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Video Processing**: FFmpeg.wasm
- **Storage**: File-based JSON persistence
- **Recording**: MediaRecorder API

## Project Structure

```
/app
├── app/
│   ├── page.tsx                    # Main recording interface
│   ├── watch/[id]/page.tsx         # Public watch page
│   ├── api/
│   │   ├── upload/route.ts         # Video upload endpoint
│   │   ├── analytics/route.ts      # Analytics tracking
│   │   └── videos/[id]/route.ts    # Video metadata retrieval
│   ├── layout.tsx                  # Root layout
│   └── globals.css                 # Global styles + theme
├── lib/
│   └── storage.ts                  # File-based persistence logic
├── data/
│   ├── videos.json                 # Video metadata
│   └── analytics.json              # Analytics data
└── public/
    └── uploads/                    # Uploaded video files
```

## API Endpoints

### POST /api/upload
Upload a video file and get metadata + share URL.

**Request**: multipart/form-data
- `video`: Video file (webm)
- `duration`: Video duration in seconds

**Response**:
```json
{
  "success": true,
  "video": {
    "id": "uuid",
    "filename": "uuid.webm",
    "duration": 120,
    "createdAt": "2025-01-22T..."
  },
  "shareUrl": "/watch/uuid"
}
```

### GET /api/videos/[id]
Retrieve video metadata by ID.

**Response**:
```json
{
  "id": "uuid",
  "filename": "uuid.webm",
  "duration": 120,
  "createdAt": "2025-01-22T..."
}
```

### POST /api/analytics
Track views and completion percentage.

**Request**:
```json
{
  "videoId": "uuid",
  "action": "view" | "completion",
  "percentage": 75  // only for completion action
}
```

### GET /api/analytics?videoId=[id]
Get analytics for a video.

**Response**:
```json
{
  "videoId": "uuid",
  "views": 42,
  "maxCompletionPercentage": 85
}
```

## Installation & Setup

1. **Install dependencies**:
```bash
yarn install
```

2. **Start development server**:
```bash
yarn dev
```

3. **Access the application**:
```
http://localhost:3000
```

## How to Use

1. **Record**:
   - Click "Start Recording"
   - Select screen/window/tab to record
   - Allow microphone access (optional)
   - Click "Stop Recording" when done

2. **Trim** (optional):
   - Click "Load FFmpeg" (first time only)
   - Set start and end times
   - Click "Trim Video"

3. **Upload & Share**:
   - Click "Upload Video"
   - Copy the share link
   - Share with anyone!

4. **Watch**:
   - Open share link
   - Video plays with analytics tracking
   - View count and completion stats update automatically

## Features in Detail

### Recording
- Uses `navigator.mediaDevices.getDisplayMedia()` for screen capture
- Combines screen and microphone audio into single stream
- Records in WebM format with VP8/Opus codecs
- Shows live recording timer

### Trimming
- Lazy-loads FFmpeg.wasm (~30MB) only when needed
- Processes video entirely in browser (no server upload)
- Supports precise trimming with 0.1s accuracy
- Maintains original video quality with `-c copy`

### Storage
- Videos: `/public/uploads/*.webm`
- Metadata: `/data/videos.json`
- Analytics: `/data/analytics.json`
- Persistent across server restarts

### Analytics
- View tracked once per page load
- Completion percentage updated every 5 seconds during playback
- Stores maximum completion reached (85% means viewer watched up to 85%)

## Browser Compatibility

- **Chrome/Edge**: ✅ Full support
- **Firefox**: ✅ Full support
- **Safari**: ⚠️ Limited support (may need polyfills)

**Requirements**:
- Modern browser with MediaRecorder API support
- HTTPS connection (required for screen capture API)
- Sufficient disk space for video storage

## Performance

- FFmpeg.wasm loads on-demand (~30MB download)
- Video trimming happens client-side (no server load)
- File-based storage for fast read/write
- No database required

## Limitations

- **No Authentication**: Anyone with link can view videos
- **No Deletion**: Videos cannot be deleted via UI
- **Local Storage Only**: Not suitable for multi-server deployments
- **Browser Memory**: Large videos may cause memory issues during trimming

## Future Enhancements

- [ ] User authentication
- [ ] Video deletion
- [ ] Cloud storage integration
- [ ] Video thumbnails
- [ ] Multiple video formats
- [ ] Batch upload
- [ ] Video collections/playlists
- [ ] Advanced analytics (geographic, device, etc.)

## License

MIT

## Credits

Built with:
- [Next.js](https://nextjs.org/)
- [FFmpeg.wasm](https://ffmpegwasm.netlify.app/)
- [Tailwind CSS](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/)
- [Lucide Icons](https://lucide.dev/)
