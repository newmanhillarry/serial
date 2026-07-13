/**
 * ============================================================================
 * 🐍 FLASK BACKEND API ADAPTER (EXAMPLE & INSTRUCTIONS)
 * ============================================================================
 * 
 * If you want to use this React + Vite frontend with your Python Flask backend
 * instead of (or alongside) offline localStorage, follow these two steps:
 * 
 * STEP 1: Configure Vite Proxy for Local Development
 * ----------------------------------------------------------------------------
 * In your `vite.config.ts`, add the `proxy` option inside `server` so that any
 * requests to `/api` are automatically forwarded to Flask (e.g. running on 5000):
 * 
 * export default defineConfig({
 *   plugins: [react()],
 *   server: {
 *     proxy: {
 *       '/api': {
 *         target: 'http://127.0.0.1:5000', // Your Flask server URL
 *         changeOrigin: true,
 *       }
 *     }
 *   }
 * });
 * 
 * STEP 2: Use this Service in React to fetch from Flask
 * ----------------------------------------------------------------------------
 * Replace or combine calls in `src/services/storage.ts` with API calls:
 */

export class FlaskApiService {
  private static BASE_URL = '/api';

  /**
   * Example: Fetch all records from your Flask route `@app.route('/api/records', methods=['GET'])`
   */
  public static async getRecordsFromFlask() {
    try {
      const response = await fetch(`${this.BASE_URL}/records`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('Failed to fetch from Flask:', error);
      throw error;
    }
  }

  /**
   * Example: Save or create a new record in Flask `@app.route('/api/records', methods=['POST'])`
   */
  public static async saveRecordToFlask(recordData: any) {
    try {
      const response = await fetch(`${this.BASE_URL}/records`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(recordData),
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('Failed to save to Flask:', error);
      throw error;
    }
  }

  /**
   * Example: User Authentication via Flask `@app.route('/api/login', methods=['POST'])`
   */
  public static async loginWithFlask(username: string, passwordHash: string) {
    try {
      const response = await fetch(`${this.BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password: passwordHash }),
      });
      if (!response.ok) return null;
      return await response.json();
    } catch (error) {
      console.error('Flask login error:', error);
      return null;
    }
  }
}
