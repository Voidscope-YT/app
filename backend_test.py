#!/usr/bin/env python3

import requests
import json
import base64
import sys
from datetime import datetime
from typing import Optional, Dict, Any

class PrescriptionAITester:
    def __init__(self):
        self.base_url = "https://rx-guide.preview.emergentagent.com/api"
        self.token = None
        self.user_data = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name: str, success: bool, details: str = ""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}: PASSED {details}")
        else:
            print(f"❌ {name}: FAILED {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def make_request(self, method: str, endpoint: str, data: Optional[Dict] = None, 
                    files: Optional[Dict] = None, headers: Optional[Dict] = None) -> tuple:
        """Make HTTP request and return (success, response_data, status_code)"""
        url = f"{self.base_url}{endpoint}"
        
        request_headers = {'Content-Type': 'application/json'}
        if headers:
            request_headers.update(headers)
        
        if self.token and 'Authorization' not in request_headers:
            request_headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=request_headers, timeout=30)
            elif method == 'POST':
                if files:
                    # For multipart/form-data, don't set Content-Type header manually
                    del request_headers['Content-Type']
                    response = requests.post(url, data=data, files=files, headers=request_headers, timeout=60)
                else:
                    response = requests.post(url, json=data, headers=request_headers, timeout=60)
            else:
                return False, {}, 0

            try:
                response_data = response.json()
            except:
                response_data = {"response_text": response.text[:500]}

            return response.status_code in [200, 201], response_data, response.status_code

        except Exception as e:
            return False, {"error": str(e)}, 0

    def test_auth_register(self):
        """Test user registration"""
        test_email = f"test_{datetime.now().strftime('%Y%m%d_%H%M%S')}@example.com"
        test_data = {
            "email": test_email,
            "password": "TestPass123!",
            "name": "Test User"
        }
        
        success, response, status_code = self.make_request('POST', '/auth/register', test_data)
        
        if success and 'user' in response and 'token' in response:
            self.user_data = response['user']
            self.token = response['token']
            self.log_test("User Registration", True, f"Status: {status_code}, User ID: {self.user_data.get('id')}")
            return True
        else:
            self.log_test("User Registration", False, f"Status: {status_code}, Response: {response}")
            return False

    def test_auth_login(self):
        """Test user login"""
        if not self.user_data:
            self.log_test("User Login", False, "No user data available for login test")
            return False
            
        login_data = {
            "email": self.user_data['email'],
            "password": "TestPass123!"
        }
        
        success, response, status_code = self.make_request('POST', '/auth/login', login_data)
        
        if success and 'user' in response and 'token' in response:
            self.log_test("User Login", True, f"Status: {status_code}")
            return True
        else:
            self.log_test("User Login", False, f"Status: {status_code}, Response: {response}")
            return False

    def test_api_root(self):
        """Test API root endpoint"""
        success, response, status_code = self.make_request('GET', '/')
        
        if success and response.get('message') == 'PrescriptionAI API':
            self.log_test("API Root", True, f"Status: {status_code}")
            return True
        else:
            self.log_test("API Root", False, f"Status: {status_code}, Response: {response}")
            return False

    def create_sample_image_base64(self) -> str:
        """Create a simple base64 encoded image for testing"""
        # Create a simple 100x100 JPEG image with some visual content
        import io
        try:
            from PIL import Image, ImageDraw
            
            # Create a simple prescription-like image
            img = Image.new('RGB', (200, 300), color='white')
            draw = ImageDraw.Draw(img)
            
            # Add some text-like rectangles to simulate a prescription
            draw.rectangle([20, 50, 180, 70], fill='black')
            draw.rectangle([20, 80, 120, 90], fill='gray')
            draw.rectangle([20, 100, 160, 110], fill='gray')
            draw.rectangle([20, 120, 100, 130], fill='black')
            
            # Add some medicine-like rectangles
            draw.rectangle([20, 150, 180, 160], fill='blue')
            draw.rectangle([20, 170, 140, 180], fill='blue')
            
            # Save to bytes
            buffer = io.BytesIO()
            img.save(buffer, format='JPEG')
            image_bytes = buffer.getvalue()
            
            return base64.b64encode(image_bytes).decode('utf-8')
            
        except ImportError:
            # Fallback: create a minimal valid JPEG base64
            # This is a minimal 1x1 JPEG in base64
            return "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/wA=="

    def test_prescription_upload(self):
        """Test prescription upload"""
        if not self.user_data:
            self.log_test("Prescription Upload", False, "No authenticated user available")
            return False

        # Create sample image
        image_base64 = self.create_sample_image_base64()
        
        # Use multipart/form-data
        form_data = {
            'user_id': self.user_data['id'],
            'image_base64': image_base64
        }
        
        # Make direct request with proper multipart form data
        url = f"{self.base_url}/prescriptions/upload"
        headers = {}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        
        try:
            response = requests.post(url, data=form_data, headers=headers, timeout=60)
            
            try:
                response_data = response.json()
            except:
                response_data = {"response_text": response.text[:500]}
            
            if response.status_code in [200, 201] and 'id' in response_data and 'analysis' in response_data:
                self.prescription_id = response_data['id']
                self.log_test("Prescription Upload", True, f"Status: {response.status_code}, ID: {response_data['id']}")
                return True
            else:
                self.log_test("Prescription Upload", False, f"Status: {response.status_code}, Response: {response_data}")
                return False
                
        except Exception as e:
            self.log_test("Prescription Upload", False, f"Error: {str(e)}")
            return False

    def test_get_user_prescriptions(self):
        """Test get user prescriptions"""
        if not self.user_data:
            self.log_test("Get User Prescriptions", False, "No authenticated user available")
            return False

        success, response, status_code = self.make_request('GET', f'/prescriptions/user/{self.user_data["id"]}')
        
        if success and isinstance(response, list):
            self.log_test("Get User Prescriptions", True, f"Status: {status_code}, Count: {len(response)}")
            return True
        else:
            self.log_test("Get User Prescriptions", False, f"Status: {status_code}, Response: {response}")
            return False

    def test_get_prescription_detail(self):
        """Test get prescription detail"""
        if not hasattr(self, 'prescription_id'):
            self.log_test("Get Prescription Detail", False, "No prescription ID available")
            return False

        success, response, status_code = self.make_request('GET', f'/prescriptions/{self.prescription_id}')
        
        if success and 'id' in response and 'analysis' in response:
            self.log_test("Get Prescription Detail", True, f"Status: {status_code}")
            return True
        else:
            self.log_test("Get Prescription Detail", False, f"Status: {status_code}, Response: {response}")
            return False

    def test_create_complaint(self):
        """Test create complaint"""
        if not self.user_data:
            self.log_test("Create Complaint", False, "No authenticated user available")
            return False

        complaint_data = {
            "user_id": self.user_data['id'],
            "description": "Test complaint - mild headache after medication",
            "reaction_type": "side_effect",
            "severity": "mild"
        }
        
        success, response, status_code = self.make_request('POST', '/complaints', complaint_data)
        
        if success and 'id' in response:
            self.complaint_id = response['id']
            self.log_test("Create Complaint", True, f"Status: {status_code}, ID: {response['id']}")
            return True
        else:
            self.log_test("Create Complaint", False, f"Status: {status_code}, Response: {response}")
            return False

    def test_get_user_complaints(self):
        """Test get user complaints"""
        if not self.user_data:
            self.log_test("Get User Complaints", False, "No authenticated user available")
            return False

        success, response, status_code = self.make_request('GET', f'/complaints/user/{self.user_data["id"]}')
        
        if success and isinstance(response, list):
            self.log_test("Get User Complaints", True, f"Status: {status_code}, Count: {len(response)}")
            return True
        else:
            self.log_test("Get User Complaints", False, f"Status: {status_code}, Response: {response}")
            return False

    def test_get_complaint_detail(self):
        """Test get complaint detail"""
        if not hasattr(self, 'complaint_id'):
            self.log_test("Get Complaint Detail", False, "No complaint ID available")
            return False

        success, response, status_code = self.make_request('GET', f'/complaints/{self.complaint_id}')
        
        if success and 'id' in response:
            self.log_test("Get Complaint Detail", True, f"Status: {status_code}")
            return True
        else:
            self.log_test("Get Complaint Detail", False, f"Status: {status_code}, Response: {response}")
            return False

    def run_all_tests(self):
        """Run all API tests"""
        print(f"\n🔍 Starting PrescriptionAI API Testing...")
        print(f"🔗 Base URL: {self.base_url}")
        print("=" * 60)
        
        # Test API root
        self.test_api_root()
        
        # Test authentication flow
        if self.test_auth_register():
            self.test_auth_login()
            
            # Test prescription flow
            if self.test_prescription_upload():
                self.test_get_user_prescriptions()
                self.test_get_prescription_detail()
            
            # Test complaint flow
            if self.test_create_complaint():
                self.test_get_user_complaints()
                self.test_get_complaint_detail()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        print(f"✅ Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        # Print failed tests
        failed_tests = [r for r in self.test_results if not r['success']]
        if failed_tests:
            print("\n❌ Failed Tests:")
            for test in failed_tests:
                print(f"  • {test['test']}: {test['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    """Main test function"""
    tester = PrescriptionAITester()
    
    try:
        success = tester.run_all_tests()
        return 0 if success else 1
    except Exception as e:
        print(f"\n💥 Test execution failed: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())