import { NavLink } from 'react-router-dom';
import { Map, Clock, Users, Smartphone, Settings } from 'lucide-react';
import { cn } from '../../lib/utils';

const navItems = [
  { to: '/dashboard', icon: Map, label: 'Dashboard' },
  { to: '/history', icon: Clock, label: 'SOS History' },
  { to: '/contacts', icon: Users, label: 'Contacts' },
  { to: '/rider', icon: Smartphone, label: 'Rider Sim' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function Sidebar() {
  return (
    <nav className="hidden w-16 flex-col items-center gap-1 border-r border-gray-200 bg-white py-4 md:flex">
      {navItems.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          title={label}
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center gap-0.5 rounded-xl p-2.5 text-xs transition-colors',
              isActive
                ? 'bg-red-50 text-danger'
                : 'text-gray-400 hover:bg-gray-50 hover:text-gray-700'
            )
          }
        >
          <Icon size={20} />
          <span className="text-[10px]">{label.split(' ')[0]}</span>
        </NavLink>
      ))}
    </nav>
  );
}
