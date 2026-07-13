export type UserRole = 'ADMIN' | 'SUPERADMIN';

export interface User {
  id: number;
  username: string;
  password_hash: string;
  role: UserRole;
  last_login: string | null;
  current_session_id: string | null;
  failed_attempts: number;
  locked_until: string | null; // ISO string or null
}

export interface MoneyRecord {
  id: number;
  serial_number: string;
  amount: number;
  created_by: number; // User ID
  created_by_username: string;
  created_at: string; // ISO string
  image_url: string | null; // Base64 data url or demo url
}

export type AuditAction = 'UPDATE' | 'DELETE' | 'CREATE';

export interface MoneyRecordAudit {
  audit_id: number;
  record_id: number;
  changed_by: number; // User ID
  changed_by_username: string;
  action: AuditAction;
  old_serial: string;
  new_serial: string | null;
  old_amount: number;
  new_amount: number | null;
  changed_at: string; // ISO string
}

export interface FlashMessage {
  id: string;
  message: string;
  type: 'success' | 'danger' | 'warning' | 'info';
}

export interface CashBalance {
  id: number;
  checked_by: string;
  verified_by: string;
  date_checked: string;
  amount_yesterday: number;
  amount_today: number;
  signature_bdo: string;
  signature_lo: string;
  explanation: string;
  created_at: string;
}

export type ViewState = 
  | 'dashboard'
  | 'records'
  | 'new_record'
  | 'edit_record'
  | 'users'
  | 'signup_user'
  | 'edit_user'
  | 'print_report'
  | 'cash_balancing'
  | 'cash_balancing_report';
