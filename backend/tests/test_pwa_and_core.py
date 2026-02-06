"""
PWA Configuration and Core Functionality Tests
Tests PWA files accessibility and core app API endpoints
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestPWAConfiguration:
    """Test PWA manifest, service worker, and icons are accessible"""
    
    def test_manifest_accessible(self):
        """Test /manifest.json is accessible"""
        response = requests.get(f"{BASE_URL}/manifest.json")
        assert response.status_code == 200
        data = response.json()
        assert data.get("name") == "FamilyLink"
        assert data.get("short_name") == "FamilyLink"
        assert data.get("display") == "standalone"
        assert "icons" in data
        print("✓ Manifest.json accessible and valid")
    
    def test_manifest_has_required_fields(self):
        """Test manifest has all required PWA fields"""
        response = requests.get(f"{BASE_URL}/manifest.json")
        data = response.json()
        required_fields = ["name", "short_name", "start_url", "display", "icons", "background_color", "theme_color"]
        for field in required_fields:
            assert field in data, f"Missing required field: {field}"
        print("✓ Manifest has all required PWA fields")
    
    def test_service_worker_accessible(self):
        """Test /service-worker.js is accessible"""
        response = requests.get(f"{BASE_URL}/service-worker.js")
        assert response.status_code == 200
        content = response.text
        assert "addEventListener" in content
        assert "fetch" in content
        print("✓ Service worker accessible and contains event listeners")
    
    def test_pwa_icon_72x72(self):
        """Test icon-72x72.png is accessible"""
        response = requests.get(f"{BASE_URL}/icons/icon-72x72.png")
        assert response.status_code == 200
        assert "image/png" in response.headers.get("content-type", "")
        print("✓ Icon 72x72 accessible")
    
    def test_pwa_icon_96x96(self):
        """Test icon-96x96.png is accessible"""
        response = requests.get(f"{BASE_URL}/icons/icon-96x96.png")
        assert response.status_code == 200
        print("✓ Icon 96x96 accessible")
    
    def test_pwa_icon_128x128(self):
        """Test icon-128x128.png is accessible"""
        response = requests.get(f"{BASE_URL}/icons/icon-128x128.png")
        assert response.status_code == 200
        print("✓ Icon 128x128 accessible")
    
    def test_pwa_icon_144x144(self):
        """Test icon-144x144.png is accessible"""
        response = requests.get(f"{BASE_URL}/icons/icon-144x144.png")
        assert response.status_code == 200
        print("✓ Icon 144x144 accessible")
    
    def test_pwa_icon_152x152(self):
        """Test icon-152x152.png is accessible"""
        response = requests.get(f"{BASE_URL}/icons/icon-152x152.png")
        assert response.status_code == 200
        print("✓ Icon 152x152 accessible")
    
    def test_pwa_icon_192x192(self):
        """Test icon-192x192.png is accessible"""
        response = requests.get(f"{BASE_URL}/icons/icon-192x192.png")
        assert response.status_code == 200
        print("✓ Icon 192x192 accessible")
    
    def test_pwa_icon_384x384(self):
        """Test icon-384x384.png is accessible"""
        response = requests.get(f"{BASE_URL}/icons/icon-384x384.png")
        assert response.status_code == 200
        print("✓ Icon 384x384 accessible")
    
    def test_pwa_icon_512x512(self):
        """Test icon-512x512.png is accessible"""
        response = requests.get(f"{BASE_URL}/icons/icon-512x512.png")
        assert response.status_code == 200
        print("✓ Icon 512x512 accessible")


class TestCoreAPIEndpoints:
    """Test core authentication and basic API endpoints"""
    
    def test_api_root(self):
        """Test API root endpoint"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print("✓ API root accessible")
    
    def test_login_success(self):
        """Test login with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "emma@family.com",
            "password": "password123"
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == "emma@family.com"
        print("✓ Login successful")
    
    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "nonexistent@family.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        print("✓ Invalid credentials rejected")
    
    def test_auth_me_requires_token(self):
        """Test /auth/me requires authentication"""
        response = requests.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code in [401, 403]
        print("✓ /auth/me requires authentication")
    
    def test_auth_me_with_token(self):
        """Test /auth/me with valid token"""
        # First login
        login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "emma@family.com",
            "password": "password123"
        })
        token = login_response.json()["token"]
        
        # Get user profile
        response = requests.get(f"{BASE_URL}/api/auth/me", headers={
            "Authorization": f"Bearer {token}"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "emma@family.com"
        print("✓ /auth/me returns user data with valid token")


class TestFeedAndPosts:
    """Test feed and posts API endpoints"""
    
    @pytest.fixture
    def auth_token(self):
        """Get authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "emma@family.com",
            "password": "password123"
        })
        return response.json()["token"]
    
    def test_get_posts(self, auth_token):
        """Test get posts endpoint"""
        response = requests.get(f"{BASE_URL}/api/posts", headers={
            "Authorization": f"Bearer {auth_token}"
        })
        assert response.status_code == 200
        assert isinstance(response.json(), list)
        print("✓ Get posts endpoint works")
    
    def test_posts_requires_auth(self):
        """Test posts endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/posts")
        assert response.status_code in [401, 403]
        print("✓ Posts endpoint requires authentication")


class TestCalendarAndEvents:
    """Test calendar and events API endpoints"""
    
    @pytest.fixture
    def auth_token(self):
        """Get authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "emma@family.com",
            "password": "password123"
        })
        return response.json()["token"]
    
    def test_get_events(self, auth_token):
        """Test get events endpoint"""
        response = requests.get(f"{BASE_URL}/api/events", headers={
            "Authorization": f"Bearer {auth_token}"
        })
        assert response.status_code == 200
        assert isinstance(response.json(), list)
        print("✓ Get events endpoint works")
    
    def test_events_requires_auth(self):
        """Test events endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/events")
        assert response.status_code in [401, 403]
        print("✓ Events endpoint requires authentication")


class TestUserEndpoints:
    """Test user-related API endpoints"""
    
    @pytest.fixture
    def auth_token(self):
        """Get authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "emma@family.com",
            "password": "password123"
        })
        return response.json()["token"]
    
    def test_get_all_users(self, auth_token):
        """Test get all users endpoint"""
        response = requests.get(f"{BASE_URL}/api/users", headers={
            "Authorization": f"Bearer {auth_token}"
        })
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        print(f"✓ Get all users returned {len(data)} users")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
