import { useEffect } from 'react';

interface NoticeProps {
  message: string;
  onDismiss: () => void;
}

/** Bottom-center status pill; auto-dismisses after three seconds. */
export function Notice({ message, onDismiss }: NoticeProps) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, 3000);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-body font-medium text-on-solid shadow-card"
    >
      {message}
    </div>
  );
}
