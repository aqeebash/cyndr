import type { Manager } from '../data/types';

interface ManagerMonogramProps {
  manager?: Manager;
  managerId: string;
  className?: string;
}

function managerMonogram(managerId: string): string {
  return managerId.replace(/[^a-z]/g, '').slice(0, 2).toLowerCase();
}

export function ManagerMonogram({ manager, managerId, className = '' }: ManagerMonogramProps) {
  const name = manager?.name ?? managerId;

  return (
    <span
      aria-hidden="true"
      title={name}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-row border border-line bg-panel font-mono text-count uppercase text-ink-2 ${className}`}
    >
      {managerMonogram(managerId)}
    </span>
  );
}
