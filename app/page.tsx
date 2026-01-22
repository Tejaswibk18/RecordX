'use client'

import { useState, useRef, useEffect } from 'react'
import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile, toBlobURL } from '@ffmpeg/util'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Slider } from '@/components/ui/slider'
import { Video, Circle, Square, Upload, Scissors, Play, Pause } from 'lucide-react'
import { toast } from 'sonner'

export default function Home() {
  const [isRecording, setIsRecording] = useState(false)
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null)
  const [recordingTime, setRecordingTime] = useState(0)
  const [videoDuration, setVideoDuration] = useState(0)
  const [trimStart, setTrimStart] = useState(0)
  const [trimEnd, setTrimEnd] = useState(0)
  const [isTrimming, setIsTrimming] = useState(false)
  const [trimmedBlob, setTrimmedBlob] = useState<Blob | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const videoRef = useRef<HTMLVideoElement>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const ffmpegRef = useRef<FFmpeg | null>(null)
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  useEffect(() => {
    if (videoDuration > 0) {
      setTrimEnd(videoDuration)
    }
  }, [videoDuration])

  const loadFFmpeg = async () => {
    if (ffmpegLoaded) return
    
    try {
      const ffmpeg = new FFmpeg()
      ffmpegRef.current = ffmpeg
      
      const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd'
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      })
      
      setFfmpegLoaded(true)
      toast.success('FFmpeg loaded successfully')
    } catch (error) {
      console.error('Failed to load FFmpeg:', error)
      toast.error('Failed to load video trimming library')
    }
  }

  const startRecording = async () => {
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { mediaSource: 'screen' as any },
        audio: true,
      })
      
      let audioStream: MediaStream | null = null
      try {
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true })
      } catch (err) {
        console.log('No microphone access, recording without mic')
      }
      
      const tracks = [...displayStream.getTracks()]
      if (audioStream) {
        tracks.push(...audioStream.getAudioTracks())
      }
      
      const combinedStream = new MediaStream(tracks)
      
      const mediaRecorder = new MediaRecorder(combinedStream, {
        mimeType: 'video/webm;codecs=vp8,opus',
      })
      
      chunksRef.current = []
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' })
        setRecordedBlob(blob)
        setTrimmedBlob(null)
        setShareUrl('')
        
        // Stop all tracks
        combinedStream.getTracks().forEach(track => track.stop())
        
        // Load video to get duration
        const url = URL.createObjectURL(blob)
        const video = document.createElement('video')
        video.preload = 'metadata'
        video.onloadedmetadata = () => {
          setVideoDuration(video.duration)
          setTrimStart(0)
          setTrimEnd(video.duration)
          URL.revokeObjectURL(url)
        }
        video.src = url
      }
      
      mediaRecorderRef.current = mediaRecorder
      mediaRecorder.start(1000)
      setIsRecording(true)
      setRecordingTime(0)
      
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1)
      }, 1000)
      
      toast.success('Recording started!')
    } catch (error) {
      console.error('Error starting recording:', error)
      toast.error('Failed to start recording. Please grant permissions.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
      
      toast.success('Recording stopped!')
    }
  }

  const trimVideo = async () => {
    if (!recordedBlob || !ffmpegLoaded) {
      if (!ffmpegLoaded) {
        toast.error('Please wait for FFmpeg to load first')
        await loadFFmpeg()
      }
      return
    }
    
    if (trimStart >= trimEnd) {
      toast.error('Invalid trim range')
      return
    }
    
    setIsTrimming(true)
    
    try {
      const ffmpeg = ffmpegRef.current!
      
      await ffmpeg.writeFile('input.webm', await fetchFile(recordedBlob))
      
      const duration = trimEnd - trimStart
      await ffmpeg.exec([
        '-i', 'input.webm',
        '-ss', trimStart.toString(),
        '-t', duration.toString(),
        '-c', 'copy',
        'output.webm'
      ])
      
      const data = await ffmpeg.readFile('output.webm')
      const trimmedBlob = new Blob([data], { type: 'video/webm' })
      setTrimmedBlob(trimmedBlob)
      
      toast.success('Video trimmed successfully!')
    } catch (error) {
      console.error('Error trimming video:', error)
      toast.error('Failed to trim video')
    } finally {
      setIsTrimming(false)
    }
  }

  const uploadVideo = async () => {
    const videoToUpload = trimmedBlob || recordedBlob
    
    if (!videoToUpload) {
      toast.error('No video to upload')
      return
    }
    
    setIsUploading(true)
    
    try {
      const formData = new FormData()
      formData.append('video', videoToUpload, 'recording.webm')
      formData.append('duration', (trimmedBlob ? (trimEnd - trimStart) : videoDuration).toString())
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })
      
      const data = await response.json()
      
      if (data.success) {
        setShareUrl(window.location.origin + data.shareUrl)
        toast.success('Video uploaded successfully!')
      } else {
        toast.error('Upload failed')
      }
    } catch (error) {
      console.error('Upload error:', error)
      toast.error('Failed to upload video')
    } finally {
      setIsUploading(false)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const activeBlob = trimmedBlob || recordedBlob
  const videoUrl = activeBlob ? URL.createObjectURL(activeBlob) : ''

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <div className="container max-w-5xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-gradient-to-br from-red-600 to-red-800 rounded-xl">
              <Video className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-5xl font-bold bg-gradient-to-r from-red-500 to-red-700 bg-clip-text text-transparent">
              RecordX
            </h1>
          </div>
          <p className="text-slate-400 text-lg">
            Screen recording, trimming & sharing made simple
          </p>
        </div>

        {/* Recording Card */}
        <Card className="mb-8 bg-slate-900/50 border-slate-800 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-slate-100 flex items-center gap-2">
              <Circle className={isRecording ? "h-5 w-5 text-red-500 animate-pulse" : "h-5 w-5 text-slate-500"} fill={isRecording ? "currentColor" : "none"} />
              {isRecording ? 'Recording in Progress' : 'Start New Recording'}
            </CardTitle>
            <CardDescription className="text-slate-400">
              Capture your screen and microphone
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              {!isRecording ? (
                <Button
                  onClick={startRecording}
                  size="lg"
                  className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-lg shadow-red-900/50"
                >
                  <Circle className="mr-2 h-5 w-5" fill="currentColor" />
                  Start Recording
                </Button>
              ) : (
                <Button
                  onClick={stopRecording}
                  size="lg"
                  variant="destructive"
                  className="bg-slate-700 hover:bg-slate-600"
                >
                  <Square className="mr-2 h-4 w-4" />
                  Stop Recording
                </Button>
              )}
              
              {isRecording && (
                <div className="text-slate-300 text-lg font-mono">
                  {formatTime(recordingTime)}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Video Preview & Trim */}
        {recordedBlob && (
          <Card className="mb-8 bg-slate-900/50 border-slate-800 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-slate-100 flex items-center gap-2">
                <Scissors className="h-5 w-5 text-red-500" />
                Video Preview & Trim
              </CardTitle>
              <CardDescription className="text-slate-400">
                Preview your recording and trim if needed
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Video Player */}
              <div className="relative rounded-lg overflow-hidden bg-black">
                <video
                  ref={videoRef}
                  src={videoUrl}
                  controls
                  className="w-full"
                  style={{ maxHeight: '400px' }}
                />
              </div>

              {/* Trim Controls */}
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm text-slate-400">
                  <span>Trim Range</span>
                  <span>{formatTime(trimStart)} - {formatTime(trimEnd)}</span>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm text-slate-300">Start Time (seconds)</label>
                    <Input
                      type="number"
                      min="0"
                      max={videoDuration}
                      step="0.1"
                      value={trimStart.toFixed(1)}
                      onChange={(e) => setTrimStart(Math.max(0, Math.min(parseFloat(e.target.value) || 0, trimEnd - 0.1)))}
                      className="bg-[#020617] border-[#1E293B] text-[#F8FAFC] placeholder:text-[#64748B] caret-[#F8FAFC] focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626]"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm text-slate-300">End Time (seconds)</label>
                    <Input
                      type="number"
                      min="0"
                      max={videoDuration}
                      step="0.1"
                      value={trimEnd.toFixed(1)}
                      onChange={(e) => setTrimEnd(Math.min(videoDuration, Math.max(parseFloat(e.target.value) || videoDuration, trimStart + 0.1)))}
                      className="bg-[#020617] border-[#1E293B] text-[#F8FAFC] placeholder:text-[#64748B] caret-[#F8FAFC] focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626]"
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={loadFFmpeg}
                    disabled={ffmpegLoaded || isTrimming}
                    className="bg-slate-700 hover:bg-slate-600"
                  >
                    {ffmpegLoaded ? 'FFmpeg Loaded' : 'Load FFmpeg'}
                  </Button>
                  <Button
                    onClick={trimVideo}
                    disabled={!ffmpegLoaded || isTrimming || trimStart >= trimEnd}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    <Scissors className="mr-2 h-4 w-4" />
                    {isTrimming ? 'Trimming...' : 'Trim Video'}
                  </Button>
                </div>
                
                {trimmedBlob && (
                  <div className="p-3 bg-green-950/50 border border-green-800 rounded-lg">
                    <p className="text-green-400 text-sm">✓ Video trimmed successfully!</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Upload Card */}
        {recordedBlob && (
          <Card className="bg-slate-900/50 border-slate-800 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-slate-100 flex items-center gap-2">
                <Upload className="h-5 w-5 text-red-500" />
                Upload & Share
              </CardTitle>
              <CardDescription className="text-slate-400">
                Upload your video and get a shareable link
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={uploadVideo}
                disabled={isUploading}
                size="lg"
                className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-lg shadow-red-900/50"
              >
                <Upload className="mr-2 h-5 w-5" />
                {isUploading ? 'Uploading...' : 'Upload Video'}
              </Button>
              
              {shareUrl && (
                <div className="space-y-2">
                  <label className="text-sm text-slate-300">Share Link</label>
                  <div className="flex gap-2">
                    <Input
                      value={shareUrl}
                      readOnly
                      className="bg-[#020617] border-[#1E293B] text-[#E5E7EB] caret-[#F8FAFC] font-mono text-sm focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626] cursor-text"
                    />
                    <Button
                      onClick={() => {
                        navigator.clipboard.writeText(shareUrl)
                        toast.success('Link copied to clipboard!')
                      }}
                      className="bg-slate-700 hover:bg-slate-600 shrink-0"
                    >
                      Copy
                    </Button>
                  </div>
                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-red-500 hover:text-red-400 text-sm inline-flex items-center gap-1"
                  >
                    View video page →
                  </a>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
