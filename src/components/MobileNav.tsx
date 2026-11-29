import React from 'react';
import { useApp } from '../context/AppContext';
import { Home, Search, Heart, UserCheck, Shield, Phone, BookOpen } from 'lucide-react';

export const MobileNav: React.FC = () => {
  const { currentPath, navigateTo, currentUser, openAuthModal, savedPropertyIds } = useApp();

  const isBrowseActive =
    currentPath === '/search' ||
    currentPath === '/properties' ||
    currentPath.startsWith('/properties/') ||
    currentPath === '/land' ||
    currentPath === '/rentals';

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#0B0B0C]/95 backdrop-blur-md border-t border-stone-200 dark:border-stone-800 py-1.5 px-2 shadow-lg transition-colors"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        <button
          onClick={() => navigateTo('/')}
          className={`flex flex-col items-center justify-center py-1 px-2 min-w-[52px] transition-colors ${
            currentPath === '/' ? 'text-[#0B0B0C] dark:text-white font-bold' : 'text-stone-500 dark:text-stone-400'
          }`}
        >
          <Home className={`w-5 h-5 mb-0.5 ${currentPath === '/' ? 'text-[#D4AF37]' : ''}`} />
          <span className="text-[10px]">Home</span>
        </button>

        <button
          onClick={() => navigateTo('/properties')}
          className={`flex flex-col items-center justify-center py-1 px-2 min-w-[52px] transition-colors ${
            isBrowseActive ? 'text-[#0B0B0C] dark:text-white font-bold' : 'text-stone-500 dark:text-stone-400'
          }`}
        >
          <Search className={`w-5 h-5 mb-0.5 ${isBrowseActive ? 'text-[#D4AF37]' : ''}`} />
          <span className="text-[10px]">Explore</span>
        </button>

        <button
          onClick={() => navigateTo('/guides')}
          className={`flex flex-col items-center justify-center py-1 px-2 min-w-[52px] transition-colors ${
            currentPath.startsWith('/guides') ? 'text-[#0B0B0C] dark:text-white font-bold' : 'text-stone-500 dark:text-stone-400'
          }`}
        >
          <BookOpen className={`w-5 h-5 mb-0.5 ${currentPath.startsWith('/guides') ? 'text-[#D4AF37]' : ''}`} />
          <span className="text-[10px]">Guides</span>
        </button>

        <button
          onClick={() => navigateTo('/dashboard')}
          className={`flex flex-col items-center justify-center py-1 px-2 min-w-[52px] relative transition-colors ${
            currentPath === '/dashboard' ? 'text-[#0B0B0C] dark:text-white font-bold' : 'text-stone-500 dark:text-stone-400'
          }`}
        >
          <div className="relative">
            <Heart className={`w-5 h-5 mb-0.5 ${currentPath === '/dashboard' ? 'text-[#D4AF37]' : ''}`} />
            {savedPropertyIds.length > 0 && (
              <span className="absolute -top-1 -right-2 bg-[#D4AF37] text-[#0B0B0C] text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center tabular-nums">
                {savedPropertyIds.length}
              </span>
            )}
          </div>
          <span className="text-[10px]">Saved</span>
        </button>

        <button
          onClick={() => navigateTo('/contact')}
          className={`flex flex-col items-center justify-center py-1 px-2 min-w-[52px] transition-colors ${
            currentPath === '/contact' ? 'text-[#0B0B0C] dark:text-white font-bold' : 'text-stone-500 dark:text-stone-400'
          }`}
        >
          <Phone className={`w-5 h-5 mb-0.5 ${currentPath === '/contact' ? 'text-[#D4AF37]' : ''}`} />
          <span className="text-[10px]">Contact</span>
        </button>

        {currentUser?.role === 'admin' ? (
          <button
            onClick={() => navigateTo('/admin')}
            className={`flex flex-col items-center justify-center py-1 px-2 min-w-[52px] transition-colors ${
              currentPath === '/admin' ? 'text-[#D4AF37] font-bold' : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            <Shield className={`w-5 h-5 mb-0.5 ${currentPath === '/admin' ? 'text-[#D4AF37]' : ''}`} />
            <span className="text-[10px]">Admin</span>
          </button>
        ) : (
          <button
            onClick={() => {
              if (currentUser) {
                navigateTo('/dashboard');
              } else {
                openAuthModal('Sign in or register your account to continue.');
              }
            }}
            className="flex flex-col items-center justify-center py-1 px-2 min-w-[52px] text-stone-500 dark:text-stone-400 transition-colors"
          >
            <UserCheck className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">{currentUser ? 'Account' : 'Sign In'}</span>
          </button>
        )}
      </div>
    </nav>
  );
};
