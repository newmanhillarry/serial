import React, { useState, useEffect } from 'react';
import { FlaskBackendService } from '../services/flaskBackend';
import { StorageService } from '../services/storage';
import { 
  Database, 
  CheckCircle2, 
  RefreshCw, 
  Copy, 
  Check, 
  Server, 
  Terminal, 
  ShieldCheck, 
  AlertTriangle,
  Code2,
  XCircle
} from 'lucide-react';

interface FlaskSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onModeChanged: () => void;
  onShowFlash: (msg: string, type: 'success' | 'danger' | 'warning' | 'info') => void;
}

const FLASK_PYTHON_CODE = `import os
from datetime import datetime, timedelta
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash
from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS

# 1. Initialize Flask App & CORS
app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}}) # Allow React frontend to access API

app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'your_secret_key')
database_url = os.environ.get('DATABASE_URL', 'sqlite:///app.db')
if database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql://", 1)

app.config['SQLALCHEMY_DATABASE_URI'] = database_url
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

UPLOAD_FOLDER = 'static/uploads'
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

db = SQLAlchemy(app)

# --- DATABASE MODELS ---
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)
    role = db.Column(db.String(20), nullable=False)
    last_login = db.Column(db.DateTime, nullable=True)
    failed_attempts = db.Column(db.Integer, default=0, nullable=False)
    locked_until = db.Column(db.DateTime, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "role": self.role,
            "last_login": self.last_login.isoformat() if self.last_login else None,
            "failed_attempts": self.failed_attempts,
            "locked_until": self.locked_until.isoformat() if self.locked_until else None
        }

class MoneyRecord(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    serial_number = db.Column(db.String(100), unique=True, nullable=False)
    amount = db.Column(db.Numeric(10, 2), nullable=False)
    created_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    image_filename = db.Column(db.String(255), nullable=True)

    def to_dict(self):
        creator = User.query.get(self.created_by)
        base_url = request.host_url.rstrip('/') if request else "http://localhost:5000"
        img_url = f"{base_url}/static/uploads/{self.image_filename}" if self.image_filename else None
        return {
            "id": self.id,
            "serial_number": self.serial_number,
            "amount": float(self.amount),
            "created_by": self.created_by,
            "created_by_username": creator.username if creator else "Unknown",
            "created_at": self.created_at.isoformat(),
            "image_url": img_url
        }

class MoneyRecordAudit(db.Model):
    audit_id = db.Column(db.Integer, primary_key=True)
    record_id = db.Column(db.Integer)
    changed_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    action = db.Column(db.String(20))
    old_serial = db.Column(db.String(100))
    new_serial = db.Column(db.String(100), nullable=True)
    old_amount = db.Column(db.Numeric(10, 2))
    new_amount = db.Column(db.Numeric(10, 2), nullable=True)
    changed_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        user = User.query.get(self.changed_by)
        return {
            "audit_id": self.audit_id,
            "record_id": self.record_id,
            "changed_by": self.changed_by,
            "changed_by_username": user.username if user else "System",
            "action": self.action,
            "old_serial": self.old_serial,
            "new_serial": self.new_serial,
            "old_amount": float(self.old_amount) if self.old_amount else None,
            "new_amount": float(self.new_amount) if self.new_amount else None,
            "changed_at": self.changed_at.isoformat()
        }

# =====================================================================
# 🌐 JSON REST API ENDPOINTS FOR REACT FRONTEND
# =====================================================================

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        "status": "online",
        "message": "Connected to Python Flask SQL Backend!",
        "database": str(db.engine.url)
    })

@app.route('/api/login', methods=['POST'])
def api_login():
    data = request.get_json()
    username = data.get('username', '').strip()
    password = data.get('password', '')
    
    user = User.query.filter_by(username=username).first()
    if not user:
        return jsonify({"success": False, "error": "Invalid username or password."}), 401
        
    if user.locked_until and user.locked_until > datetime.utcnow():
        return jsonify({"success": False, "error": "Account temporarily locked for 3 minutes."}), 403

    if check_password_hash(user.password_hash, password):
        user.failed_attempts = 0
        user.locked_until = None
        user.last_login = datetime.utcnow()
        db.session.commit()
        return jsonify({"success": True, "user": user.to_dict()})
    else:
        user.failed_attempts += 1
        if user.failed_attempts >= 3:
            user.locked_until = datetime.utcnow() + timedelta(minutes=3)
        db.session.commit()
        return jsonify({"success": False, "error": f"Invalid credentials. Attempt {user.failed_attempts}/3"}), 401

@app.route('/api/logout', methods=['POST'])
def api_logout():
    return jsonify({"success": True, "message": "Logged out successfully"})

@app.route('/api/records', methods=['GET'])
def get_records():
    records = MoneyRecord.query.order_by(MoneyRecord.created_at.desc()).all()
    return jsonify([r.to_dict() for r in records])

@app.route('/api/records/new', methods=['POST'])
def create_record():
    sn = request.form.get('serial_number', '').strip().upper()
    amount = request.form.get('amount')
    created_by = request.form.get('created_by', 1)
    image = request.files.get('image')

    if MoneyRecord.query.filter_by(serial_number=sn).first():
        return jsonify({"success": False, "error": "Serial number already exists!"}), 400

    filename = None
    if image and image.filename != '':
        filename = secure_filename(image.filename)
        image.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))

    rec = MoneyRecord(
        serial_number=sn,
        amount=amount,
        image_filename=filename,
        created_by=int(created_by)
    )
    db.session.add(rec)
    db.session.commit()

    audit = MoneyRecordAudit(
        record_id=rec.id,
        changed_by=int(created_by),
        action="CREATE",
        old_serial="N/A",
        new_serial=sn,
        old_amount=0,
        new_amount=amount
    )
    db.session.add(audit)
    db.session.commit()
    return jsonify({"success": True, "record": rec.to_dict()})

@app.route('/api/records/<int:id>/edit', methods=['POST'])
def edit_record(id):
    data = request.get_json()
    new_serial = data.get('serial_number', '').strip().upper()
    new_amount = data.get('amount')
    changed_by = data.get('changed_by', 1)
    
    rec = MoneyRecord.query.get_or_404(id)
    old_serial = rec.serial_number
    old_amount = rec.amount
    
    existing = MoneyRecord.query.filter_by(serial_number=new_serial).first()
    if existing and existing.id != id:
        return jsonify({"success": False, "error": "Serial number already exists on another record!"}), 400
        
    rec.serial_number = new_serial
    rec.amount = new_amount
    
    audit = MoneyRecordAudit(
        record_id=id,
        changed_by=int(changed_by),
        action="EDIT",
        old_serial=old_serial,
        new_serial=new_serial,
        old_amount=old_amount,
        new_amount=new_amount
    )
    db.session.add(audit)
    db.session.commit()
    return jsonify({"success": True, "record": rec.to_dict()})

@app.route('/api/records/<int:id>/delete', methods=['POST'])
def delete_record(id):
    data = request.get_json()
    changed_by = data.get('changed_by', 1)
    
    rec = MoneyRecord.query.get_or_404(id)
    old_serial = rec.serial_number
    old_amount = rec.amount
    
    audit = MoneyRecordAudit(
        record_id=id,
        changed_by=int(changed_by),
        action="DELETE",
        old_serial=old_serial,
        old_amount=old_amount
    )
    db.session.add(audit)
    db.session.delete(rec)
    db.session.commit()
    return jsonify({"success": True})

@app.route('/api/users', methods=['GET'])
def get_users():
    users = User.query.all()
    return jsonify([u.to_dict() for u in users])

@app.route('/api/users/new', methods=['POST'])
def create_user():
    data = request.get_json()
    username = data.get('username', '').strip()
    password = data.get('password', '')
    role = data.get('role', 'ADMIN')

    if not username or not password:
        return jsonify({"success": False, "error": "Username and password are required"}), 400

    if User.query.filter_by(username=username).first():
        return jsonify({"success": False, "error": "Username already exists in database"}), 400

    new_user = User(
        username=username,
        password_hash=generate_password_hash(password),
        role=role
    )
    db.session.add(new_user)
    db.session.commit()
    return jsonify({"success": True, "user": new_user.to_dict()})

@app.route('/api/users/<int:id>/edit', methods=['POST'])
def edit_user(id):
    data = request.get_json()
    username = data.get('username', '').strip()
    role = data.get('role', 'ADMIN')
    password = data.get('password', '')

    user = User.query.get_or_404(id)
    if user.username.lower() != username.lower():
        existing = User.query.filter_by(username=username).first()
        if existing and existing.id != id:
            return jsonify({"success": False, "error": "Username already taken"}), 400

    user.username = username
    user.role = role
    if password and password.strip() != '':
        user.password_hash = generate_password_hash(password.strip())

    db.session.commit()
    return jsonify({"success": True, "user": user.to_dict()})

@app.route('/api/users/<int:id>/delete', methods=['POST'])
def delete_user(id):
    user = User.query.get_or_404(id)
    db.session.delete(user)
    db.session.commit()
    return jsonify({"success": True})

@app.route('/api/logs', methods=['GET'])
def get_logs():
    logs = MoneyRecordAudit.query.order_by(MoneyRecordAudit.changed_at.desc()).all()
    return jsonify([l.to_dict() for l in logs])

@app.route('/api/admin/unlock/<int:user_id>', methods=['POST'])
def api_unlock(user_id):
    user = User.query.get_or_404(user_id)
    user.failed_attempts = 0
    user.locked_until = None
    db.session.commit()
    return jsonify({"success": True, "message": f"User {user.username} unlocked"})

# Serving React files
REACT_DIST_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dist')

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_react_frontend(path):
    if path.startswith('api/'):
        return jsonify({"success": False, "error": f"API Endpoint '{path}' Not Found"}), 404
    file_path = os.path.join(REACT_DIST_FOLDER, path)
    if path != "" and os.path.exists(file_path) and not os.path.isdir(file_path):
        return send_from_directory(REACT_DIST_FOLDER, path)
    index_path = os.path.join(REACT_DIST_FOLDER, 'index.html')
    if os.path.exists(index_path):
         return send_from_directory(REACT_DIST_FOLDER, 'index.html')
    return "React build dist/ folder not found. Please compile the frontend first.", 404

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        if not User.query.filter_by(username='admin').first():
            admin = User(username='admin', role='SUPERADMIN', password_hash=generate_password_hash('admin123'))
            db.session.add(admin)
            db.session.commit()
            print("Default Admin created: admin / admin123")
        if not User.query.filter_by(username='manager').first():
            manager = User(username='manager', role='ADMIN', password_hash=generate_password_hash('manager123'))
            db.session.add(manager)
            db.session.commit()
            print("Default Manager created: manager / manager123")
    port = int(os.environ.get('PORT', 5000))
    app.run(debug=True, host='0.0.0.0', port=port)
`;

