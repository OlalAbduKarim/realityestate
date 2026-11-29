import { PropertyType, TransactionType } from '../types/property';

export interface SeoLandingConfig {
  path: string;
  slug: string;
  kind: 'district' | 'category';
  eyebrow: string;
  h1: string;
  seoTitle: string;
  seoDescription: string;
  intro: string;
  highlights: string[];
  filter: {
    district?: string;
    location?: string;
    transaction?: TransactionType | 'all';
    propertyType?: PropertyType | 'all';
  };
}

export const SEO_LANDING_PAGES: Record<string, SeoLandingConfig> = {
  '/properties/kampala': {
    path: '/properties/kampala',
    slug: 'kampala',
    kind: 'district',
    eyebrow: 'Kampala Metropolitan Real Estate',
    h1: 'Luxury Homes, Apartments & Land for Sale & Rent in Kampala',
    seoTitle: 'Properties for Sale & Rent in Kampala | TYGA ESTATES Uganda',
    seoDescription:
      'Browse verified houses, luxury apartments, commercial buildings, and titled land in Kololo, Naguru, Nakasero, Bugolobi, Muyenga, and Rubaga, Kampala.',
    intro:
      'Explore verified residential villas, executive apartments, commercial offices, and titled urban plots across Kampala’s prime neighborhoods including Kololo, Naguru, Nakasero, Muyenga, Bugolobi, Ntinda, and Rubaga. Every property inspected by our Rubaga Road verification desk.',
    highlights: [
      'Mailo & Freehold titles verified at Kampala Ministry Zonal Offices',
      'Diplomatic & executive residences in Kololo, Nakasero & Naguru',
      'Escorted physical walkthroughs coordinated from Rubaga Road'
    ],
    filter: {
      district: 'Kampala'
    }
  },
  '/properties/wakiso': {
    path: '/properties/wakiso',
    slug: 'wakiso',
    kind: 'district',
    eyebrow: 'Wakiso High-Growth Corridor',
    h1: 'Verified Homes & Titled Plots in Wakiso District',
    seoTitle: 'Homes & Land for Sale in Wakiso (Kira, Najjera, Lubowa) | TYGA ESTATES',
    seoDescription:
      'Find family homes, residential estates, and surveyed land plots in Kira, Najjera, Lubowa, Gayaza, and Nansana in Wakiso District with TYGA ESTATES.',
    intro:
      'Wakiso is Uganda’s fastest-appreciating residential belt, spanning Kira, Najjera, Kiwatule, Lubowa, Bulindo, and Seguku. Discover newly built family homes, gated community townhouses, and surveyed residential plots with verified beacons.',
    highlights: [
      'Family residences in Kira, Najjera, Lubowa & Bulindo',
      'Professional boundary opening & cadastral GPS surveys available',
      'Ideal for diaspora investors & growing families'
    ],
    filter: {
      district: 'Wakiso'
    }
  },
  '/properties/mukono': {
    path: '/properties/mukono',
    slug: 'mukono',
    kind: 'district',
    eyebrow: 'Mukono Residential & Industrial Belt',
    h1: 'Land, Acreage & Family Homes for Sale in Mukono',
    seoTitle: 'Land & Houses for Sale in Mukono | TYGA ESTATES Uganda',
    seoDescription:
      'Explore surveyed Mailo and Freehold land, residential bungalows, and commercial warehouse plots in Mukono, Seeta, and Namanve with TYGA ESTATES.',
    intro:
      'From residential estates in Seeta and Nantabulirwa to large industrial and agricultural acreage along the Kampala–Jinja corridor, Mukono delivers exceptional capital growth and generous plot sizes backed by full title due diligence.',
    highlights: [
      'Spacious residential plots in Seeta & Mukono Municipality',
      'Industrial & warehousing land near Kampala–Jinja Expressway',
      'Full land valuation & title processing services'
    ],
    filter: {
      district: 'Mukono'
    }
  },
  '/properties/entebbe': {
    path: '/properties/entebbe',
    slug: 'entebbe',
    kind: 'district',
    eyebrow: 'Lake Victoria & Airport Corridor',
    h1: 'Lakeside Homes, Villas & Land for Sale & Rent in Entebbe',
    seoTitle: 'Properties & Lakeside Homes in Entebbe | TYGA ESTATES Uganda',
    seoDescription:
      'Discover lakeside villas, furnished apartments, and titled plots in Entebbe, Bugonga, Kitooro, and Garuga with TYGA ESTATES.',
    intro:
      'Enjoy serene Lake Victoria breezes and effortless access to Entebbe International Airport. Browse verified lake-view villas, UN/NGO-grade furnished rentals, and pristine freehold plots along Bugonga, Kitooro, Akright, and Garuga.',
    highlights: [
      'Scenic Lake Victoria frontage & Bugonga diplomatic residences',
      'Furnished executive apartments for short & long-term stays',
      'End-to-end diaspora acquisition & legal conveyancing'
    ],
    filter: {
      location: 'Entebbe'
    }
  },
  '/land': {
    path: '/land',
    slug: 'land',
    kind: 'category',
    eyebrow: 'Surveyed & Titled Ugandan Land',
    h1: 'Verified Land & Titled Plots for Sale in Uganda',
    seoTitle: 'Land & Plots for Sale in Uganda (Mailo, Freehold, Leasehold) | TYGA ESTATES',
    seoDescription:
      'Buy verified Mailo, Freehold, and Leasehold land across Kampala, Wakiso, Mukono, and Entebbe. Full surveying, boundary opening, and title processing included.',
    intro:
      'Invest in land with complete legal peace of mind. Browse surveyed residential plots, commercial roadside parcels, and investment acreage across Uganda—backed by TYGA ESTATES land valuation, RTK boundary surveying, and Ministry title searches.',
    highlights: [
      'Clear Mailo, Freehold, Leasehold & Customary tenure disclosure',
      'Physical beacon verification & cadastral deed plan checks',
      'In-house title transfer, mutation & legal advocate support'
    ],
    filter: {
      propertyType: 'Land',
      transaction: 'buy'
    }
  },
  '/rentals': {
    path: '/rentals',
    slug: 'rentals',
    kind: 'category',
    eyebrow: 'Verified Residential & Commercial Rentals',
    h1: 'Luxury Apartments, Houses & Offices for Rent in Uganda',
    seoTitle: 'Houses, Apartments & Offices for Rent in Kampala & Entebbe | TYGA ESTATES',
    seoDescription:
      'Find verified houses, furnished apartments, and commercial office spaces for rent across Kampala, Kololo, Naguru, Najjera, and Entebbe.',
    intro:
      'Relocate seamlessly with verified residential homes, serviced executive apartments, and Grade-A office spaces in Kampala, Wakiso, and Entebbe. Need relocation help? Our Rubaga Road desk also arranges shifting transport and secure storage.',
    highlights: [
      'Monthly & annual rental options in UGX and USD',
      'Furnished diplomatic suites & spacious family compounds',
      'Optional shifting transportation & inventory storage support'
    ],
    filter: {
      transaction: 'rent'
    }
  }
};

