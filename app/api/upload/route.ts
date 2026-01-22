import { NextRequest, NextResponse } from 'next/server';
import { saveVideo } from '@/lib/storage';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('video') as File;
    const duration = parseFloat(formData.get('duration') as string) || 0;
    
    if (!file) {
      return NextResponse.json(
        { error: 'No video file provided' },
        { status: 400 }
      );
    }
    
    const buffer = Buffer.from(await file.arrayBuffer());
    const metadata = saveVideo(buffer, duration);
    
    return NextResponse.json({
      success: true,
      video: metadata,
      shareUrl: `/watch/${metadata.id}`,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload video' },
      { status: 500 }
    );
  }
}
