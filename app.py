import os
from datetime import datetime, timedelta
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash
from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
import pandas as pd
from io import BytesIO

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
        img_url = f"/static/uploads/{self.image_filename}" if self.image_filename else None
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

class CashBalance(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    checked_by = db.Column(db.String(100), nullable=False)
    verified_by = db.Column(db.String(100), nullable=False)
    date_checked = db.Column(db.String(50), nullable=False)
    amount_yesterday = db.Column(db.Numeric(10, 2), nullable=False)
    amount_today = db.Column(db.Numeric(10, 2), nullable=False)
    signature_bdo = db.Column(db.String(100), nullable=False)
    signature_lo = db.Column(db.String(100), nullable=False)
    explanation = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    edit_reason = db.Column(db.Text, nullable=True)
    delete_reason = db.Column(db.Text, nullable=True)
    edit_history = db.Column(db.Text, nullable=True)
    is_deleted = db.Column(db.Boolean, default=False, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "checked_by": self.checked_by,
            "verified_by": self.verified_by,
            "date_checked": self.date_checked,
            "amount_yesterday": float(self.amount_yesterday),
            "amount_today": float(self.amount_today),
            "signature_bdo": self.signature_bdo,
            "signature_lo": self.signature_lo,
            "explanation": self.explanation if self.explanation else "",
            "created_at": self.created_at.isoformat() + "Z",
            "is_deleted": self.is_deleted if self.is_deleted is not None else False,
            "edit_reason": self.edit_reason if self.edit_reason else "",
            "delete_reason": self.delete_reason if self.delete_reason else "",
            "edit_history": self.edit_history if self.edit_history else ""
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

@app.route('/api/cash-balances', methods=['GET'])
def get_cash_balances():
    balances = CashBalance.query.order_by(CashBalance.created_at.desc()).all()
    return jsonify([b.to_dict() for b in balances])

@app.route('/api/cash-balances/new', methods=['POST'])
def create_cash_balance():
    data = request.get_json()
    if not data:
        return jsonify({"success": False, "error": "No data provided"}), 400
    
    checked_by = data.get('checked_by', '').strip()
    verified_by = data.get('verified_by', '').strip()
    date_checked = data.get('date_checked', '').strip()
    amount_yesterday = data.get('amount_yesterday', 0)
    amount_today = data.get('amount_today', 0)
    signature_bdo = data.get('signature_bdo', '').strip()
    signature_lo = data.get('signature_lo', '').strip()
    explanation = data.get('explanation', '').strip()

    if not checked_by:
        return jsonify({"success": False, "error": "'Checked By' (BDO name) is required"}), 400
    if not verified_by:
        return jsonify({"success": False, "error": "'Verified By' (Loan Officer name) is required"}), 400
    if not date_checked:
        return jsonify({"success": False, "error": "'Date' is required"}), 400
    if not signature_bdo:
        return jsonify({"success": False, "error": "BDO signature is required"}), 400
    if not signature_lo:
        return jsonify({"success": False, "error": "Loan Officer signature is required"}), 400

    bal = CashBalance(
        checked_by=checked_by,
        verified_by=verified_by,
        date_checked=date_checked,
        amount_yesterday=amount_yesterday,
        amount_today=amount_today,
        signature_bdo=signature_bdo,
        signature_lo=signature_lo,
        explanation=explanation
    )
    db.session.add(bal)
    db.session.commit()
    return jsonify({"success": True, "cash_balance": bal.to_dict()})

@app.route('/api/cash-balances/<int:id>/edit', methods=['POST'])
def edit_cash_balance(id):
    data = request.get_json()
    if not data:
        return jsonify({"success": False, "error": "No data provided"}), 400
    
    # Check authorization (password admin123)
    password = data.get('password', '')
    if password != 'admin123':
        return jsonify({"success": False, "error": "Unauthorized: Invalid Superadmin credentials"}), 401
    
    reason = data.get('reason', '').strip()
    if not reason:
        return jsonify({"success": False, "error": "Reason for editing is mandatory"}), 400
        
    bal = CashBalance.query.get_or_404(id)
    
    # Store old values in edit_history before applying changes
    old_values = f"CheckedBy: {bal.checked_by}, VerifiedBy: {bal.verified_by}, Yesterday: {bal.amount_yesterday}, Today: {bal.amount_today}, Explanation: {bal.explanation}"
    timestamp = datetime.utcnow().isoformat()
    new_entry = f"[{timestamp}] Edited: Reason: '{reason}'. Old Values: ({old_values})"
    if bal.edit_history:
        bal.edit_history = bal.edit_history + "\n" + new_entry
    else:
        bal.edit_history = new_entry
        
    # Apply new values
    bal.checked_by = data.get('checked_by', bal.checked_by).strip()
    bal.verified_by = data.get('verified_by', bal.verified_by).strip()
    bal.amount_yesterday = data.get('amount_yesterday', bal.amount_yesterday)
    bal.amount_today = data.get('amount_today', bal.amount_today)
    bal.signature_bdo = data.get('signature_bdo', bal.signature_bdo).strip()
    bal.signature_lo = data.get('signature_lo', bal.signature_lo).strip()
    bal.explanation = data.get('explanation', bal.explanation).strip()
    bal.edit_reason = reason
    
    db.session.commit()
    return jsonify({"success": True, "cash_balance": bal.to_dict()})

@app.route('/api/cash-balances/<int:id>/delete', methods=['POST'])
def delete_cash_balance(id):
    data = request.get_json()
    if not data:
        return jsonify({"success": False, "error": "No data provided"}), 400
        
    # Check authorization (password admin123)
    password = data.get('password', '')
    if password != 'admin123':
        return jsonify({"success": False, "error": "Unauthorized: Invalid Superadmin credentials"}), 401
        
    reason = data.get('reason', '').strip()
    if not reason:
        return jsonify({"success": False, "error": "Reason for deletion is mandatory"}), 400
        
    bal = CashBalance.query.get_or_404(id)
    
    # Soft delete: set is_deleted to True and save the reason
    bal.is_deleted = True
    bal.delete_reason = reason
    
    db.session.commit()
    return jsonify({"success": True, "message": "Record soft-deleted and reason logged."})

# =====================================================================
# 🎨 SERVE REACT FRONTEND (SINGLE TERMINAL / SINGLE PORT SETUP)
# =====================================================================
# After running 'npm run build', Vite builds static files into 'dist/'.
REACT_DIST_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dist')

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_react_frontend(path):
    # 1. If an API route wasn't matched above, return a 404 JSON response
    if path.startswith('api/'):
        return jsonify({"success": False, "error": f"API Endpoint '{path}' Not Found"}), 404
    
    # 2. If the requested file exists in the React dist/ folder (e.g. assets/index-*.js, favicon.ico), serve it!
    file_path = os.path.join(REACT_DIST_FOLDER, path)
    if path != "" and os.path.exists(file_path) and not os.path.isdir(file_path):
        return send_from_directory(REACT_DIST_FOLDER, path)
        
    # 3. Otherwise, fallback to index.html for React Router SPA Single-Page Routing
    index_path = os.path.join(REACT_DIST_FOLDER, 'index.html')
    if os.path.exists(index_path):
        return send_from_directory(REACT_DIST_FOLDER, 'index.html')
    else:
        return """
        <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 60px auto; padding: 30px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
            <h2 style="color: #ef4444; margin-top: 0;">⚠️ React Frontend Build Not Found!</h2>
            <p style="color: #334155; line-height: 1.6;">You are running Flask in <strong>Single-Server Mode</strong>, but the compiled React folder (<code>dist/</code>) does not exist yet.</p>
            <div style="background: #f8fafc; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0; border-radius: 4px;">
                <h4 style="margin: 0 0 10px 0; color: #1e293b;">How to link React & Flask into one terminal:</h4>
                <ol style="margin: 0; padding-left: 20px; color: #475569; line-height: 1.8;">
                    <li>Open your terminal in this project folder.</li>
                    <li>Run: <code style="background: #e2e8f0; padding: 2px 6px; border-radius: 4px; color: #0f172a; font-weight: bold;">npm run build</code></li>
                    <li>Refresh this browser tab!</li>
                </ol>
            </div>
            <p style="color: #64748b; font-size: 0.9em; margin-bottom: 0;">Once built, your Python Flask server (<code>python app.py</code>) will seamlessly serve both your database API and your modern React frontend on port 5000 without needing a separate frontend terminal!</p>
        </div>
        """, 404

def init_db():
    with app.app_context():
        try:
            from sqlalchemy import inspect
            inspector = inspect(db.engine)
            if inspector.has_table("cash_balance"):
                columns = [col['name'] for col in inspector.get_columns("cash_balance")]
                if "verified_by" not in columns:
                    try:
                        with db.engine.connect() as connection:
                            connection.execute(db.text("DROP TABLE cash_balance"))
                            db.session.commit()
                        print("Dropped old cash_balance table for schema upgrade")
                    except Exception as drop_err:
                        print("Failed to drop table:", drop_err)
                elif "edit_reason" not in columns:
                    try:
                        with db.engine.connect() as connection:
                            # Use cross-database compatible column adding
                            connection.execute(db.text("ALTER TABLE cash_balance ADD COLUMN edit_reason TEXT"))
                            connection.execute(db.text("ALTER TABLE cash_balance ADD COLUMN delete_reason TEXT"))
                            connection.execute(db.text("ALTER TABLE cash_balance ADD COLUMN edit_history TEXT"))
                            # Use standard integer 0/1 or boolean depending on engine, standard SQL allows BOOLEAN or INT
                            connection.execute(db.text("ALTER TABLE cash_balance ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE"))
                            db.session.commit()
                        print("Added edit/delete columns via ALTER TABLE")
                    except Exception as alter_err:
                        print("ALTER TABLE failed, dropping table to upgrade:", alter_err)
                        try:
                            with db.engine.connect() as connection:
                                connection.execute(db.text("DROP TABLE cash_balance"))
                                db.session.commit()
                        except Exception as drop_err2:
                            print("Failed to drop:", drop_err2)
        except Exception as e:
            print("Migration check bypassed:", e)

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

# Initialize database on load (required for Gunicorn and standalone servers alike)
init_db()

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    print(f"🚀 Flask API + React Frontend Single-Server running on http://localhost:{port}")
    app.run(debug=True, host='0.0.0.0', port=port)

