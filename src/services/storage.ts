import * as XLSX from 'xlsx';
import { User, MoneyRecord, MoneyRecordAudit } from '../types';
import { FlaskBackendService } from './flaskBackend';

const SESSION_KEY = 'serial_tracker_session_v3';
const LAST_ACTIVITY_KEY = 'serial_tracker_last_activity_v3';

interface DatabaseSchema {
  users: User[];
  records: MoneyRecord[];
  audits: MoneyRecordAudit[];
}

export function hashPassword(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return `hash_${hash}_${password}`;
}

export function checkPassword(hash: string, plain: string): boolean {
  if (hash === 'admin123' && plain === 'admin123') return true;
  if (hash === 'manager123' && plain === 'manager123') return true;
  return hash === hashPassword(plain) || hash === plain;
}

export class StorageService {
  // In-Memory Database Cache (Zero local persistence of records/audits)
  private static cache: DatabaseSchema = {
    users: [],
    records: [],
    audits: [],
  };

  public static resetLocalDatabaseToDefaults(): void {
    // No-op or simply clear current session and wipe memory cache
    this.cache = { users: [], records: [], audits: [] };
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  }

  // --- BACKEND MODE (STRICTLY FLASK ONLY) ---
  public static getBackendMode(): 'flask' {
    return 'flask';
  }

  public static setBackendMode(_mode: 'local' | 'flask'): void {
    // Strict requirement: Always Flask mode
  }

  public static replaceCacheFromFlask(records: MoneyRecord[], users: User[], audits: MoneyRecordAudit[]): void {
    this.cache.records = records || [];
    this.cache.users = users || [];
    this.cache.audits = audits || [];
  }

  public static async syncFromFlaskBackend(): Promise<boolean> {
    try {
      const records = await FlaskBackendService.getRecords();
      const users = await FlaskBackendService.getUsers();
      const audits = await FlaskBackendService.getLogs();
      this.replaceCacheFromFlask(records, users, audits);
      return true;
    } catch (err) {
      console.error('Error syncing from Flask backend:', err);
      return false;
    }
  }

