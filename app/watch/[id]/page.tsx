'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Video, Eye, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'

interface VideoData {
  id: string
  filename: string
  duration: number
  createdAt: string
}

interface Analytics {
  views: number
  maxCompletionPercentage: number
}

export default function WatchPage() {
  const params = useParams()
  const videoId = params.id as string
  
  const [video, setVideo] = useState<VideoData | null>(null)
  const [analytics, setAnalytics] = useState<Analytics>({ views: 0, maxCompletionPercentage: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  
  const videoRef = useRef<HTMLVideoElement>(null)
  const viewTrackedRef = useRef(false)

  useEffect(() => {
    const fetchVideo = async () => {
      try {
        const response = await fetch(`/api/videos/${videoId}`)
        const data = await response.json()
        
        if (response.ok) {
          setVideo(data)
        } else {
          setError('Video not found')
        }
      } catch (err) {
        console.error('Error fetching video:', err)
        setError('Failed to load video')
      } finally {
        setLoading(false)
      }
    }
    
    const fetchAnalytics = async () => {
      try {
        const response = await fetch(`/api/analytics?videoId=${videoId}`)
        const data = await response.json()
        if (response.ok) {
          setAnalytics(data)
        }
      } catch (err) {
        console.error('Error fetching analytics:', err)
      }
    }
    
    if (videoId) {
      fetchVideo()
      fetchAnalytics()
    }
  }, [videoId])

  useEffect(() => {
    if (!video || viewTrackedRef.current) return
    
    // Track view
    const trackView = async () => {
      try {
        await fetch('/api/analytics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ videoId, action: 'view' }),
        })
        viewTrackedRef.current = true
      } catch (err) {
        console.error('Error tracking view:', err)
      }
    }
    
    trackView()
  }, [video, videoId])

  useEffect(() => {
    const videoElement = videoRef.current
    if (!videoElement || !video) return
    
    const updateCompletion = async () => {
      const percentage = (videoElement.currentTime / videoElement.duration) * 100
      
      try {
        await fetch('/api/analytics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            videoId,
            action: 'completion',
            percentage: Math.round(percentage),
          }),
        })
      } catch (err) {
        console.error('Error updating completion:', err)
      }
    }
    
    const handleTimeUpdate = () => {
      if (videoElement.currentTime > 0) {
        updateCompletion()
      }
    }
    
    // Update every 5 seconds
    let lastUpdate = 0
    const throttledUpdate = () => {
      const now = Date.now()
      if (now - lastUpdate > 5000) {
        handleTimeUpdate()
        lastUpdate = now
      }
    }
    
    videoElement.addEventListener('timeupdate', throttledUpdate)
    videoElement.addEventListener('ended', handleTimeUpdate)
    
    return () => {
      videoElement.removeEventListener('timeupdate', throttledUpdate)
      videoElement.removeEventListener('ended', handleTimeUpdate)
    }
  }, [video, videoId])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="text-slate-400 text-lg">Loading video...</div>
      </div>
    )
  }

  if (error || !video) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <Card className="bg-slate-900/50 border-slate-800 backdrop-blur max-w-md">
          <CardHeader>
            <CardTitle className="text-slate-100">Video Not Found</CardTitle>
            <CardDescription className="text-slate-400">
              {error || 'The video you are looking for does not exist.'}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <div className="container max-w-5xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-gradient-to-br from-red-600 to-red-800 rounded-lg">
              <Video className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-red-500 to-red-700 bg-clip-text text-transparent">
              RecordX
            </h1>
          </div>
        </div>

        {/* Video Player */}
        <Card className="mb-6 bg-slate-900/50 border-slate-800 backdrop-blur">
          <CardContent className="p-0">
            <div className="relative rounded-lg overflow-hidden bg-black">
              <video
                ref={videoRef}
                src={`/uploads/${video.filename}`}
                controls
                className="w-full"
                style={{ maxHeight: '600px' }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Video Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Card className="bg-slate-900/50 border-slate-800 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-slate-100 text-lg">Video Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Duration</span>
                <span className="text-slate-200 font-medium">{formatDuration(video.duration)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Uploaded</span>
                <span className="text-slate-200 font-medium">{formatDate(video.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Video ID</span>
                <span className="text-slate-200 font-mono text-xs">{video.id.slice(0, 8)}...</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/50 border-slate-800 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-slate-100 text-lg flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-red-500" />
                Analytics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400 flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  Views
                </span>
                <span className="text-slate-200 font-medium text-lg">{analytics.views}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Max Completion</span>
                <span className="text-slate-200 font-medium text-lg">{analytics.maxCompletionPercentage}%</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 mt-2">
                <div
                  className="bg-gradient-to-r from-red-600 to-red-700 h-2 rounded-full transition-all"
                  style={{ width: `${analytics.maxCompletionPercentage}%` }}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <div className="text-center text-slate-500 text-sm">
          <p>Created with RecordX - Screen Recording Made Simple</p>
        </div>
      </div>
    </div>
  )
}
