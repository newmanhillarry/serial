import { User, MoneyRecord, MoneyRecordAudit } from '../types';

/**
 * ============================================================================
 * 🐍 FLASK SQLALCHEMY BACKEND SERVICE
 * ============================================================================
 * This service connects your React frontend directly to your Python Flask
 * backend (running on http://localhost:5000 or your Render cloud URL).
 */

export class FlaskBackendService {
  // Base URL for the Flask API (can be overridden in localStorage or env)
  public static getBaseUrl(): string {
    const saved = localStorage.getItem('flask_api_base_url');
    if (saved) return saved;
    // Always use relative '/api' as we've configured a robust proxy in Vite for local dev
    return '/api';
  }

  public static setBaseUrl(url: string): void {
    localStorage.setItem('flask_api_base_url', url.replace(/\/$/, ''));
  }

  // --- HEALTH CHECK ---
  public static async checkConnection(): Promise<{ online: boolean; message: string; dbType?: string }> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      
      const res = await fetch(`${this.getBaseUrl()}/health`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return { online: true, message: data.message || 'Connected to Flask DB!', dbType: data.database || 'SQLite / PostgreSQL' };
    } catch (err: any) {
      return { 
        online: false, 
        message: err.name === 'AbortError' 
          ? 'Connection timed out. Is Flask running on port 5000?' 
          : `Failed to connect: ${err.message || 'Network Error'}` 
      };
    }
  }

  // --- AUTHENTICATION ---
  public static async login(username: string, plainPass: string): Promise<{ success: boolean; error?: string; user?: User }> {
    try {
      const res = await fetch(`${this.getBaseUrl()}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ username, password: plainPass })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Login failed' };
      }
      return { success: true, user: data.user };
    } catch (err: any) {
      return { success: false, error: `Flask API Error: ${err.message}. Is Flask server running?` };
    }
  }

  public static async logout(): Promise<void> {
    try {
      await fetch(`${this.getBaseUrl()}/logout`, { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
  }

  // --- RECORDS ---
  public static async getRecords(): Promise<MoneyRecord[]> {
    const res = await fetch(`${this.getBaseUrl()}/records`);
    if (!res.ok) throw new Error('Failed to fetch records from Flask DB');
    return await res.json();
  }

  public static async addRecord(serialNumber: string, amount: number, createdBy: number, imageFile?: File): Promise<{ success: boolean; error?: string; record?: MoneyRecord }> {
    try {
      const formData = new FormData();
      formData.append('serial_number', serialNumber.trim().toUpperCase());
      formData.append('amount', amount.toString());
      formData.append('created_by', createdBy.toString());
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const res = await fetch(`${this.getBaseUrl()}/records/new`, {
        method: 'POST',
        body: formData // Note: Do not set Content-Type header when sending FormData!
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to save record in Flask DB' };
      }
      return { success: true, record: data.record };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public static async editRecord(id: number, serialNumber: string, amount: number, changedBy: number): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch(`${this.getBaseUrl()}/records/${id}/edit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serial_number: serialNumber.trim().toUpperCase(), amount, changed_by: changedBy })
      });
      const data = await res.json();
      return { success: res.ok && data.success, error: data.error };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public static async deleteRecord(id: number, deletedBy: number): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch(`${this.getBaseUrl()}/records/${id}/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ changed_by: deletedBy })
      });
      const data = await res.json();
      return { success: res.ok && data.success, error: data.error };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  // --- USERS & AUDIT LOGS ---
  public static async getUsers(): Promise<User[]> {
    const res = await fetch(`${this.getBaseUrl()}/users`);
    if (!res.ok) throw new Error('Failed to fetch users from Flask DB');
    return await res.json();
  }

  public static async addUser(username: string, password_hash: string, role: 'ADMIN' | 'SUPERADMIN'): Promise<{ success: boolean; error?: string; user?: User }> {
    try {
      const res = await fetch(`${this.getBaseUrl()}/users/new`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password: password_hash, role })
      });
      const data = await res.json();
      return { success: res.ok && data.success, error: data.error, user: data.user };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public static async editUser(id: number, username: string, role: 'ADMIN' | 'SUPERADMIN', password?: string): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch(`${this.getBaseUrl()}/users/${id}/edit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), role, password: password || '' })
      });
      const data = await res.json();
      return { success: res.ok && data.success, error: data.error };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public static async deleteUser(id: number): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch(`${this.getBaseUrl()}/users/${id}/delete`, {
        method: 'POST'
      });
      const data = await res.json();
      return { success: res.ok && data.success, error: data.error };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public static async getLogs(): Promise<MoneyRecordAudit[]> {
    const res = await fetch(`${this.getBaseUrl()}/logs`);
    if (!res.ok) return [];
    return await res.json();
  }

  public static async unlockUser(userId: number): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch(`${this.getBaseUrl()}/admin/unlock/${userId}`, { method: 'POST' });
      const data = await res.json();
      return { success: res.ok && data.success, error: data.error };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  // --- CASH BALANCING ---
  public static async getCashBalances(): Promise<any[]> {
    const res = await fetch(`${this.getBaseUrl()}/cash-balances`);
    if (!res.ok) return [];
    return await res.json();
  }

  public static async addCashBalance(data: {
    checked_by: string;
    verified_by: string;
    date_checked: string;
    amount_yesterday: number;
    amount_today: number;
    signature_bdo: string;
    signature_lo: string;
    explanation: string;
  }): Promise<{ success: boolean; error?: string; cash_balance?: any }> {
    try {
      const res = await fetch(`${this.getBaseUrl()}/cash-balances/new`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const resData = await res.json();
      return { success: res.ok && resData.success, error: resData.error, cash_balance: resData.cash_balance };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public static async editCashBalance(id: number, data: {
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
    try {
      const res = await fetch(`${this.getBaseUrl()}/cash-balances/${id}/edit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const resData = await res.json();
      return { success: res.ok && resData.success, error: resData.error, cash_balance: resData.cash_balance };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public static async deleteCashBalance(id: number, data: {
    password?: string;
    reason: string;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch(`${this.getBaseUrl()}/cash-balances/${id}/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const resData = await res.json();
      return { success: res.ok && resData.success, error: resData.error };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
}
