import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center p-4">
      <Shield size={48} className="text-gray-300" />
      <h1 className="text-4xl font-bold text-gray-800">404</h1>
      <p className="text-gray-500">This page doesn't exist.</p>
      <Link
        to="/dashboard"
        className="rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white hover:bg-danger-dark transition-colors"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}
