import { useEffect, useState } from 'react';

export function notify(message) {
  window.dispatchEvent(new CustomEvent('aura:toast', { detail: message }));
}

export default function ToastNotifications() {
  const [message, setMessage] = useState('');

  useEffect(() => {
    let timer;
    function showToast(event) {
      setMessage(String(event.detail || ''));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMessage(''), 2800);
    }
    window.addEventListener('aura:toast', showToast);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('aura:toast', showToast);
    };
  }, []);

  return <div className="toast-region" aria-live="polite" aria-atomic="true">{message && <div className="toast">{message}</div>}</div>;
}