  // --- ACTIVITY TIMEOUT (2 minutes inactivity lockout) ---
  public static touchActivity(): void {
    localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());
  }

  public static checkInactivity(): boolean {
    const last = localStorage.getItem(LAST_ACTIVITY_KEY);
    if (!last) return false;
    const diffSeconds = (Date.now() - parseInt(last, 10)) / 1000;
    return diffSeconds > 120; // 2 minutes inactivity limit
  }

  // --- SESSION AUTHENTICATION ---
  public static getCurrentUser(): User | null {
    const userStr = localStorage.getItem(SESSION_KEY);
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }

  public static setCurrentUser(user: User | null): void {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      this.touchActivity();
    } else {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(LAST_ACTIVITY_KEY);
    }
  }

  public static reloginUnlock(password: string): boolean {
    const user = this.getCurrentUser();
    if (!user) return false;
    if (checkPassword(user.password_hash, password)) {
      this.touchActivity();
      return true;
    }
    return false;
  }

  // --- RECORDS CRUD (READS FROM IN-MEMORY CACHE) ---
  public static getRecords(): MoneyRecord[] {
    return [...this.cache.records].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  // --- AUDIT HISTORY (READS FROM IN-MEMORY CACHE) ---
  public static getAudits(): MoneyRecordAudit[] {
    return [...this.cache.audits].sort((a, b) => new Date(b.changed_at).getTime() - new Date(a.changed_at).getTime());
  }

  // --- USERS MANAGEMENT (READS FROM IN-MEMORY CACHE) ---
  public static getUsers(): User[] {
    return [...this.cache.users].sort((a, b) => a.id - b.id);
  }

  // --- EXCEL EXPORT (USING SHEETJS XLS) ---
  public static exportAuditToExcel(): void {
    const audits = this.getAudits();
    const rows = audits.map(a => ({
      'Audit ID': a.audit_id,
      'Record ID': a.record_id,
      'Action': a.action,
      'Old SN': a.old_serial || 'N/A',
      'New SN': a.new_serial || 'N/A',
      'Old Amt ($)': a.old_amount !== null ? a.old_amount.toFixed(2) : 'N/A',
      'New Amt ($)': a.new_amount !== null ? a.new_amount.toFixed(2) : 'N/A',
      'Changed By': a.changed_by_username,
      'Timestamp (UTC)': new Date(a.changed_at).toLocaleString(),
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Audit History');
    XLSX.writeFile(workbook, `AuditHistory_${new Date().toISOString().slice(0,10)}.xlsx`);
  }

  public static exportRecordsToExcel(): void {
    const records = this.getRecords();
    const rows = records.map(r => ({
      'Record ID': r.id,
      'Serial Number': r.serial_number,
      'Amount ($)': r.amount.toFixed(2),
      'Created By': r.created_by_username,
      'Created At': new Date(r.created_at).toLocaleString(),
      'Photo Attached': r.image_url ? 'Yes' : 'No',
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Financial Records');
    XLSX.writeFile(workbook, `FinancialRecords_${new Date().toISOString().slice(0,10)}.xlsx`);
  }

  // --- ASYNC METHODS FOR EXCLUSIVE FLASK WRITEBACK ---
  public static async loginAsync(username: string, plainPass: string): Promise<{ success: boolean; error?: string; user?: User }> {
    const res = await FlaskBackendService.login(username, plainPass);
    if (res.success && res.user) {
      this.setCurrentUser(res.user);
      await this.syncFromFlaskBackend();
      return res;
    }
    return res;
  }

  public static async insertRecordAsync(serial: string, amount: number, imageFile: File | null, created_by: User): Promise<{ success: boolean; error?: string }> {
    const res = await FlaskBackendService.addRecord(serial, amount, created_by.id, imageFile || undefined);
    if (res.success) {
      await this.syncFromFlaskBackend();
      return { success: true };
    }
    return { success: false, error: res.error };
  }

  public static async updateRecordAsync(id: number, newSerial: string, newAmount: number, user: User): Promise<{ success: boolean; error?: string }> {
    const res = await FlaskBackendService.editRecord(id, newSerial, newAmount, user.id);
    if (res.success) {
      await this.syncFromFlaskBackend();
      return { success: true };
    }
    return { success: false, error: res.error };
  }

  public static async deleteRecordAsync(id: number, user: User): Promise<{ success: boolean; error?: string }> {
    const res = await FlaskBackendService.deleteRecord(id, user.id);
    if (res.success) {
      await this.syncFromFlaskBackend();
      return { success: true };
    }
    return { success: false, error: res.error };
  }

  public static async unlockUserAsync(id: number, _adminUser: User): Promise<{ success: boolean; error?: string }> {
    const res = await FlaskBackendService.unlockUser(id);
    if (res.success) {
      await this.syncFromFlaskBackend();
      return { success: true };
    }
    return { success: false, error: res.error };
  }

  public static async createUserAsync(username: string, password_hash: string, role: 'ADMIN' | 'SUPERADMIN'): Promise<{ success: boolean; error?: string }> {
    const res = await FlaskBackendService.addUser(username, password_hash, role);
    if (res.success) {
      await this.syncFromFlaskBackend();
      return { success: true };
    }
    return { success: false, error: res.error };
  }

  public static async updateUserAsync(id: number, username: string, role: 'ADMIN' | 'SUPERADMIN', password?: string): Promise<{ success: boolean; error?: string }> {
    const res = await FlaskBackendService.editUser(id, username, role, password);
    if (res.success) {
      await this.syncFromFlaskBackend();
      return { success: true };
    }
    return { success: false, error: res.error };
  }

  public static async deleteUserAsync(id: number, currentUser: User): Promise<{ success: boolean; error?: string }> {
    if (Number(id) === Number(currentUser.id)) {
      return { success: false, error: 'You cannot delete your own account.' };
    }
    const res = await FlaskBackendService.deleteUser(id);
    if (res.success) {
      await this.syncFromFlaskBackend();
      return { success: true };
    }
    return { success: false, error: res.error };
  }

  // --- CASH BALANCING METHODS ---
  public static async getCashBalancesAsync(): Promise<any[]> {
    return await FlaskBackendService.getCashBalances();
  }

  public static async insertCashBalanceAsync(data: {
    checked_by: string;
    verified_by: string;
    date_checked: string;
    amount_yesterday: number;
    amount_today: number;
    signature_bdo: string;
    signature_lo: string;
    explanation: string;
  }): Promise<{ success: boolean; error?: string; cash_balance?: any }> {
    return await FlaskBackendService.addCashBalance(data);
  }

  public static async updateCashBalanceAsync(id: number, data: {
    checked_by: string;
    verified_by: string;
    amount_yesterday: number;
    amount_today: number;
    signature_bdo: string;
    signature_lo: string;
    explanation: string;
    password?: string;
    reason: string;
  }): Promise<{ success: boolean; error?: string; cash_balance?: any }> {
    return await FlaskBackendService.editCashBalance(id, data);
  }

  public static async deleteCashBalanceAsync(id: number, data: {
    password?: string;
    reason: string;
  }): Promise<{ success: boolean; error?: string }> {
    return await FlaskBackendService.deleteCashBalance(id, data);
  }
}
