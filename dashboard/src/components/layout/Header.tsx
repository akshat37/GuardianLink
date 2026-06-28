import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Shield } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useSocketStore } from '../../store/socketStore';
import { cn } from '../../lib/utils';

export function Header() {
  const { logout, user } = useAuthStore();
  const { isConnected, isReconnecting } = useSocketStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white shadow-sm">
      {isReconnecting && (
        <div className="bg-amber-400 px-4 py-1 text-center text-xs font-medium text-amber-900">
          ⚡ Reconnecting to live updates...
        </div>
      )}
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/dashboard" className="flex items-center gap-2 font-bold text-danger">
          <Shield size={22} />
          GuardianLink
        </Link>

        <div className="flex items-center gap-3">
          <span
            className={cn(
              'flex items-center gap-1.5 text-xs font-medium',
              isConnected ? 'text-green-600' : 'text-gray-400'
            )}
          >
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                isConnected ? 'bg-green-500' : 'bg-gray-400'
              )}
            />
            {isConnected ? 'Live' : 'Disconnected'}
          </span>

          <span className="text-sm text-gray-600">{user?.name ?? user?.phone}</span>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-gray-500 hover:bg-gray-100 hover:text-danger transition-colors"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </header>
  );
}
