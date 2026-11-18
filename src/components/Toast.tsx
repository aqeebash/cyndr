interface ToastProps {
  message: string;
  actionLabel: string;
  actionText?: string;
  onAction: () => void;
  dismissLabel?: string;
  onDismiss?: () => void;
}

export function Toast({
  message,
  actionLabel,
  actionText = 'Refresh',
  onAction,
  dismissLabel,
  onDismiss,
}: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-3 py-2 text-body text-on-solid shadow-card"
    >
      <span className="font-medium">{message}</span>
      <button
        type="button"
        onClick={onAction}
        aria-label={actionLabel}
        className="rounded-full bg-card px-3 py-1 text-count font-semibold text-ink transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-solid"
      >
        {actionText}
      </button>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={dismissLabel}
          className="rounded-full px-2 py-1 text-count text-on-solid/80 transition-opacity duration-150 hover:text-on-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-solid"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
