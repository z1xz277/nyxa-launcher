import { Clock3, FolderOpen, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GlassPanel } from './GlassPanel';

function formatLastLaunch(value: string | null): string {
  if (!value) {
    return 'Never';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Never';
  }
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function StatusBar() {
  const { appInfo, status, settings, openLogs } = useApp();
  const stateLabel =
    status.state === 'launching'
      ? 'Launching'
      : status.state === 'running'
        ? 'Running'
        : status.state === 'error'
          ? 'Error'
          : 'Ready';

  return (
    <GlassPanel className="status-bar">
      <div className="status-chips">
        <span className={`status-chip status-chip-${status.state}`}>
          <span className="status-dot" aria-hidden="true" />
          {stateLabel}
        </span>
        <span className="status-chip">
          <ShieldCheck size={13} strokeWidth={1.7} />
          Version {appInfo.version}
        </span>
        <span className="status-chip">
          <Clock3 size={13} strokeWidth={1.7} />
          Last launch {formatLastLaunch(settings.lastLaunchAt)}
        </span>
      </div>
      <button type="button" className="status-logs" onClick={() => void openLogs()}>
        <FolderOpen size={14} strokeWidth={1.7} />
        Open logs
      </button>
    </GlassPanel>
  );
}