export interface RealEstateGuideArticle {
  slug: string;
  category: string;
  title: string;
  readTime: string;
  publishedAt: string;
  excerpt: string;
  seoDescription: string;
  sections: Array<{
    heading: string;
    body: string;
  }>;
  keyChecklist: string[];
}

export const REAL_ESTATE_GUIDES: RealEstateGuideArticle[] = [
  {
    slug: 'understanding-uganda-land-titles-mailo-freehold-leasehold',
    category: 'Land Tenure & Titles',
    title: 'Understanding Mailo, Freehold, Leasehold & Customary Land Titles in Uganda',
    readTime: '6 min read',
    publishedAt: '2026-10-15',
    excerpt:
      'A practical guide for local and diaspora buyers on how Uganda’s four legal land tenure systems work and what due diligence to perform before paying a deposit.',
    seoDescription:
      'Complete guide to Mailo, Freehold, Leasehold, and Customary land tenure in Uganda, including Ministry Zonal Office searches and title transfers.',
    sections: [
      {
        heading: '1. Private Mailo Tenure',
        body:
          'Predominant across Kampala, Wakiso, Mukono, and Buganda, Private Mailo grants perpetual ownership with an official Certificate of Title. Buyers should always verify whether there are lawful or bona fide occupants (bibanja holders) and run an official search at the relevant Ministry Zonal Office (MZO).'
      },
      {
        heading: '2. Freehold & Leasehold Tenure',
        body:
          'Freehold confers unlimited ownership in perpetuity without time limits and is restricted to Ugandan citizens (or majority Ugandan-owned entities). Non-citizens and diaspora foreign corporations commonly acquire Leasehold titles—typically 49 or 99 years—which provide strong registered legal rights and mortgageability.'
      },
      {
        heading: '3. Essential Pre-Purchase Verification',
        body:
          'Never rely on a photocopy of a title alone. TYGA ESTATES conducts physical boundary opening with licensed surveyors, official MZO registry searches to rule out caveats or mortgages, and spousal/family consent verification before sale agreements are executed.'
      }
    ],
    keyChecklist: [
      'Conduct an official title search at the Ministry Zonal Office (MZO)',
      'Hire a licensed surveyor for boundary opening and deed plan matching',
      'Confirm seller identity, National ID, and spousal or administrator consent',
      'Use a professional real estate lawyer to draft and witness the sale agreement'
    ]
  },
  {
    slug: 'diaspora-guide-buying-property-in-kampala-uganda',
    category: 'Diaspora Investing',
    title: 'How Ugandans in the Diaspora Can Safely Buy Property in Kampala & Wakiso',
    readTime: '5 min read',
    publishedAt: '2026-10-28',
    excerpt:
      'Avoid informal middlemen and family misunderstandings: learn the step-by-step escrow, surveying, valuation, and legal framework for buying land or a home from abroad.',
    seoDescription:
      'Step-by-step guide for Ugandan diaspora buyers purchasing verified houses and titled land in Kampala, Wakiso, Entebbe, and Mukono safely.',
    sections: [
      {
        heading: '1. Independent Valuation Before Commitment',
        body:
          'Prices quoted informally to diaspora buyers can differ sharply from true neighborhood comparables. Start with a certified market valuation so you know the exact fair value per decimal or per square meter in Kololo, Kira, Najjera, Lubowa, or Entebbe.'
      },
      {
        heading: '2. Video Inspections & Verified GPS Coordinates',
        body:
          'Every TYGA ESTATES verified listing carries audited GPS coordinates, current site photography, and physical inspection confirmation. Our Rubaga Road team conducts live video walkthroughs with you on site while verifying beacons with a surveyor.'
      },
      {
        heading: '3. Power of Attorney & Advocate Escrow',
        body:
          'Register a properly notarized Power of Attorney or execute agreements directly through licensed Ugandan advocates so funds are released strictly against executed transfer forms, consent stamps, and duplicate certificate handover.'
      }
    ],
    keyChecklist: [
      'Compare asking prices in both UGX and USD with certified valuation benchmarks',
      'Request live on-site GPS verification & boundary report before depositing',
      'Channel payments through verifiable bank transfers referenced to the property Block & Plot',
      'Track title mutation and transfer directly through your appointed lawyer'
    ]
  },
  {
    slug: 'getting-papers-of-administration-and-wills-uganda',
    category: 'Succession & Legal',
    title: 'Getting Papers of Administration & Protecting Family Property with a Valid Will',
    readTime: '7 min read',
    publishedAt: '2026-11-04',
    excerpt:
      'How families can lawfully transfer or sell inherited land in Uganda through getting papers of administration, Administrator General clearances, and proper will drafting.',
    seoDescription:
      'Guide to getting papers of administration, letters of administration, and making valid wills for Ugandan property and land succession.',
    sections: [
      {
        heading: 'Why Papers of Administration Matter Before Any Property Sale',
        body:
          'Under Ugandan succession law, no relative or beneficiary can lawfully sell or transfer land registered in the name of a deceased owner without first getting papers of administration (Letters of Administration or Grant of Probate) issued by a competent Court.'
      },
      {
        heading: 'Step-by-Step Process in Uganda',
        body:
          'The process involves convening and minuting a recognized family meeting, obtaining a Certificate of No Objection from the Administrator General (where required), filing the court petition, publishing the statutory 14-day Uganda Gazette notice, and registering the grant on the Certificate of Title.'
      },
      {
        heading: 'Preventing Disputes by Making a Will',
        body:
          'Drafting a clear, legally witnessed Will while living prevents lengthy court delays and protects spouses and children. Our Rubaga Road legal desk works alongside professional lawyers to draft, witness, and securely guide both Wills and estate administration petitions.'
      }
    ],
    keyChecklist: [
      'Obtain the official death certificate and convene a documented family meeting',
      'Clear with the Administrator General where applicable',
      'Engage professional lawyers for court petitioning and gazetting',
      'Register the Letters of Administration onto the land title before transfer'
    ]
  },
  {
    slug: 'land-surveying-and-property-valuation-before-building',
    category: 'Construction & Surveying',
    title: 'Land Surveying, Boundary Opening & Property Valuation Before Building in Uganda',
    readTime: '5 min read',
    publishedAt: '2026-11-14',
    excerpt:
      'Why boundary opening, contour surveys, and professional valuation save homeowners millions of shillings in boundary disputes and foundation costs.',
    seoDescription:
      'Learn why boundary opening, RTK land surveying, and certified valuation are critical before buying land or starting house construction in Uganda.',
    sections: [
      {
        heading: '1. Boundary Opening Eliminates Encroachment Risk',
        body:
          'Many urban plots look larger on the ground than on the official deed plan. Before erecting a perimeter wall or excavating a foundation, a licensed surveyor uses RTK GPS and cadastral printouts to confirm exact corner markstones.'
      },
      {
        heading: '2. Topographic Surveys & Architectural Approvals',
        body:
          'A topographic contour survey helps architects and civil engineers design proper storm-water drainage, retaining walls, and septic positioning—essential in hilly Kampala suburbs like Muyenga, Naguru, and Rubaga.'
      },
      {
        heading: '3. Mortgage & Construction Valuation',
        body:
          'Whether applying for a bank construction facility or insuring a finished residence, certified valuation reports provide bank-accepted collateral figures and realistic Bills of Quantities (BOQ) guidance.'
      }
    ],
    keyChecklist: [
      'Order a boundary opening survey before signing final completion cheques',
      'Verify markstones physically with neighboring plot owners present',
      'Commission soil/topographic checks prior to architectural plan submission',
      'Keep updated valuation schedules for bank financing or estate planning'
    ]
  }
];
