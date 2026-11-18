import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

type RegistryEntry = { trigger: HTMLElement | null; panel: HTMLElement | null };

interface PopoverContextValue {
  openId: string | null;
  setOpen: (id: string | null, restoreFocus?: boolean) => void;
  register: (id: string, kind: keyof RegistryEntry, node: HTMLElement | null) => void;
}

const PopoverContext = createContext<PopoverContextValue | null>(null);

export function PopoverProvider({ children }: { children: ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const openIdRef = useRef<string | null>(null);
  const registry = useRef<Map<string, RegistryEntry>>(new Map());

  const register = useCallback(
    (id: string, kind: keyof RegistryEntry, node: HTMLElement | null) => {
      const entry = registry.current.get(id) ?? { trigger: null, panel: null };
      entry[kind] = node;
      registry.current.set(id, entry);
    },
    [],
  );

  const setOpen = useCallback((id: string | null, restoreFocus = false) => {
    const previous = openIdRef.current;
    openIdRef.current = id;
    setOpenId(id);

    if (id === null && restoreFocus && previous) {
      queueMicrotask(() => registry.current.get(previous)?.trigger?.focus());
    }
  }, []);

  useEffect(() => {
    if (openId === null) return;
    const id: string = openId;

    function handlePointerDown(event: PointerEvent): void {
      const entry = registry.current.get(id);
      const target = event.target;
      if (
        target instanceof Node &&
        (entry?.trigger?.contains(target) || entry?.panel?.contains(target))
      ) {
        return;
      }
      setOpen(null, true);
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') setOpen(null, true);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openId, setOpen]);

  const value = { openId, setOpen, register };
  return <PopoverContext.Provider value={value}>{children}</PopoverContext.Provider>;
}

function usePopoverContext(): PopoverContextValue {
  const context = useContext(PopoverContext);
  if (!context) throw new Error('Popover must be rendered inside PopoverProvider');
  return context;
}

interface PopoverProps {
  id: string;
  label: ReactNode;
  ariaLabel: string;
  children: ReactNode;
  testId?: string;
  triggerClassName?: string;
  panelClassName?: string;
}

/** Anchored popover that flips or clamps to the viewport; only one can be open at a time. */
export function Popover({
  id,
  label,
  ariaLabel,
  children,
  testId,
  triggerClassName = '',
  panelClassName = '',
}: PopoverProps) {
  const { openId, setOpen, register } = usePopoverContext();
  const generatedId = useId();
  const panelId = `${generatedId}-popover`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>({});
  const open = openId === id;

  useEffect(() => {
    register(id, 'trigger', triggerRef.current);
    return () => register(id, 'trigger', null);
  }, [id, register]);

  useEffect(() => {
    register(id, 'panel', open ? panelRef.current : null);
    return () => register(id, 'panel', null);
  }, [id, open, register]);

  useEffect(() => {
    if (!open) return;

    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel) return;

    const triggerRect = trigger.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const sticky = document.querySelector('[data-testid="sticky-filters"]');
    const stickyBottom = sticky?.getBoundingClientRect().bottom ?? 0;
    const minLeft = 8 - triggerRect.left;
    const maxLeft = window.innerWidth - 8 - panelRect.width - triggerRect.left;
    const minTop = stickyBottom + 8 - triggerRect.top;
    const maxTop = window.innerHeight - 8 - panelRect.height - triggerRect.top;

    let left = Math.min(0, maxLeft);
    left = Math.max(minLeft, left);

    let top = triggerRect.height + 8;
    if (top > maxTop) {
      const above = -(panelRect.height + 8);
      top = above >= minTop ? above : Math.max(minTop, Math.min(top, maxTop));
    }
    top = Math.max(minTop, top);

    setStyle({ left, top });
  }, [open]);

  return (
    <span className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        data-testid={testId}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(open ? null : id)}
        className={triggerClassName}
      >
        {label}
      </button>
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          style={style}
          className={`absolute left-0 z-30 rounded-card border border-line bg-card p-4 text-body leading-relaxed text-ink-2 shadow-card ${panelClassName}`}
        >
          {children}
        </div>
      )}
    </span>
  );
}
