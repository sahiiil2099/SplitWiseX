import { Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../ui/Avatar';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Topbar({ onMenuClick }) {
  const { user } = useAuth();

  return (
    <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-4 sm:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="text-ink-soft lg:hidden"
          aria-label="Open menu"
        >
          <Menu size={22} />
        </button>
        <p className="text-sm text-ink-soft">
          {greeting()}, <span className="font-medium text-ink">{user?.name?.split(' ')[0]}</span>
        </p>
      </div>
      <Avatar name={user?.name || ''} size={34} />
    </header>
  );
}
