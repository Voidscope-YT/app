import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Pill, CheckCircle, XCircle, Utensils, AlertTriangle, Lightbulb } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function PrescriptionDetail({ user, onLogout }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [prescription, setPrescription] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPrescription();
  }, [id]);

  const fetchPrescription = async () => {
    try {
      const response = await axios.get(`${API}/prescriptions/${id}`);
      setPrescription(response.data);
    } catch (error) {
      toast.error('Failed to load prescription');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-teal-700 border-t-transparent mx-auto mb-4"></div>
          <p className="text-slate-600">Loading prescription...</p>
        </div>
      </div>
    );
  }

  if (!prescription) return null;

  const { analysis } = prescription;

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-white">
      {/* Navigation */}
      <nav className="sticky top-0 backdrop-blur-md bg-white/80 border-b border-slate-200 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-teal-700" style={{ fontFamily: 'Manrope, sans-serif' }}>PrescriptionAI</h1>
          <button
            data-testid="back-to-dashboard-detail"
            onClick={() => navigate('/dashboard')}
            className="btn-secondary"
          >
            <ArrowLeft size={18} className="inline mr-2" />
            Back to Dashboard
          </button>
        </div>
      </nav>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-8" data-testid="prescription-detail-page">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Prescription Analysis
          </h2>
          <p className="text-slate-600">Uploaded on {formatDate(prescription.upload_date)}</p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Prescription Image */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-1"
          >
            <div className="card sticky top-24">
              <h3 className="font-semibold text-slate-900 mb-3" style={{ fontFamily: 'Manrope, sans-serif' }}>Original Prescription</h3>
              <img
                src={`data:image/jpeg;base64,${prescription.image_base64}`}
                alt="Prescription"
                className="w-full rounded-lg"
                data-testid="prescription-image"
              />
            </div>
          </motion.div>

          {/* Analysis Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Disease Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card bg-teal-50 border-teal-200"
            >
              <h3 className="text-xl font-bold text-teal-900 mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Diagnosed Condition
              </h3>
              <p className="text-2xl font-semibold text-teal-700 mb-3" data-testid="disease-name">{analysis.disease}</p>
              {analysis.symptoms.length > 0 && (
                <div>
                  <p className="font-medium text-slate-700 mb-2">Symptoms:</p>
                  <ul className="list-disc list-inside text-slate-600 space-y-1">
                    {analysis.symptoms.map((symptom, idx) => (
                      <li key={idx}>{symptom}</li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>

            {/* Medicines */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="card"
            >
              <div className="flex items-center gap-2 mb-4">
                <Pill className="text-teal-700" size={24} strokeWidth={1.5} />
                <h3 className="text-xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>Prescribed Medicines</h3>
              </div>
              <div className="space-y-3" data-testid="medicines-list">
                {analysis.medicines.map((medicine, idx) => (
                  <div key={idx} className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                    <h4 className="font-semibold text-slate-900 mb-1">{medicine.name}</h4>
                    <p className="text-sm text-slate-600">Dosage: {medicine.dosage}</p>
                    <p className="text-sm text-slate-600">Frequency: {medicine.frequency}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Do's and Don'ts */}
            <div className="grid md:grid-cols-2 gap-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="card bg-green-50 border-green-200"
              >
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle className="text-green-600" size={24} strokeWidth={1.5} />
                  <h3 className="text-lg font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>What to Do</h3>
                </div>
                <ul className="space-y-2 text-slate-700" data-testid="dos-list">
                  {analysis.dos.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-green-600 font-bold">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="card bg-red-50 border-red-200"
              >
                <div className="flex items-center gap-2 mb-4">
                  <XCircle className="text-red-600" size={24} strokeWidth={1.5} />
                  <h3 className="text-lg font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>What to Avoid</h3>
                </div>
                <ul className="space-y-2 text-slate-700" data-testid="donts-list">
                  {analysis.donts.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-red-600 font-bold">✗</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>

            {/* Diet Recommendations */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="card bg-orange-50 border-orange-200"
            >
              <div className="flex items-center gap-2 mb-4">
                <Utensils className="text-orange-600" size={24} strokeWidth={1.5} />
                <h3 className="text-xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>Diet Recommendations</h3>
              </div>
              <ul className="space-y-2 text-slate-700" data-testid="diet-list">
                {analysis.diet_recommendations.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-orange-600">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Causes */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="card"
            >
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="text-slate-700" size={24} strokeWidth={1.5} />
                <h3 className="text-xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>Why This Happens</h3>
              </div>
              <p className="text-slate-700" data-testid="causes-text">{analysis.causes}</p>
            </motion.div>

            {/* Precautions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="card bg-blue-50 border-blue-200"
            >
              <div className="flex items-center gap-2 mb-4">
                <Shield className="text-blue-600" size={24} strokeWidth={1.5} />
                <h3 className="text-xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>Precautions</h3>
              </div>
              <ul className="space-y-2 text-slate-700" data-testid="precautions-list">
                {analysis.precautions.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-blue-600">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Additional Suggestions */}
            {analysis.additional_suggestions && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 }}
                className="card bg-purple-50 border-purple-200"
              >
                <div className="flex items-center gap-2 mb-4">
                  <Lightbulb className="text-purple-600" size={24} strokeWidth={1.5} />
                  <h3 className="text-xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>Additional Suggestions</h3>
                </div>
                <p className="text-slate-700" data-testid="suggestions-text">{analysis.additional_suggestions}</p>
              </motion.div>
            )}

            {/* Report Reaction Button */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1 }}
              className="card bg-white border-2 border-orange-200"
            >
              <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                  <h3 className="font-semibold text-slate-900 mb-1" style={{ fontFamily: 'Manrope, sans-serif' }}>Experiencing any side effects?</h3>
                  <p className="text-sm text-slate-600">Report any reactions or complications</p>
                </div>
                <button
                  data-testid="report-reaction-button"
                  onClick={() => navigate('/complaints')}
                  className="btn-primary bg-orange-600 hover:bg-orange-700 whitespace-nowrap"
                >
                  Report Reaction
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { Shield } from 'lucide-react';

export default PrescriptionDetail;
