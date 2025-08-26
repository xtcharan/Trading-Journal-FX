'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  BarChart3,
  BookOpen,
  PieChart,
  Calculator,
  Menu,
  X,
  TrendingUp,
  Plus,
  Wifi,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Daily Stats', href: '/daily-stats', icon: BarChart3 },
  { name: 'Trade Log', href: '/trade-log', icon: BookOpen },
  { name: 'Reports', href: '/reports', icon: PieChart },
  { name: 'Calculator', href: '/calculator', icon: Calculator },
  { name: 'MT5 Integration', href: '/mt5-integration', icon: Wifi },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  return (
    <>
      {/* Mobile backdrop */}
      {!collapsed && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setCollapsed(true)} />
        </div>
      )}

      {/* Sidebar */}
      <motion.div
        initial={false}
        animate={{ width: collapsed ? 80 : 280 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col bg-gradient-to-b from-purple-900 to-purple-800 shadow-xl',
          'lg:relative lg:translate-x-0',
          collapsed ? 'w-20' : 'w-70'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4">
          <motion.div
            initial={false}
            animate={{ opacity: collapsed ? 0 : 1 }}
            transition={{ duration: 0.2 }}
            className="flex items-center space-x-3"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
            {!collapsed && (
              <span className="text-xl font-bold text-white">TradeZella</span>
            )}
          </motion.div>
          
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white transition-colors"
          >
            {collapsed ? <Menu className="h-5 w-5" /> : <X className="h-5 w-5" />}
          </button>
        </div>

        {/* Add Trade Button */}
        <div className="px-4 pb-4">
          <Link
            href="/trade-log?new=true"
            className={cn(
              'flex items-center justify-center w-full py-3 px-4 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-all duration-200 font-medium',
              collapsed ? 'px-2' : 'px-4'
            )}
          >
            <Plus className="h-5 w-5" />
            {!collapsed && <span className="ml-2">Add Trade</span>}
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-2 px-4">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'sidebar-item',
                  isActive && 'active',
                  collapsed ? 'justify-center px-2' : 'justify-start px-4'
                )}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {!collapsed && (
                  <motion.span
                    initial={false}
                    animate={{ opacity: collapsed ? 0 : 1 }}
                    transition={{ duration: 0.2 }}
                    className="ml-3"
                  >
                    {item.name}
                  </motion.span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4">
          <div className={cn(
            'rounded-lg bg-white/10 p-3',
            collapsed ? 'text-center' : ''
          )}>
            {!collapsed ? (
              <div>
                <p className="text-sm font-medium text-white">Gold Trader Pro</p>
                <p className="text-xs text-white/70">Track your XAUUSD trades</p>
              </div>
            ) : (
              <div className="text-center">
                <div className="h-6 w-6 mx-auto bg-yellow-400 rounded-full flex items-center justify-center">
                  <span className="text-xs font-bold text-yellow-900">AU</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </>
  );
}