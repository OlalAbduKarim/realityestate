import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { REAL_ESTATE_GUIDES } from '../data/seoLandingData';
import { applySeoMetadata, SITE_URL } from '../utils/seo';
import { TYGA_ESTATES_CONFIG, getTygaEstatesWhatsAppUrl } from '../config/company';
import {
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Clock,
  CheckCircle2,
  MessageSquare,
  ShieldCheck,
  MapPin
} from 'lucide-react';

interface GuidesViewProps {
  slug?: string;
}

export const GuidesView: React.FC<GuidesViewProps> = ({ slug }) => {
  const { navigateTo } = useApp();

  const selectedGuide = slug
    ? REAL_ESTATE_GUIDES.find((g) => g.slug === slug) || null
    : null;

  useEffect(() => {
    if (selectedGuide) {
      applySeoMetadata({
        title: `${selectedGuide.title} | TYGA ESTATES Guides`,
        description: selectedGuide.seoDescription,
        canonicalPath: `/guides/${selectedGuide.slug}`,
        type: 'article',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: selectedGuide.title,
          description: selectedGuide.seoDescription,
          datePublished: selectedGuide.publishedAt,
          author: {
            '@type': 'Organization',
            name: 'TYGA ESTATES'
          },
          publisher: {
            '@type': 'Organization',
            name: 'TYGA ESTATES',
            logo: {
              '@type': 'ImageObject',
              url: `${SITE_URL}/assets/logo.svg`
            }
          }
        }
      });
    } else {
      applySeoMetadata({
        title: 'Uganda Real Estate & Land Title Guides | TYGA ESTATES',
        description:
          'Authoritative guides on Ugandan Mailo, Freehold & Leasehold land titles, diaspora property buying, getting papers of administration, and land surveying.',
        canonicalPath: '/guides',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'TYGA ESTATES Real Estate Guides',
          url: `${SITE_URL}/guides`
        }
      });
    }
  }, [selectedGuide]);

  if (selectedGuide) {
    const whatsappHref = getTygaEstatesWhatsAppUrl(
      TYGA_ESTATES_CONFIG.contacts.airtel.whatsappNumber,
      `Hello TYGA ESTATES (Rubaga Road Office), I just read your guide "${selectedGuide.title}" and would like professional advice.`
    );

    return (
      <div className="min-h-screen bg-white dark:bg-[#0B0B0C] pb-20 transition-colors">
        <div className="bg-[#0B0B0C] text-white border-b border-stone-800 py-14">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
            <button
              type="button"
              onClick={() => navigateTo('/guides')}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#D4AF37] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Real Estate Guides</span>
            </button>

            <div className="flex flex-wrap items-center gap-3 text-xs text-stone-300">
              <span className="px-2.5 py-1 rounded-md bg-stone-900 border border-[#D4AF37]/40 text-[#D4AF37] font-semibold">
                {selectedGuide.category}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                {selectedGuide.readTime}
              </span>
              <span>Published {selectedGuide.publishedAt}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-serif font-bold text-white leading-tight">
              {selectedGuide.title}
            </h1>
            <p className="text-stone-300 text-sm sm:text-base leading-relaxed">
              {selectedGuide.excerpt}
            </p>
          </div>
        </div>

        <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
          <div className="space-y-8">
            {selectedGuide.sections.map((section, idx) => (
              <section
                key={idx}
                className="p-6 sm:p-8 rounded-2xl bg-stone-50/70 dark:bg-[#111215] border border-stone-200 dark:border-stone-800 space-y-3"
              >
                <h2 className="text-xl font-serif font-bold text-[#0B0B0C] dark:text-white">
                  {section.heading}
                </h2>
                <p className="text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed">
                  {section.body}
                </p>
              </section>
            ))}
          </div>

          {/* Action Checklist */}
          <div className="p-6 sm:p-8 rounded-2xl bg-[#0B0B0C] text-white border border-[#D4AF37]/40 space-y-4">
            <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>TYGA ESTATES Verification Checklist</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {selectedGuide.keyChecklist.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-stone-200 bg-stone-900/80 border border-stone-800 rounded-xl p-3.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold text-xs transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Consult Rubaga Road Desk on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => navigateTo('/properties')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white border border-stone-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                <span>Browse Verified Listings</span>
                <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
              </button>
            </div>
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0B0C] pb-20 transition-colors">
      <section className="bg-[#0B0B0C] text-white border-b border-stone-800 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-stone-900 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-semibold uppercase tracking-widest mb-4">
            <BookOpen className="w-3.5 h-3.5" />
            <span>TYGA ESTATES Knowledge Desk</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-white tracking-tight">
            Uganda Real Estate &amp; Land Advisory Guides
          </h1>
          <p className="text-stone-300 text-sm sm:text-base mt-3 leading-relaxed">
            Practical legal, surveying, valuation, and investment briefings prepared with our Rubaga Road property specialists to help local and diaspora buyers acquire Ugandan real estate safely.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {REAL_ESTATE_GUIDES.map((guide) => (
            <article
              key={guide.slug}
              onClick={() => navigateTo(`/guides/${guide.slug}`)}
              className="group p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#111215] border border-stone-200 dark:border-stone-800 hover:border-[#D4AF37] transition-all cursor-pointer flex flex-col justify-between shadow-sm hover:shadow-xl"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs mb-4">
                  <span className="px-2.5 py-1 rounded-md bg-[#0B0B0C] text-[#D4AF37] border border-[#D4AF37]/30 font-semibold">
                    {guide.category}
                  </span>
                  <span className="text-stone-500 dark:text-stone-400 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {guide.readTime}
                  </span>
                </div>

                <h2 className="text-xl font-serif font-bold text-[#0B0B0C] dark:text-white group-hover:text-[#B89124] dark:group-hover:text-[#D4AF37] transition-colors leading-snug mb-3">
                  {guide.title}
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed mb-6">
                  {guide.excerpt}
                </p>
              </div>

              <div className="pt-4 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs font-bold text-[#0B0B0C] dark:text-[#D4AF37]">
                <span>Read Full Guide</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </article>
          ))}
        </div>

        {/* District Portals Strip */}
        <div className="mt-14 p-6 sm:p-8 rounded-2xl bg-[#0B0B0C] text-white border border-stone-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
              <MapPin className="w-3.5 h-3.5" />
              <span>Ready to Explore Verified Properties?</span>
            </div>
            <h2 className="text-xl font-serif font-bold">
              Browse Titled Land &amp; Luxury Homes Across Uganda
            </h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => navigateTo('/properties/kampala')}
              className="px-4 py-2.5 rounded-xl bg-stone-900 hover:border-[#D4AF37] border border-stone-700 text-xs font-semibold cursor-pointer"
            >
              Kampala
            </button>
            <button
              type="button"
              onClick={() => navigateTo('/properties/wakiso')}
              className="px-4 py-2.5 rounded-xl bg-stone-900 hover:border-[#D4AF37] border border-stone-700 text-xs font-semibold cursor-pointer"
            >
              Wakiso
            </button>
            <button
              type="button"
              onClick={() => navigateTo('/land')}
              className="px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] text-xs font-bold cursor-pointer"
            >
              Browse Titled Land →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default GuidesView;
