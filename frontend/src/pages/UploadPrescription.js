import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Upload, ArrowLeft, ImagePlus } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function UploadPrescription({ user, onLogout }) {
  const navigate = useNavigate();
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!imageFile) {
      toast.error('Please select an image first');
      return;
    }

    setUploading(true);

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result.split(',')[1];

        const formData = new FormData();
        formData.append('user_id', user.id);
        formData.append('image_base64', base64String);

        const response = await axios.post(`${API}/prescriptions/upload`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        toast.success('Prescription analyzed successfully!');
        navigate(`/prescription/${response.data.id}`);
      };
      reader.readAsDataURL(imageFile);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to upload prescription');
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-white">
      {/* Navigation */}
      <nav className="sticky top-0 backdrop-blur-md bg-white/80 border-b border-slate-200 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-teal-700" style={{ fontFamily: 'Manrope, sans-serif' }}>PrescriptionAI</h1>
          <button
            data-testid="back-to-dashboard"
            onClick={() => navigate('/dashboard')}
            className="btn-secondary"
          >
            <ArrowLeft size={18} className="inline mr-2" />
            Back to Dashboard
          </button>
        </div>
      </nav>

      {/* Upload Content */}
      <div className="max-w-4xl mx-auto px-6 py-12" data-testid="upload-prescription-page">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Upload Prescription
          </h2>
          <p className="text-slate-600">Take a clear photo of your prescription for AI analysis</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card"
        >
          {/* Upload Area */}
          <div
            data-testid="upload-dropzone"
            className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors ${
              dragActive ? 'border-teal-500 bg-teal-50' : 'border-slate-300 bg-slate-50'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            {imagePreview ? (
              <div className="space-y-4">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="max-h-96 mx-auto rounded-lg shadow-md"
                  data-testid="image-preview"
                />
                <div className="flex gap-4 justify-center">
                  <button
                    data-testid="change-image-button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview(null);
                    }}
                    className="btn-secondary"
                  >
                    Change Image
                  </button>
                  <button
                    data-testid="analyze-button"
                    onClick={handleUpload}
                    disabled={uploading}
                    className="btn-primary"
                  >
                    {uploading ? 'Analyzing...' : 'Analyze Prescription'}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <ImagePlus size={64} className="mx-auto text-slate-400 mb-4" strokeWidth={1.5} />
                <h3 className="text-xl font-semibold text-slate-900 mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  Drag & Drop your prescription here
                </h3>
                <p className="text-slate-600 mb-4">or</p>
                <label className="btn-primary inline-block cursor-pointer" data-testid="file-upload-label">
                  <input
                    data-testid="file-input"
                    type="file"
                    accept="image/*"
                    onChange={handleFileInput}
                    className="hidden"
                  />
                  Browse Files
                </label>
                <p className="text-sm text-slate-500 mt-4">Supports: JPG, PNG, WEBP</p>
              </div>
            )}
          </div>

          {/* Tips */}
          <div className="mt-8 bg-teal-50 border border-teal-200 rounded-lg p-6">
            <h4 className="font-semibold text-teal-900 mb-3" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Tips for best results:
            </h4>
            <ul className="space-y-2 text-sm text-slate-700">
              <li>• Ensure good lighting and clear image quality</li>
              <li>• Capture the entire prescription in frame</li>
              <li>• Avoid shadows or glare on the document</li>
              <li>• Make sure text is readable and not blurry</li>
            </ul>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default UploadPrescription;
