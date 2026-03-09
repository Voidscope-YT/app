import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Upload, FileText, AlertCircle, LogOut, Menu, X } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function Dashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const [prescriptions, setPrescriptions] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [presResponse, compResponse] = await Promise.all([
        axios.get(`${API}/prescriptions/user/${user.id}`),
        axios.get(`${API}/complaints/user/${user.id}`)
      ]);
      setPrescriptions(presResponse.data);
      setComplaints(compResponse.data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-white">
      {/* Navigation */}
      <nav className="sticky top-0 backdrop-blur-md bg-white/80 border-b border-slate-200 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-teal-700" style={{ fontFamily: 'Manrope, sans-serif' }}>PrescriptionAI</h1>
          
          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-4">
            <button
              data-testid="upload-nav-button"
              onClick={() => navigate('/upload')}
              className="btn-secondary"
            >
              <Upload size={18} className="inline mr-2" />
              Upload
            </button>
            <button
              data-testid="complaints-nav-button"
              onClick={() => navigate('/complaints')}
              className="btn-secondary"
            >
              <AlertCircle size={18} className="inline mr-2" />
              Complaints
            </button>
            <span className="text-slate-600 text-sm">{user.name}</span>
            <button
              data-testid="logout-button"
              onClick={onLogout}
              className="text-slate-600 hover:text-slate-900"
            >
              <LogOut size={20} />
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            data-testid="mobile-menu-toggle"
            className="md:hidden text-slate-600"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-slate-200 py-4 px-6 space-y-2">
            <button
              onClick={() => { navigate('/upload'); setMobileMenuOpen(false); }}
              className="w-full text-left px-4 py-2 text-slate-700 hover:bg-teal-50 rounded-lg"
            >
              Upload Prescription
            </button>
            <button
              onClick={() => { navigate('/complaints'); setMobileMenuOpen(false); }}
              className="w-full text-left px-4 py-2 text-slate-700 hover:bg-teal-50 rounded-lg"
            >
              View Complaints
            </button>
            <button
              onClick={onLogout}
              className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg"
            >
              Logout
            </button>
          </div>
        )}
      </nav>

      {/* Dashboard Content */}
      <div className="max-w-7xl mx-auto px-6 py-8" data-testid="patient-dashboard">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Welcome back, {user.name}!
          </h2>
          <p className="text-slate-600">Manage your prescriptions and health records</p>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card bg-teal-50 border-teal-200"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">Total Prescriptions</p>
                <p className="text-3xl font-bold text-teal-700 mt-1">{prescriptions.length}</p>
              </div>
              <FileText size={40} className="text-teal-700" strokeWidth={1.5} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card bg-orange-50 border-orange-200"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">Complaints Filed</p>
                <p className="text-3xl font-bold text-orange-600 mt-1">{complaints.length}</p>
              </div>
              <AlertCircle size={40} className="text-orange-600" strokeWidth={1.5} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card bg-white"
          >
            <button
              data-testid="quick-upload-button"
              onClick={() => navigate('/upload')}
              className="w-full h-full btn-primary py-6 text-lg"
            >
              <Upload size={24} className="inline mr-2" />
              Upload New Prescription
            </button>
          </motion.div>
        </div>

        {/* Recent Prescriptions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-8"
        >
          <h3 className="text-2xl font-bold text-slate-900 mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Recent Prescriptions
          </h3>

          {loading ? (
            <div className="card text-center py-12">
              <p className="text-slate-600">Loading...</p>
            </div>
          ) : prescriptions.length === 0 ? (
            <div className="card text-center py-12" data-testid="no-prescriptions">
              <FileText size={48} className="mx-auto text-slate-300 mb-4" />
              <p className="text-slate-600 mb-4">No prescriptions yet</p>
              <button
                onClick={() => navigate('/upload')}
                className="btn-primary"
              >
                Upload Your First Prescription
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {prescriptions.slice(0, 6).map((prescription) => (
                <motion.div
                  key={prescription.id}
                  whileHover={{ y: -4 }}
                  className="card cursor-pointer"
                  onClick={() => navigate(`/prescription/${prescription.id}`)}
                  data-testid={`prescription-card-${prescription.id}`}
                >
                  <div className="flex flex-col h-full">
                    <div className="mb-3">
                      <img
                        src={`data:image/jpeg;base64,${prescription.image_base64}`}
                        alt="Prescription"
                        className="w-full h-40 object-cover rounded-lg"
                      />
                    </div>
                    <h4 className="font-semibold text-slate-900 mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                      {prescription.analysis.disease}
                    </h4>
                    <p className="text-sm text-slate-600 mb-3 line-clamp-2">
                      {prescription.analysis.medicines.map(m => m.name).join(', ')}
                    </p>
                    <p className="text-xs text-slate-500 mt-auto">
                      {formatDate(prescription.upload_date)}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

export default Dashboard;
