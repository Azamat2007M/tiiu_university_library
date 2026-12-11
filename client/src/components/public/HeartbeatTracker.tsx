'use client';

import { useEffect } from 'react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

function getSessionId(): string {
  const existing = sessionStorage.getItem('tiiu_session_id');
  if (existing) return existing;
  const generated =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  sessionStorage.setItem('tiiu_session_id', generated);
  return generated;
}

export default function HeartbeatTracker() {
  useEffect(() => {
    const sendHeartbeat = () => {
      if (document.visibilityState !== 'visible') return;
      const sessionId = getSessionId();
      fetch(`${API_BASE_URL}/analytics/heartbeat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId }),
        keepalive: true,
      }).catch(() => {});
    };

    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, 60000);
    return () => clearInterval(interval);
  }, []);

  return null;
}
