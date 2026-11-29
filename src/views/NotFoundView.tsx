import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { applySeoMetadata } from '../utils/seo';
import { Building2, Search, Home, LandPlot, Compass } from 'lucide-react';

interface NotFoundViewProps {
  title?: string;
  message?: string;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({
  title = 'Property Not Found',
  message = 'The property listing or page you requested could not be found, may have been sold, or its URL changed.'
}) => {
  const { navigateTo } = useApp();

  useEffect(() => {
    applySeoMetadata({
      title: `${title} | TYGA ESTATES`,
      description: message,
      canonicalPath:
        typeof window !== 'undefined' ? window.location.pathname || '/' : '/',
      noIndex: true
    });
  }, [title, message]);

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 bg-white dark:bg-[#0B0B0C] transition-colors">
      <div className="max-w-xl w-full rounded-3xl bg-white dark:bg-[#111215] border border-stone-200 dark:border-[#D4AF37]/30 p-8 sm:p-12 shadow-2xl text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B0B0C] text-[#D4AF37] border border-[#D4AF37]/40 text-xs font-semibold uppercase tracking-widest mb-6">
          <Building2 className="w-3.5 h-3.5" />
          <span>TYGA ESTATES • 404</span>
        </div>

        <div className="text-5xl sm:text-6xl font-serif font-bold text-[#D4AF37] tracking-wider mb-3">
          404
        </div>

        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#0B0B0C] dark:text-white mb-3">
          {title}
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-300 max-w-md mx-auto leading-relaxed mb-8">
          {message}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-8">
          <button
            type="button"
            onClick={() => navigateTo('/properties')}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-md cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Browse All Properties</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo('/')}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#0B0B0C] dark:bg-stone-800 hover:bg-stone-900 dark:hover:bg-stone-700 text-white border border-stone-800 dark:border-stone-700 font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#D4AF37]" />
            <span>Return Home</span>
          </button>
        </div>

        <div className="pt-6 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => navigateTo('/properties/kampala')}
            className="px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-stone-900 hover:border-[#D4AF37] border border-transparent text-stone-700 dark:text-stone-300 font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#D4AF37]" />
            Kampala Homes
          </button>
          <button
            type="button"
            onClick={() => navigateTo('/land')}
            className="px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-stone-900 hover:border-[#D4AF37] border border-transparent text-stone-700 dark:text-stone-300 font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <LandPlot className="w-3.5 h-3.5 text-[#D4AF37]" />
            Titled Land
          </button>
          <button
            type="button"
            onClick={() => navigateTo('/rentals')}
            className="px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-stone-900 hover:border-[#D4AF37] border border-transparent text-stone-700 dark:text-stone-300 font-medium flex items-center gap-1.5 cursor-pointer"
          >
            Rentals
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFoundView;
