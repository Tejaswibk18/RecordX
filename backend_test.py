#!/usr/bin/env python3
"""
Backend API Testing for Screen Recording MVP
Tests all API endpoints: upload, videos, analytics
"""

import requests
import json
import os
import tempfile
import time
from pathlib import Path

# Get base URL from environment
BASE_URL = "https://recordhub-9.preview.emergentagent.com"
API_BASE = f"{BASE_URL}/api"

def create_test_video_file():
    """Create a small test video file for upload testing"""
    # Create a minimal WebM file (just header bytes for testing)
    webm_header = b'\x1a\x45\xdf\xa3\x9f\x42\x86\x81\x01\x42\xf7\x81\x01\x42\xf2\x81\x04\x42\xf3\x81\x08\x42\x82\x84webm\x42\x87\x81\x02\x42\x85\x81\x02'
    
    # Create temporary file
    temp_file = tempfile.NamedTemporaryFile(suffix='.webm', delete=False)
    temp_file.write(webm_header)
    temp_file.close()
    
    return temp_file.name

def test_upload_endpoint():
    """Test POST /api/upload endpoint"""
    print("\n=== Testing POST /api/upload ===")
    
    try:
        # Create test video file
        test_file_path = create_test_video_file()
        
        with open(test_file_path, 'rb') as f:
            files = {'video': ('test_video.webm', f, 'video/webm')}
            data = {'duration': '120.5'}
            
            response = requests.post(f"{API_BASE}/upload", files=files, data=data)
            
        # Clean up test file
        os.unlink(test_file_path)
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            result = response.json()
            if result.get('success') and result.get('video') and result.get('shareUrl'):
                print("✅ Upload endpoint working correctly")
                return result['video']['id']  # Return video ID for further tests
            else:
                print("❌ Upload response missing required fields")
                return None
        else:
            print(f"❌ Upload failed with status {response.status_code}")
            return None
            
    except Exception as e:
        print(f"❌ Upload test failed with error: {str(e)}")
        return None

def test_upload_error_cases():
    """Test upload endpoint error cases"""
    print("\n=== Testing Upload Error Cases ===")
    
    try:
        # Test without video file
        response = requests.post(f"{API_BASE}/upload", data={'duration': '120'})
        print(f"No file test - Status: {response.status_code}, Response: {response.text}")
        
        if response.status_code == 400:
            print("✅ Correctly handles missing video file")
        else:
            print("❌ Should return 400 for missing video file")
            
    except Exception as e:
        print(f"❌ Upload error test failed: {str(e)}")

def test_get_video_endpoint(video_id):
    """Test GET /api/videos/[id] endpoint"""
    print(f"\n=== Testing GET /api/videos/{video_id} ===")
    
    try:
        response = requests.get(f"{API_BASE}/videos/{video_id}")
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            result = response.json()
            if result.get('id') == video_id and 'filename' in result and 'duration' in result:
                print("✅ Get video endpoint working correctly")
                return True
            else:
                print("❌ Get video response missing required fields")
                return False
        else:
            print(f"❌ Get video failed with status {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Get video test failed with error: {str(e)}")
        return False

def test_get_video_not_found():
    """Test GET /api/videos/[id] with invalid ID"""
    print("\n=== Testing GET /api/videos/invalid-id ===")
    
    try:
        response = requests.get(f"{API_BASE}/videos/invalid-id-12345")
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 404:
            print("✅ Correctly returns 404 for invalid video ID")
            return True
        else:
            print(f"❌ Should return 404 for invalid ID, got {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Get video not found test failed: {str(e)}")
        return False

def test_analytics_post_endpoint(video_id):
    """Test POST /api/analytics endpoint"""
    print(f"\n=== Testing POST /api/analytics ===")
    
    try:
        # Test view tracking
        view_data = {
            'videoId': video_id,
            'action': 'view'
        }
        
        response = requests.post(f"{API_BASE}/analytics", 
                               json=view_data,
                               headers={'Content-Type': 'application/json'})
        print(f"View tracking - Status: {response.status_code}, Response: {response.text}")
        
        if response.status_code == 200 and response.json().get('success'):
            print("✅ View tracking working correctly")
        else:
            print("❌ View tracking failed")
            
        # Test completion tracking
        completion_data = {
            'videoId': video_id,
            'action': 'completion',
            'percentage': 85.5
        }
        
        response = requests.post(f"{API_BASE}/analytics", 
                               json=completion_data,
                               headers={'Content-Type': 'application/json'})
        print(f"Completion tracking - Status: {response.status_code}, Response: {response.text}")
        
        if response.status_code == 200 and response.json().get('success'):
            print("✅ Completion tracking working correctly")
            return True
        else:
            print("❌ Completion tracking failed")
            return False
            
    except Exception as e:
        print(f"❌ Analytics POST test failed with error: {str(e)}")
        return False