export const FlaskSetupModal: React.FC<FlaskSetupModalProps> = ({
  isOpen,
  onClose,
  onModeChanged,
  onShowFlash,
}) => {
  const [baseUrl, setBaseUrl] = useState(FlaskBackendService.getBaseUrl());
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ online: boolean; message: string; dbType?: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setBaseUrl(FlaskBackendService.getBaseUrl());
      setTestResult(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    FlaskBackendService.setBaseUrl(baseUrl);
    const res = await FlaskBackendService.checkConnection();
    setTestResult(res);
    setIsTesting(false);
    if (res.online) {
      onShowFlash('Successfully connected to Python Flask server!', 'success');
    }
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    FlaskBackendService.setBaseUrl(baseUrl);
    const success = await StorageService.syncFromFlaskBackend();
    setIsSyncing(false);
    if (success) {
      onShowFlash('Successfully synchronized records and logs with Flask DB!', 'success');
      onModeChanged();
      onClose();
    } else {
      onShowFlash('Failed to synchronize with Flask backend. Verify server connection.', 'danger');
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(FLASK_PYTHON_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
    onShowFlash('Python Flask API code copied to clipboard!', 'info');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="bg-[#1a252f] text-white p-6 flex justify-between items-center border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#3498db]/20 text-[#3498db] rounded-xl border border-[#3498db]/30">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2">
                Python Flask + SQLAlchemy Backend Setup
              </h2>
              <p className="text-slate-400 text-xs mt-0.5">
                Active Database: SQLite (app.db) inside the Flask Environment
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <XCircle className="w-6 h-6" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800">
          
          {/* Active Mode Banner */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">Active Database Storage</span>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-100 text-blue-800 rounded-full font-bold text-sm">
                    <Server className="w-4 h-4 text-blue-600 animate-pulse" />
                    Live Python Flask DB ({baseUrl})
                  </span>
                </div>
              </div>

              <div className="w-full md:w-auto">
                <button
                  onClick={handleManualSync}
                  disabled={isSyncing}
                  className="w-full md:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSyncing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Syncing database...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4" />
                      Force Data Sync
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Connection Tester Section */}
          <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-4">
            <h3 className="font-bold text-base text-[#2c3e50] flex items-center gap-2">
              <Server className="w-5 h-5 text-[#3498db]" />
              1. Test Your Flask Server Connection
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              When running on your local machine, Flask starts on port 5000 by default. Ensure your Python script is running before testing.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="http://localhost:5000/api"
                className="flex-1 px-3.5 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-[#3498db] focus:border-transparent outline-none"
              />
              <button
                onClick={handleTestConnection}
                disabled={isTesting}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-sm font-bold transition-colors flex items-center justify-center gap-2 min-w-[150px] cursor-pointer"
              >
                {isTesting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Testing...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Test Connection
                  </>
                )}
              </button>
            </div>

            {testResult && (
              <div className={`p-3.5 rounded-xl border text-sm flex items-start gap-3 animate-fadeIn ${
                testResult.online 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}>
                {testResult.online ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-bold">{testResult.message}</p>
                  {testResult.dbType && (
                    <p className="text-xs text-emerald-700 mt-1 font-mono">Connected Engine: {testResult.dbType}</p>
                  )}
                  {!testResult.online && (
                    <p className="text-xs text-amber-800 mt-1">
                      💡 Tip: Run your Python backend script (`python app.py`) to activate the live SQL storage.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Step 2: The Python API Code */}
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-900 text-white">
            <div className="bg-slate-800 px-5 py-3.5 flex justify-between items-center border-b border-slate-700">
              <div className="flex items-center gap-2.5">
                <Code2 className="w-5 h-5 text-[#3498db]" />
                <span className="font-bold text-sm">2. Drop-in Python Flask API Script (app.py)</span>
              </div>
              <button
                onClick={handleCopyCode}
                className="px-3 py-1.5 bg-[#3498db] hover:bg-[#2980b9] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied to Clipboard!' : 'Copy Python Code'}
              </button>
            </div>

            <div className="p-5 text-slate-300 text-xs font-mono leading-relaxed max-h-80 overflow-y-auto bg-[#0d1117] select-all">
              <pre>{FLASK_PYTHON_CODE}</pre>
            </div>
          </div>

          {/* Quick Guide */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 text-slate-800 space-y-2">
            <h4 className="font-bold text-sm text-blue-900 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-blue-600" />
              Integrated Full-Stack Server
            </h4>
            <p className="text-xs text-blue-800 leading-relaxed">
              This system compiles your React frontend directly into <code>dist/</code> and Flask serves it automatically alongside the SQLite JSON endpoints! To launch locally:
            </p>
            <div className="pt-2 flex flex-wrap gap-2 text-xs">
              <span className="bg-white/80 px-2.5 py-1 rounded border border-blue-200 font-mono">1. pip install -r requirements.txt</span>
              <span className="bg-white/80 px-2.5 py-1 rounded border border-[#3498db] font-mono">2. npm run build</span>
              <span className="bg-white/80 px-2.5 py-1 rounded border border-blue-200 font-mono">3. python app.py</span>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="bg-slate-100 px-6 py-4 border-t border-slate-200 flex justify-end items-center gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-[#2c3e50] hover:bg-[#1a252f] text-white font-bold rounded-xl text-sm transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
