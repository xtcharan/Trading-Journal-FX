'use client';

import { RefreshCw } from 'lucide-react';
import { useRefreshTrigger } from '@/lib/hooks/use-manual-refresh';

interface ManualRefreshButtonProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'secondary' | 'ghost';
  showText?: boolean;
}

export default function ManualRefreshButton({ 
  className = '',
  size = 'md',
  variant = 'secondary',
  showText = true
}: ManualRefreshButtonProps) {
  const { triggerRefresh } = useRefreshTrigger();

  const sizeClasses = {
    sm: 'px-2 py-1 text-sm',
    md: 'px-3 py-2',
    lg: 'px-4 py-3 text-lg'
  };

  const variantClasses = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700',
    secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300',
    ghost: 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
  };

  const iconSizes = {
    sm: 'h-3 w-3',
    md: 'h-4 w-4',
    lg: 'h-5 w-5'
  };

  return (
    <button
      onClick={triggerRefresh}
      className={`
        inline-flex items-center space-x-2 rounded-lg transition-colors
        ${sizeClasses[size]}
        ${variantClasses[variant]}
        ${className}
      `}
      title="Refresh MT5 data manually (Ctrl+R)"
    >
      <RefreshCw className={iconSizes[size]} />
      {showText && <span>Refresh</span>}
    </button>
  );
}