def test_analytics_get_endpoint(video_id):
    """Test GET /api/analytics?videoId=[id] endpoint"""
    print(f"\n=== Testing GET /api/analytics?videoId={video_id} ===")
    
    try:
        response = requests.get(f"{API_BASE}/analytics?videoId={video_id}")
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            result = response.json()
            if 'videoId' in result and 'views' in result and 'maxCompletionPercentage' in result:
                print("✅ Get analytics endpoint working correctly")
                print(f"Analytics data: Views={result['views']}, Max Completion={result['maxCompletionPercentage']}%")
                return True
            else:
                print("❌ Get analytics response missing required fields")
                return False
        else:
            print(f"❌ Get analytics failed with status {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Get analytics test failed with error: {str(e)}")
        return False

def test_analytics_error_cases():
    """Test analytics endpoint error cases"""
    print("\n=== Testing Analytics Error Cases ===")
    
    try:
        # Test POST without videoId
        response = requests.post(f"{API_BASE}/analytics", 
                               json={'action': 'view'},
                               headers={'Content-Type': 'application/json'})
        print(f"POST without videoId - Status: {response.status_code}")
        
        if response.status_code == 400:
            print("✅ Correctly handles missing videoId in POST")
        else:
            print("❌ Should return 400 for missing videoId in POST")
            
        # Test GET without videoId
        response = requests.get(f"{API_BASE}/analytics")
        print(f"GET without videoId - Status: {response.status_code}")
        
        if response.status_code == 400:
            print("✅ Correctly handles missing videoId in GET")
        else:
            print("❌ Should return 400 for missing videoId in GET")
            
    except Exception as e:
        print(f"❌ Analytics error test failed: {str(e)}")

def verify_file_persistence():
    """Verify that data is persisted in JSON files"""
    print("\n=== Verifying File Persistence ===")
    
    try:
        # Check videos.json
        videos_file = "/app/data/videos.json"
        if os.path.exists(videos_file):
            with open(videos_file, 'r') as f:
                videos_data = json.load(f)
            print(f"✅ Videos file exists with {len(videos_data)} entries")
        else:
            print("❌ Videos file not found")
            
        # Check analytics.json
        analytics_file = "/app/data/analytics.json"
        if os.path.exists(analytics_file):
            with open(analytics_file, 'r') as f:
                analytics_data = json.load(f)
            print(f"✅ Analytics file exists with {len(analytics_data)} entries")
        else:
            print("❌ Analytics file not found")
            
        # Check uploads directory
        uploads_dir = "/app/public/uploads"
        if os.path.exists(uploads_dir):
            upload_files = list(Path(uploads_dir).glob("*.webm"))
            print(f"✅ Uploads directory exists with {len(upload_files)} video files")
        else:
            print("❌ Uploads directory not found")
            
    except Exception as e:
        print(f"❌ File persistence check failed: {str(e)}")

def main():
    """Run all backend tests"""
    print("🚀 Starting Backend API Tests for Screen Recording MVP")
    print(f"Testing against: {API_BASE}")
    
    # Test upload endpoint
    video_id = test_upload_endpoint()
    test_upload_error_cases()
    
    if video_id:
        # Test video retrieval
        test_get_video_endpoint(video_id)
        test_get_video_not_found()
        
        # Test analytics
        test_analytics_post_endpoint(video_id)
        test_analytics_get_endpoint(video_id)
        test_analytics_error_cases()
        
        # Verify file persistence
        verify_file_persistence()
    else:
        print("❌ Skipping dependent tests due to upload failure")
    
    print("\n🏁 Backend API Testing Complete")

if __name__ == "__main__":
    main()