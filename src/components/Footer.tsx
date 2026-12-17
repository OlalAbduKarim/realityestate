import React from 'react';
import { useApp } from '../context/AppContext';
import { MapPin, Phone, Mail } from 'lucide-react';

export const Footer: React.FC = () => {
  const { navigateTo, currentUser } = useApp();

  return (
    <footer className="bg-[#0B0B0C] text-stone-400 border-t border-stone-800 pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/assets/logo.svg"
                alt="TYGA ESTATES Logo"
                className="w-9 h-9 rounded-xl object-contain bg-[#0B0B0C] border border-[#D4AF37]/40"
              />
              <span className="font-serif font-bold text-xl tracking-wider text-white">
                TYGA <span className="text-[#D4AF37]">ESTATES</span>
              </span>
            </div>
            <p className="text-sm text-stone-400 max-w-sm leading-relaxed">
              Uganda&apos;s premier digital real estate marketplace. Connecting discerning buyers, tenants, and diaspora investors with verified homes, luxury apartments, and titled land across Kampala, Wakiso, Mukono, and Entebbe.
            </p>
            <div className="pt-2 space-y-2.5 text-xs text-stone-300">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>Rubaga Road, Kampala, Uganda</span>
              </div>
              <div className="flex items-start gap-2">
                <Phone className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p>
                    <span className="text-red-400 font-semibold">Airtel:</span>{' '}
                    <a href="tel:+256759705328" className="hover:underline font-mono">
                      +256 759 705 328
                    </a>{' '}
                    <span className="text-stone-500">· Alt:</span>{' '}
                    <a href="tel:+256750529936" className="hover:underline font-mono">
                      +256 750 529 936
                    </a>{' '}
                    <span className="text-stone-400">(Calls &amp; WhatsApp)</span>
                  </p>
                  <p>
                    <span className="text-[#D4AF37] font-semibold">MTN:</span>{' '}
                    <a href="tel:+256764384080" className="hover:underline font-mono">
                      +256 764 384 080
                    </a>{' '}
                    <span className="text-stone-500">· Alt:</span>{' '}
                    <a href="tel:+256775424746" className="hover:underline font-mono">
                      +256 775 424 746
                    </a>{' '}
                    <span className="text-stone-400">(Calls &amp; WhatsApp)</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>info@tygaestates.ug</span>
              </div>
            </div>
          </div>

          {/* Indexable District & Category Landing Pages */}
          <div>
            <h4 className="text-white font-serif font-semibold text-sm mb-4">
              Explore Uganda
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  onClick={() => navigateTo('/properties/kampala')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  Properties in Kampala
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/properties/wakiso')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  Properties in Wakiso
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/properties/mukono')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  Properties in Mukono
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/properties/entebbe')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  Properties in Entebbe
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/land')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  Titled Land for Sale
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/rentals')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  Homes &amp; Apartments for Rent
                </button>
              </li>
            </ul>
          </div>

          {/* Specialized Services (Rubaga Road Desk) */}
          <div>
            <h4 className="text-white font-serif font-semibold text-sm mb-4">
              Our Services
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  onClick={() => navigateTo('/contact')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  <span className="text-[#D4AF37] font-mono mr-1">1.</span> Land &amp; Property Valuation
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/contact')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  <span className="text-[#D4AF37] font-mono mr-1">2.</span> Professional Land Surveying
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/contact')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  <span className="text-[#D4AF37] font-mono mr-1">3.</span> Getting papers of administration
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/contact')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  <span className="text-[#D4AF37] font-mono mr-1">4.</span> Making Wills &amp; Succession
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/contact')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  <span className="text-[#D4AF37] font-mono mr-1">5.</span> Processing Land Titles
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/contact')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  <span className="text-[#D4AF37] font-mono mr-1">6.</span> House Construction
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/contact')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  <span className="text-[#D4AF37] font-mono mr-1">7.</span> Shifting &amp; Transportation
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/contact')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  <span className="text-[#D4AF37] font-mono mr-1">8.</span> Inventory &amp; Storage
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/contact')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  <span className="text-[#D4AF37] font-mono mr-1">9.</span> Renovations &amp; Interiors
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/contact')}
                  className="hover:text-[#D4AF37] transition-colors text-left cursor-pointer"
                >
                  <span className="text-[#D4AF37] font-mono mr-1">10.</span> Legal Services (Professional Lawyers)
                </button>
              </li>
            </ul>
          </div>

          {/* Platform & Guides */}
          <div>
            <h4 className="text-white font-serif font-semibold text-sm mb-4">
              Resources
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  onClick={() => navigateTo('/properties')}
                  className="hover:text-[#D4AF37] transition-colors cursor-pointer"
                >
                  Browse All Properties
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/guides')}
                  className="hover:text-[#D4AF37] transition-colors cursor-pointer"
                >
                  Real Estate Guides
                </button>
              </li>
              {currentUser?.role === 'admin' && (
                <li>
                  <button
                    onClick={() => navigateTo('/list-property')}
                    className="hover:text-[#D4AF37] transition-colors cursor-pointer"
                  >
                    List Your Property
                  </button>
                </li>
              )}
              <li>
                <button
                  onClick={() => navigateTo('/dashboard')}
                  className="hover:text-[#D4AF37] transition-colors cursor-pointer"
                >
                  Saved Properties &amp; Viewings
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo('/contact')}
                  className="hover:text-[#D4AF37] text-[#D4AF37] font-medium transition-colors cursor-pointer"
                >
                  Contact TYGA ESTATES
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-stone-800/80 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500 gap-4">
          <p>© {new Date().getFullYear()} TYGA ESTATES Uganda Ltd. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="/sitemap.xml" className="hover:text-[#D4AF37] transition-colors">
              Sitemap
            </a>
            <button
              onClick={() => navigateTo('/guides')}
              className="hover:text-[#D4AF37] transition-colors cursor-pointer"
            >
              Land Tenure Advisory
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
