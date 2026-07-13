/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { User, ViewState, FlashMessage } from './types';
import { StorageService } from './services/storage';
import { Navbar } from './components/Navbar';
import { FlashBanner } from './components/FlashBanner';
import { Login } from './components/Login';
import { ReloginModal } from './components/ReloginModal';
import { Dashboard } from './components/Dashboard';
import { RecordsList } from './components/RecordsList';
import { NewRecord } from './components/NewRecord';
import { EditRecord } from './components/EditRecord';
import { UserList } from './components/UserList';
import { SignupUser } from './components/SignupUser';
import { EditUser } from './components/EditUser';
import { PrintReport } from './components/PrintReport';
import { CashBalancing } from './components/CashBalancing';
import { FlaskSetupModal } from './components/FlaskSetupModal';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => StorageService.getCurrentUser());
  const [currentView, setCurrentView] = useState<ViewState>('dashboard');
  const [selectedRecordId, setSelectedRecordId] = useState<number | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [flashMessages, setFlashMessages] = useState<FlashMessage[]>([]);
  const [showReloginModal, setShowReloginModal] = useState<boolean>(false);
  const [showFlaskModal, setShowFlaskModal] = useState<boolean>(false);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  // Helper to trigger UI reload
  const triggerRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  // Initial synchronization with Flask Backend on application startup
  useEffect(() => {
    if (StorageService.getBackendMode() === 'flask') {
      StorageService.syncFromFlaskBackend().then((synced) => {
        if (synced) {
          triggerRefresh();
        }
      });
    }
  }, [triggerRefresh]);

  // Flash Message Helper
  const showFlash = useCallback((message: string, type: 'success' | 'danger' | 'warning' | 'info') => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 5);
    setFlashMessages((prev) => [...prev, { id, message, type }]);

    // Auto dismiss after 6 seconds
    setTimeout(() => {
      setFlashMessages((prev) => prev.filter((msg) => msg.id !== id));
    }, 6000);
  }, []);

  const dismissFlash = useCallback((id: string) => {
    setFlashMessages((prev) => prev.filter((msg) => msg.id !== id));
  }, []);

  // Activity tracker & 2-minute inactivity timeout (mirrors Flask before_request check_inactivity)
  useEffect(() => {
    const handleActivity = () => {
      if (!showReloginModal && currentUser) {
        StorageService.touchActivity();
      }
    };

    window.addEventListener('click', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('scroll', handleActivity);

    const interval = setInterval(() => {
      if (currentUser && !showReloginModal) {
        if (StorageService.checkInactivity()) {
          setShowReloginModal(true);
        }
      }
    }, 3000);

    return () => {
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      clearInterval(interval);
    };
  }, [currentUser, showReloginModal]);

  // Handle Navigation
  const handleNavigate = (view: ViewState, idParam?: number) => {
    if (!currentUser && view !== 'dashboard') {
      return;
    }
    if (view === 'edit_record' && idParam) setSelectedRecordId(idParam);
    if (view === 'edit_user' && idParam) setSelectedUserId(idParam);
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle Logout
  const handleLogout = () => {
    StorageService.setCurrentUser(null);
    setCurrentUser(null);
    setShowReloginModal(false);
    setCurrentView('dashboard');
    showFlash('You have been successfully logged out.', 'success');
  };

  const handleLoginSuccess = () => {
    const user = StorageService.getCurrentUser();
    setCurrentUser(user);
    setShowReloginModal(false);
    setCurrentView('dashboard');
  };

  return (
    <div className="min-h-screen bg-[#f4f7f6] text-[#2c3e50] flex flex-col font-sans selection:bg-[#3498db] selection:text-white">
      {/* Top Navbar */}
      <Navbar
        currentUser={currentUser}
        currentView={currentView}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
        onOpenFlaskSetup={() => setShowFlaskModal(true)}
        onShowFlash={showFlash}
      />

      {/* Flash Messages */}
      <FlashBanner messages={flashMessages} onDismiss={dismissFlash} />

      {/* Main Content Area */}
      <main className="flex-1 container mx-auto px-4 py-6 max-w-7xl">
        {!currentUser ? (
          <Login onLoginSuccess={handleLoginSuccess} onShowFlash={showFlash} onOpenFlaskSetup={() => setShowFlaskModal(true)} />
        ) : (
          <>
            {currentView === 'dashboard' && (
              <Dashboard
                key={refreshTrigger}
                currentUser={currentUser}
                onNavigate={handleNavigate}
                onShowFlash={showFlash}
                onRefreshNeeded={triggerRefresh}
              />
            )}

            {currentView === 'records' && (
              <RecordsList
                key={refreshTrigger}
                currentUser={currentUser}
                onNavigate={handleNavigate}
                onShowFlash={showFlash}
                onRefreshNeeded={triggerRefresh}
              />
            )}

            {currentView === 'new_record' && (
              <NewRecord
                currentUser={currentUser}
                onNavigate={handleNavigate}
                onShowFlash={showFlash}
              />
            )}

            {currentView === 'edit_record' && (
              <EditRecord
                currentUser={currentUser}
                recordId={selectedRecordId}
                onNavigate={handleNavigate}
                onShowFlash={showFlash}
              />
            )}

            {currentView === 'users' && (
              <UserList
                key={refreshTrigger}
                currentUser={currentUser}
                onNavigate={handleNavigate}
                onShowFlash={showFlash}
                onRefreshNeeded={triggerRefresh}
              />
            )}

            {currentView === 'signup_user' && (
              <SignupUser
                currentUser={currentUser}
                onNavigate={handleNavigate}
                onShowFlash={showFlash}
              />
            )}

            {currentView === 'edit_user' && (
              <EditUser
                currentUser={currentUser}
                userId={selectedUserId}
                onNavigate={handleNavigate}
                onShowFlash={showFlash}
              />
            )}

            {currentView === 'print_report' && (
              <PrintReport onNavigate={handleNavigate} />
            )}

            {currentView === 'cash_balancing' && (
              <CashBalancing
                currentUser={currentUser}
                onNavigate={handleNavigate}
                onShowFlash={showFlash}
              />
            )}
          </>
        )}
      </main>

      {/* Inactivity Relogin Modal (120s timeout) */}
      {showReloginModal && currentUser && (
        <ReloginModal
          username={currentUser.username}
          onUnlockSuccess={() => {
            setCurrentUser(StorageService.getCurrentUser());
            setShowReloginModal(false);
          }}
          onLogoutDifferent={handleLogout}
          onShowFlash={showFlash}
        />
      )}

      {/* Python Flask Setup & API Generator Modal */}
      <FlaskSetupModal
        isOpen={showFlaskModal}
        onClose={() => setShowFlaskModal(false)}
        onModeChanged={triggerRefresh}
        onShowFlash={showFlash}
      />

      {/* Footer (Hidden during PDF print) */}
      <footer className="bg-white border-t border-slate-200 py-6 px-4 mt-auto print:hidden">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-bold text-[#2c3e50]">
            <span>📊 SERIALTRACKER</span>
            <span className="text-slate-300">|</span>
            <span className="font-normal text-slate-500">Enterprise Money Management & Audit System</span>
          </div>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Security Engine Active</span>
            </span>
            <span>Version 2.4 (React/Vite Enterprise)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

