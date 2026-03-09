import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, AlertCircle, Send } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function Complaints({ user, onLogout }) {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    description: '',
    reaction_type: 'side_effect',
    severity: 'mild'
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    try {
      const response = await axios.get(`${API}/complaints/user/${user.id}`);
      setComplaints(response.data);
    } catch (error) {
      toast.error('Failed to load complaints');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await axios.post(`${API}/complaints`, {
        user_id: user.id,
        ...formData
      });

      toast.success('Complaint submitted successfully');
      setShowForm(false);
      setFormData({ description: '', reaction_type: 'side_effect', severity: 'mild' });
      fetchComplaints();
    } catch (error) {
      toast.error('Failed to submit complaint');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'mild': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'moderate': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'severe': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-white">
      {/* Navigation */}
      <nav className="sticky top-0 backdrop-blur-md bg-white/80 border-b border-slate-200 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-teal-700" style={{ fontFamily: 'Manrope, sans-serif' }}>PrescriptionAI</h1>
          <button
            data-testid="back-to-dashboard-complaints"
            onClick={() => navigate('/dashboard')}
            className="btn-secondary"
          >
            <ArrowLeft size={18} className="inline mr-2" />
            Back to Dashboard
          </button>
        </div>
      </nav>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-6 py-8" data-testid="complaints-page">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Complaints & Reactions
              </h2>
              <p className="text-slate-600">Report any side effects or reactions from medications</p>
            </div>
            <button
              data-testid="new-complaint-button"
              onClick={() => setShowForm(true)}
              className="btn-primary"
            >
              <Send size={18} className="inline mr-2" />
              New Complaint
            </button>
          </div>
        </motion.div>

        {/* New Complaint Form */}
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="card mb-8 bg-orange-50 border-orange-200"
          >
            <h3 className="text-xl font-bold text-slate-900 mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>Submit New Complaint</h3>
            <form onSubmit={handleSubmit} className="space-y-4" data-testid="complaint-form">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reaction Type</label>
                <select
                  data-testid="reaction-type-select"
                  value={formData.reaction_type}
                  onChange={(e) => setFormData({ ...formData, reaction_type: e.target.value })}
                  className="input-field"
                >
                  <option value="side_effect">Side Effect</option>
                  <option value="allergic_reaction">Allergic Reaction</option>
                  <option value="adverse_effect">Adverse Effect</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Severity</label>
                <select
                  data-testid="severity-select"
                  value={formData.severity}
                  onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                  className="input-field"
                >
                  <option value="mild">Mild</option>
                  <option value="moderate">Moderate</option>
                  <option value="severe">Severe</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  data-testid="description-textarea"
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-field min-h-32"
                  placeholder="Describe the reaction or side effect you're experiencing..."
                />
              </div>

              <div className="flex gap-3">
                <button
                  data-testid="submit-complaint-button"
                  type="submit"
                  disabled={submitting}
                  className="btn-primary"
                >
                  {submitting ? 'Submitting...' : 'Submit Complaint'}
                </button>
                <button
                  data-testid="cancel-complaint-button"
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* Complaints List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          {loading ? (
            <div className="card text-center py-12">
              <p className="text-slate-600">Loading complaints...</p>
            </div>
          ) : complaints.length === 0 ? (
            <div className="card text-center py-12" data-testid="no-complaints">
              <AlertCircle size={48} className="mx-auto text-slate-300 mb-4" />
              <p className="text-slate-600 mb-4">No complaints filed yet</p>
              <p className="text-sm text-slate-500">If you experience any reactions, report them here</p>
            </div>
          ) : (
            <div className="space-y-4" data-testid="complaints-list">
              {complaints.map((complaint) => (
                <motion.div
                  key={complaint.id}
                  whileHover={{ scale: 1.01 }}
                  className="card"
                  data-testid={`complaint-${complaint.id}`}
                >
                  <div className="flex flex-col md:flex-row md:items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-xs font-medium text-slate-500 uppercase">{complaint.reaction_type.replace('_', ' ')}</span>
                        <span className={`text-xs font-medium px-3 py-1 rounded-full border ${getSeverityColor(complaint.severity)}`}>
                          {complaint.severity}
                        </span>
                        <span className={`text-xs px-3 py-1 rounded-full ${
                          complaint.status === 'pending' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {complaint.status}
                        </span>
                      </div>
                      <p className="text-slate-700 mb-2">{complaint.description}</p>
                      <p className="text-xs text-slate-500">Filed on {formatDate(complaint.date)}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Important Note */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card mt-8 bg-red-50 border-red-200"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="text-red-600 flex-shrink-0 mt-1" size={20} />
            <div>
              <h4 className="font-semibold text-red-900 mb-1">Important Notice</h4>
              <p className="text-sm text-red-800">
                If you're experiencing severe reactions or medical emergencies, please seek immediate medical attention or call emergency services. This complaint system is not a substitute for urgent medical care.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default Complaints;
