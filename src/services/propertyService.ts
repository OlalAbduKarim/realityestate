import {
  CreatePropertyInput,
  IPropertyService,
  PropertyImageRow,
  PropertyOperationDiagnostics,
  PropertyQueryFilters,
  ServiceError,
  ServiceErrorCode,
  UpdatePropertyInput,
  UpdatePropertyVerificationInput
} from '../types/api';
import {
  AdvertiserType,
  CurrencyCode,
  LandTenure,
  ListingStatus,
  PersistedPropertyImage,
  PricePeriod,
  Property,
  PropertyAdvertiser,
  PropertyAvailability,
  PropertyType,
  TransactionType,
  User,
  UserRole,
  VerificationStatus
} from '../types/property';
import {
  generateUuid,
  getRequiredSupabaseClient,
  PROPERTY_IMAGES_BUCKET
} from '../lib/supabase';
import {
  filterPermanentImageUrls,
  mapRowToPersistedImage,
  MAX_PROPERTY_IMAGES_COUNT,
  storageService
} from './storageService';

const PROPERTY_RELATIONAL_SELECT =
  '*, property_images(*), property_verifications(*), advertiser:profiles!properties_advertiser_id_fkey(*)';

interface EmbeddedPropertyMeta {
  __re_meta_v1: true;
  images?: string[];
  advertiser?: Partial<PropertyAdvertiser>;
  realFloorPlanUrl?: string | null;
}

function encodeEmbeddedPropertyMeta(params: {
  images: string[];
  advertiser?: Partial<PropertyAdvertiser>;
  realFloorPlanUrl?: string | null;
}): string {
  const payload: EmbeddedPropertyMeta = {
    __re_meta_v1: true,
    images: filterPermanentImageUrls(params.images).slice(0, MAX_PROPERTY_IMAGES_COUNT),
    advertiser: params.advertiser
      ? {
          name: params.advertiser.name,
          type: params.advertiser.type,
          phone: params.advertiser.phone,
          whatsapp: params.advertiser.whatsapp,
          email: params.advertiser.email,
          agencyName: params.advertiser.agencyName
        }
      : undefined,
    realFloorPlanUrl: params.realFloorPlanUrl || null
  };
  return JSON.stringify(payload);
}

function decodeEmbeddedPropertyMeta(rawFloorPlanField: unknown): {
  images: string[];
  advertiser?: Partial<PropertyAdvertiser>;
  realFloorPlanUrl?: string;
} {
  if (!rawFloorPlanField || typeof rawFloorPlanField !== 'string') {
    return { images: [] };
  }
  const trimmed = rawFloorPlanField.trim();
  if (!trimmed.startsWith('{')) {
    return {
      images: [],
      realFloorPlanUrl: trimmed || undefined
    };
  }
  try {
    const parsed = JSON.parse(trimmed) as Partial<EmbeddedPropertyMeta>;
    if (parsed && parsed.__re_meta_v1 === true) {
      return {
        images: filterPermanentImageUrls(Array.isArray(parsed.images) ? parsed.images : []),
        advertiser: parsed.advertiser,
        realFloorPlanUrl: parsed.realFloorPlanUrl || undefined
      };
    }
  } catch {
    // Plain floor plan URL string
  }
  return {
    images: [],
    realFloorPlanUrl: trimmed || undefined
  };
}

function generateSlug(title: string, location: string): string {
  const base = `${title}-${location}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = Math.random().toString(36).substring(2, 7);
  return `${base || 'uganda-property'}-${suffix}`;
}

interface SupabaseErrorContext {
  operation: string;
  propertyInserted?: boolean;
  imageUploadSucceeded?: boolean;
  imageMetadataInserted?: boolean;
}

function mapSupabaseError(
  err: unknown,
  fallbackMessage: string,
  context: SupabaseErrorContext = { operation: 'properties' }
): ServiceError {
  if (err instanceof ServiceError) {
    return err;
  }

  const obj = err && typeof err === 'object' ? (err as Record<string, unknown>) : {};
  const rawCode = obj.code ? String(obj.code) : undefined;
  const rawMsg =
    'message' in obj
      ? String(obj.message || '')
      : err instanceof Error
      ? err.message
      : '';
  const rawDetails = obj.details ? String(obj.details) : undefined;
  const rawHint = obj.hint ? String(obj.hint) : undefined;
  const rawStatus = obj.status ?? obj.statusCode;
  const httpStatus =
    typeof rawStatus === 'number'
      ? rawStatus
      : typeof rawStatus === 'string' && /^\d+$/.test(rawStatus)
      ? Number(rawStatus)
      : undefined;

  const diagnostics: PropertyOperationDiagnostics = {
    operation: context.operation,
    supabaseCode: rawCode,
    supabaseMessage: rawMsg || undefined,
    supabaseDetails: rawDetails,
    supabaseHint: rawHint,
    httpStatus,
    propertyInserted: context.propertyInserted,
    imageUploadSucceeded: context.imageUploadSucceeded,
    imageMetadataInserted: context.imageMetadataInserted
  };

  console.error('[TygaEstates Diagnostics]', diagnostics);

  const lower = rawMsg.toLowerCase();

  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('load failed')
  ) {
    return new ServiceError(
      'TYGA ESTATES could not connect to the server. Please check your internet connection and try again.',
      'NETWORK_ERROR',
      503,
      undefined,
      diagnostics
    );
  }

  if (
    rawCode === 'PGRST301' ||
    rawCode === 'PGRST303' ||
    lower.includes('jwt expired') ||
    lower.includes('invalid jwt') ||
    httpStatus === 401
  ) {
    return new ServiceError(
      'Your sign-in session has expired. Please sign in again and retry saving your property.',
      'SESSION_EXPIRED',
      401,
      undefined,
      diagnostics
    );
  }

  if (
    rawCode === '42501' ||
    lower.includes('row-level security') ||
    lower.includes('permission denied')
  ) {
    return new ServiceError(
      'Database permission restriction encountered (code 42501). Ensure your account is signed in and confirmed, and that Supabase RLS policies permit this operation.',
      'FORBIDDEN',
      403,
      undefined,
      diagnostics
    );
  }

  if (rawCode === '23503') {
    return new ServiceError(
      'Account profile or reference check failed while saving this property (code 23503). Please refresh your session and try again.',
      'VALIDATION_ERROR',
      400,
      undefined,
      diagnostics
    );
  }

  if (rawCode === '23505') {
    return new ServiceError(
      'A listing with a conflicting identifier already exists (code 23505). Please try submitting again.',
      'CONFLICT',
      409,
      undefined,
      diagnostics
    );
  }

  if (rawCode === '23502' || rawCode === '23514' || rawCode === '22P02') {
    return new ServiceError(
      `Some property fields were rejected by database validation (code ${rawCode}): ${rawMsg || 'check required values.'}`,
      'VALIDATION_ERROR',
      400,
      undefined,
      diagnostics
    );
  }

  if (rawCode === '57014' || httpStatus === 413 || lower.includes('payload too large')) {
    return new ServiceError(
      'The property submission timed out or exceeded the request size limit. Please check your image sizes and try again.',
      'UNKNOWN_ERROR',
      httpStatus ?? 408,
      undefined,
      diagnostics
    );
  }

  const refSuffix = rawCode ? ` (Code: ${rawCode})` : '';
  const mappedCode: ServiceErrorCode = 'UNKNOWN_ERROR';
  return new ServiceError(
    `${fallbackMessage}${refSuffix}`,
    mappedCode,
    httpStatus ?? 500,
    undefined,
    diagnostics
  );
}

/**
 * Maps a Supabase `properties` row (with embedded `property_images`, `property_verifications`,
 * and `advertiser` profile) into the domain `Property` object.
 * Supports up to 4 images per listing (index 0 = Main Display Image, indices 1..3 = Detail/Contact Images).
 */
function mapSupabaseRowToProperty(row: Record<string, unknown>): Property {
  const propertyId = String(row.id || '');
  const embeddedMeta = decodeEmbeddedPropertyMeta(row.floor_plan_url);

  // 1. Map persisted property images ordered by sort_order / display_order
  const rawImageRows = Array.isArray(row.property_images)
    ? (row.property_images as PropertyImageRow[])
    : [];

  let persistedImages: PersistedPropertyImage[] = rawImageRows
    .map((imgRow) =>
      mapRowToPersistedImage(imgRow, (p) => storageService.getPropertyImageUrl(p))
    )
    .filter((img) => Boolean(img.url))
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .slice(0, MAX_PROPERTY_IMAGES_COUNT);

  // If `property_images` rows were blocked by RLS during upload, recover from embedded metadata on the property row
  if (persistedImages.length === 0 && embeddedMeta.images.length > 0) {
    persistedImages = embeddedMeta.images.slice(0, MAX_PROPERTY_IMAGES_COUNT).map((url, idx) => ({
      id: `${propertyId}-img-${idx}`,
      propertyId,
      url,
      displayOrder: idx,
      altText: `${String(row.title || 'Property')} — Photo ${idx + 1}`
    }));
  }

  const orderedUrls = filterPermanentImageUrls(
    persistedImages.map((img) => img.url)
  ).slice(0, MAX_PROPERTY_IMAGES_COUNT);

  // 2. Map advertiser profile (with fallback to embedded advertiser contact info if `profiles` RLS hides joined row)
  const rawAdvertiser =
    row.advertiser && typeof row.advertiser === 'object' && !Array.isArray(row.advertiser)
      ? (row.advertiser as Record<string, unknown>)
      : Array.isArray(row.advertiser) && row.advertiser[0]
      ? (row.advertiser[0] as Record<string, unknown>)
      : null;

  const advertiserType = ((row.advertiser_type as AdvertiserType) ||
    embeddedMeta.advertiser?.type ||
    'Agent') as AdvertiserType;

  const advertiserPhone = String(
    rawAdvertiser?.phone || embeddedMeta.advertiser?.phone || ''
  );
  const advertiserWhatsapp = String(
    rawAdvertiser?.phone ||
      embeddedMeta.advertiser?.whatsapp ||
      advertiserPhone ||
      ''
  );

  const advertiser: Property['advertiser'] = {
    id: String(rawAdvertiser?.id || row.advertiser_id || ''),
    name: String(
      rawAdvertiser?.name ||
        embeddedMeta.advertiser?.name ||
        'Property Representative'
    ),
    type: advertiserType,
    phone: advertiserPhone,
    whatsapp: advertiserWhatsapp,
    email: String(rawAdvertiser?.email || embeddedMeta.advertiser?.email || ''),
    agencyName: rawAdvertiser?.company
      ? String(rawAdvertiser.company)
      : embeddedMeta.advertiser?.agencyName || undefined,
    verified: Boolean(rawAdvertiser?.verified_identity)
  };

  // 3. Map verification details (`property_verifications` relation)
  const rawVerif = Array.isArray(row.property_verifications)
    ? (row.property_verifications[0] as Record<string, unknown> | undefined)
    : row.property_verifications && typeof row.property_verifications === 'object'
    ? (row.property_verifications as Record<string, unknown>)
    : undefined;

  const verificationStatus = ((row.verification_status as VerificationStatus) ||
    'pending') as VerificationStatus;

  const verificationDetails: Property['verificationDetails'] = {
    advertiserVerified: Boolean(rawVerif?.advertiser_verified ?? advertiser.verified),
    locationConfirmed: Boolean(
      rawVerif?.location_confirmed ?? verificationStatus === 'verified'
    ),
    priceConfirmed: Boolean(
      rawVerif?.price_confirmed ?? verificationStatus === 'verified'
    ),
    availabilityConfirmed: Boolean(
      rawVerif?.availability_confirmed ?? verificationStatus === 'verified'
    ),
    verifiedAt: rawVerif?.verified_at
      ? String(rawVerif.verified_at).split('T')[0]
      : undefined,
    notes: rawVerif?.notes ? String(rawVerif.notes) : undefined
  };

  const transaction = ((row.transaction as TransactionType) || 'buy') as TransactionType;
  const price = Number(row.price ?? 0);
  const landSizeDecimals =
    row.land_size_decimals !== null && row.land_size_decimals !== undefined
      ? Number(row.land_size_decimals)
      : undefined;
  const buildingSizeSqm =
    row.building_size_sqm !== null && row.building_size_sqm !== undefined
      ? Number(row.building_size_sqm)
      : undefined;

  // Derived objective metrics (only when real numeric dimensions exist on the record)
  const insights: Property['insights'] =
    buildingSizeSqm || landSizeDecimals
      ? {
          pricePerSqm:
            buildingSizeSqm && buildingSizeSqm > 0
              ? Math.round(price / buildingSizeSqm)
              : undefined,
          pricePerDecimal:
            landSizeDecimals && landSizeDecimals > 0
              ? Math.round(price / landSizeDecimals)
              : undefined
        }
      : undefined;

  return {
    id: propertyId,
    slug: String(row.slug || propertyId),
    title: String(row.title || ''),
    transaction,
    propertyType: ((row.property_type as PropertyType) || 'House') as PropertyType,
    price,
    currency: ((row.currency as CurrencyCode) || 'UGX') as CurrencyCode,
    pricePeriod: ((row.price_period as PricePeriod) ||
      (transaction === 'rent' ? 'month' : 'total')) as PricePeriod,
    location: String(row.location || ''),
    district: String(row.district || 'Kampala'),
    address: String(
      row.address || `${String(row.location || '')}, ${String(row.district || 'Kampala')}`
    ),
    bedrooms: Number(row.bedrooms ?? 0),
    bathrooms: Number(row.bathrooms ?? 0),
    parking: Number(row.parking ?? 0),
    landSizeDecimals,
    buildingSizeSqm,
    tenure: (row.tenure as LandTenure) || undefined,
    furnished: Boolean(row.furnished),
    availability: ((row.availability as PropertyAvailability) ||
      'Available') as PropertyAvailability,
    verificationStatus,
    listingStatus: ((row.listing_status as ListingStatus) || 'pending') as ListingStatus,
    description: String(row.description || ''),
    features: Array.isArray(row.features) ? (row.features as string[]) : [],
    images: orderedUrls,
    propertyImages: persistedImages,
    floorPlanUrl: embeddedMeta.realFloorPlanUrl,
    videoUrl: row.video_url ? String(row.video_url) : undefined,
    advertiser,
    verificationDetails,
    insights,
    coordinates: {
      lat: Number(row.latitude ?? 0.3136),
      lng: Number(row.longitude ?? 32.5811)
    },
    featured: Boolean(row.featured),
    dateAdded: String(
      row.date_added || row.created_at || new Date().toISOString()
    ).split('T')[0],
    neighborhoodHighlights: Array.isArray(row.neighborhood_highlights)
      ? (row.neighborhood_highlights as string[])
      : undefined
  };
}

class PropertyService implements IPropertyService {
  /**
   * Verifies that the authenticated Supabase user holds an `admin` role in `public.profiles`
   * before permitting property creation, editing, or image management mutations.
   */
  private async assertAdminUser(
    userId: string,
    currentUser?: User | null
  ): Promise<void> {
    if (!userId) {
      throw new ServiceError(
        'Please sign in with an authorized Admin account.',
        'UNAUTHORIZED',
        401
      );
    }

    const client = getRequiredSupabaseClient();
    let profileRole: string | undefined;

    try {
      const { data: profileRow, error: profileErr } = await client
        .from('profiles')
        .select('id, role')
        .eq('id', userId)
        .maybeSingle();

      if (!profileErr && profileRow) {
        profileRole = String((profileRow as { role?: string }).role || '').toLowerCase();
      }
    } catch {
      // Fall back to hydrated currentUser role if profile read throws transiently
    }

    const resolvedRole = profileRole || (currentUser?.id === userId ? currentUser.role : undefined);
    if (resolvedRole !== 'admin') {
      throw new ServiceError(
        'Only authorized Admin accounts can list or modify properties.',
        'FORBIDDEN',
        403
      );
    }
  }

  /**
   * Ensures the authenticated Admin user's `public.profiles` row exists without overwriting
   * or downgrading their `admin` role.
   */
  private async ensureAdvertiserProfile(
    userId: string,
    advertiser?: Partial<PropertyAdvertiser>,
    currentUser?: User | null
  ): Promise<void> {
    if (!userId) return;
    const client = getRequiredSupabaseClient();

    try {
      const { data: existing, error: selectErr } = await client
        .from('profiles')
        .select('id, role, name, phone')
        .eq('id', userId)
        .maybeSingle();

      if (selectErr) {
        console.warn('[TygaEstates Diagnostics] profiles.select check failed:', {
          supabaseCode: selectErr.code,
          supabaseMessage: selectErr.message
        });
      }

      if (existing) {
        const profilePatch: Record<string, unknown> = {};
        if (advertiser?.name && !(existing as { name?: string }).name) {
          profilePatch.name = advertiser.name.trim();
        }
        if (advertiser?.phone && !(existing as { phone?: string }).phone) {
          profilePatch.phone = advertiser.phone.trim();
        }

        if (Object.keys(profilePatch).length > 0) {
          const { error: updateErr } = await client
            .from('profiles')
            .update(profilePatch)
            .eq('id', userId);

          if (updateErr) {
            console.warn('[TygaEstates Diagnostics] profiles.update failed:', {
              supabaseCode: updateErr.code,
              supabaseMessage: updateErr.message
            });
          }
        }
      } else if (currentUser?.role === 'admin') {
        const fullProfilePayload = {
          id: userId,
          name: (advertiser?.name || currentUser.name || 'TYGA ESTATES Admin').trim(),
          email: (advertiser?.email || currentUser.email || '').trim(),
          phone: (advertiser?.phone || currentUser.phone || '').trim(),
          role: 'admin' as UserRole,
          company: advertiser?.agencyName || currentUser.company || 'TYGA ESTATES'
        };

        const { error: insertErr } = await client
          .from('profiles')
          .insert(fullProfilePayload);

        if (insertErr) {
          console.warn('[TygaEstates Diagnostics] profiles.insert failed:', {
            supabaseCode: insertErr.code,
            supabaseMessage: insertErr.message
          });
        }
      }
    } catch (err) {
      console.warn('[TygaEstates Diagnostics] ensureAdvertiserProfile unexpected error:', {
        supabaseMessage: err instanceof Error ? err.message : String(err)
      });
    }
  }

  /**
   * Fetches properties from Supabase PostgreSQL (`public.properties`)
   * with optional server-side and client-side filtering.
   * Never falls back to mock or hardcoded property arrays.
   */
  public async getProperties(filters?: PropertyQueryFilters): Promise<Property[]> {
    const client = getRequiredSupabaseClient();

    try {
      let query = client
        .from('properties')
        .select(PROPERTY_RELATIONAL_SELECT)
        .order('created_at', { ascending: false });

      if (filters?.listingStatus && filters.listingStatus !== 'all') {
        query = query.eq('listing_status', filters.listingStatus);
      }

      if (filters?.transaction && filters.transaction !== 'all') {
        query = query.eq('transaction', filters.transaction);
      }

      if (filters?.propertyType && filters.propertyType !== 'all') {
        query = query.eq('property_type', filters.propertyType);
      }

      if (filters?.district && filters.district !== 'All Districts') {
        query = query.ilike('district', filters.district);
      }

      if (filters?.minPrice && filters.minPrice > 0) {
        query = query.gte('price', filters.minPrice);
      }

      if (filters?.maxPrice && filters.maxPrice < 3000000000) {
        query = query.lte('price', filters.maxPrice);
      }

      if (filters?.verification === 'verified_only') {
        query = query.eq('verification_status', 'verified');
      }

      const { data, error } = await query;

      if (error) {
        throw mapSupabaseError(
          error,
          'Unable to load properties. Please refresh the page.'
        );
      }

      const mapped = ((data || []) as Record<string, unknown>[]).map(
        mapSupabaseRowToProperty
      );

      if (!filters) {
        return mapped;
      }

      // Apply remaining granular filters (search text, bedrooms, bathrooms, features, sort)
      return mapped
        .filter((p) => {
          if (filters.location && filters.location.trim() !== '') {
            const q = filters.location.toLowerCase().trim();
            const matches =
              p.location.toLowerCase().includes(q) ||
              p.district.toLowerCase().includes(q) ||
              p.address.toLowerCase().includes(q) ||
              p.title.toLowerCase().includes(q);
            if (!matches) return false;
          }
          if (filters.bedrooms && filters.bedrooms !== 'any') {
            const minBeds =
              filters.bedrooms === '5+' ? 5 : Number(filters.bedrooms);
            if (p.bedrooms < minBeds) return false;
          }
          if (filters.bathrooms && filters.bathrooms !== 'any') {
            const minBaths = parseInt(filters.bathrooms, 10);
            if (p.bathrooms < minBaths) return false;
          }
          if (filters.features && filters.features.length > 0) {
            const hasAll = filters.features.every((f) => p.features.includes(f));
            if (!hasAll) return false;
          }
          return true;
        })
        .sort((a, b) => {
          if (filters.sortBy === 'price_asc') return a.price - b.price;
          if (filters.sortBy === 'price_desc') return b.price - a.price;
          if (filters.sortBy === 'newest') {
            return (
              new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime()
            );
          }
          const scoreA =
            (a.verificationStatus === 'verified' ? 2 : 0) + (a.featured ? 1 : 0);
          const scoreB =
            (b.verificationStatus === 'verified' ? 2 : 0) + (b.featured ? 1 : 0);
          return scoreB - scoreA;
        });
    } catch (err) {
      throw mapSupabaseError(
        err,
        'Unable to load properties. Please refresh the page.'
      );
    }
  }

  public async getPropertyById(id: string): Promise<Property | null> {
    if (!id) return null;
    const client = getRequiredSupabaseClient();

    try {
      const { data, error } = await client
        .from('properties')
        .select(PROPERTY_RELATIONAL_SELECT)
        .eq('id', id)
        .maybeSingle();

      if (error || !data) return null;
      return mapSupabaseRowToProperty(data as Record<string, unknown>);
    } catch {
      return null;
    }
  }

  public async getPropertyBySlug(slug: string): Promise<Property | null> {
    if (!slug) return null;
    const client = getRequiredSupabaseClient();

    try {
      const { data, error } = await client
        .from('properties')
        .select(PROPERTY_RELATIONAL_SELECT)
        .eq('slug', slug)
        .maybeSingle();

      if (error || !data) return null;
      return mapSupabaseRowToProperty(data as Record<string, unknown>);
    } catch {
      return null;
    }
  }

  /**
   * Validates property input before database creation.
   */
  private validateCreatePropertyInput(input: CreatePropertyInput): void {
    const fieldErrors: Record<string, string> = {};

    if (!input.title || input.title.trim().length < 5) {
      fieldErrors.title = 'Property title must be at least 5 characters.';
    }
    if (!Number.isFinite(input.price) || input.price <= 0) {
      fieldErrors.price = 'Price must be a valid positive number.';
    }
    if (!input.district || !input.district.trim()) {
      fieldErrors.district = 'District is required.';
    }
    if (!input.location || !input.location.trim()) {
      fieldErrors.location = 'Neighborhood / area is required.';
    }
    if (
      !input.coordinates ||
      !Number.isFinite(input.coordinates.lat) ||
      !Number.isFinite(input.coordinates.lng)
    ) {
      fieldErrors.coordinates = 'Valid GPS coordinates are required.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      throw new ServiceError(
        Object.values(fieldErrors)[0],
        'VALIDATION_ERROR',
        400,
        fieldErrors
      );
    }
  }

  private async resolveActiveSessionUserId(): Promise<string> {
    const client = getRequiredSupabaseClient();
    const { data: sessionData, error: sessionErr } = await client.auth.getSession();

    if (sessionData.session?.user?.id) {
      return sessionData.session.user.id;
    }

    const { data: refreshed, error: refreshErr } = await client.auth.refreshSession();
    if (refreshed.session?.user?.id) {
      return refreshed.session.user.id;
    }

    const activeErr = refreshErr || sessionErr;
    const diagnostics: PropertyOperationDiagnostics = {
      operation: 'auth.getSession',
      supabaseCode: activeErr?.code,
      supabaseMessage: activeErr?.message || 'No active authenticated Supabase session found.',
      httpStatus: 401,
      propertyInserted: false
    };
    console.error('[TygaEstates Diagnostics]', diagnostics);

    throw new ServiceError(
      'Your sign-in session is missing or has expired. Please sign in again before saving your property.',
      'SESSION_EXPIRED',
      401,
      undefined,
      diagnostics
    );
  }

  /**
   * Creates a real property record in `public.properties` and persists up to 4 property images
   * (Index 0 = Main Display Image, Indices 1..3 = Detail & Contact View Images).
   */
  public async createProperty(
    input: CreatePropertyInput,
    currentUser?: User | null
  ): Promise<Property> {
    this.validateCreatePropertyInput(input);

    const client = getRequiredSupabaseClient();
    const authenticatedUserId = await this.resolveActiveSessionUserId();
    await this.assertAdminUser(authenticatedUserId, currentUser);

    // Ensure the Admin profile row exists cleanly without downgrading role
    await this.ensureAdvertiserProfile(
      authenticatedUserId,
      input.advertiser,
      currentUser
    );

    const sanitizedPermanentUrls = filterPermanentImageUrls(input.images || []).slice(
      0,
      MAX_PROPERTY_IMAGES_COUNT
    );
    const propertyId = input.id || generateUuid();
    const slug = generateSlug(input.title, input.location);
    const desiredListingStatus: ListingStatus =
      input.listingStatus === 'draft' ? 'draft' : 'pending';

    const embeddedFloorPlanPayload = encodeEmbeddedPropertyMeta({
      images: sanitizedPermanentUrls,
      advertiser: input.advertiser,
      realFloorPlanUrl: input.floorPlanUrl?.trim() || null
    });

    const safeLat = Number.isFinite(input.coordinates?.lat) ? Number(input.coordinates?.lat) : 0.3136;
    const safeLng = Number.isFinite(input.coordinates?.lng) ? Number(input.coordinates?.lng) : 32.5811;
    const safeLandSize =
      input.landSizeDecimals !== undefined && Number.isFinite(Number(input.landSizeDecimals))
        ? Number(input.landSizeDecimals)
        : null;
    const safeBuildingSize =
      input.buildingSizeSqm !== undefined && Number.isFinite(Number(input.buildingSizeSqm))
        ? Number(input.buildingSizeSqm)
        : null;

    const insertPayload: Record<string, unknown> = {
      id: propertyId,
      slug,
      title: input.title.trim(),
      transaction: input.transaction,
      property_type: input.propertyType,
      price: Number(input.price),
      currency: input.currency || 'UGX',
      price_period:
        input.pricePeriod || (input.transaction === 'rent' ? 'month' : 'total'),
      location: input.location.trim(),
      district: input.district.trim(),
      address:
        input.address?.trim() ||
        `${input.location.trim()}, ${input.district.trim()}`,
      latitude: safeLat,
      longitude: safeLng,
      bedrooms:
        input.propertyType === 'Land'
          ? 0
          : Math.max(0, Number.isFinite(Number(input.bedrooms)) ? Number(input.bedrooms) : 0),
      bathrooms:
        input.propertyType === 'Land'
          ? 0
          : Math.max(0, Number.isFinite(Number(input.bathrooms)) ? Number(input.bathrooms) : 0),
      parking:
        input.propertyType === 'Land'
          ? 0
          : Math.max(0, Number.isFinite(Number(input.parking)) ? Number(input.parking) : 0),
      land_size_decimals: safeLandSize,
      building_size_sqm: safeBuildingSize,
      tenure: input.tenure || 'Mailo',
      furnished: Boolean(input.furnished),
      availability: 'Available',
      verification_status: 'pending',
      listing_status: desiredListingStatus,
      description: (input.description || '').trim(),
      features: Array.isArray(input.features) ? input.features : [],
      floor_plan_url: embeddedFloorPlanPayload,
      video_url: input.videoUrl?.trim() || null,
      neighborhood_highlights: Array.isArray(input.neighborhoodHighlights)
        ? input.neighborhoodHighlights
        : [],
      featured: false,
      advertiser_id: authenticatedUserId,
      advertiser_type: input.advertiser?.type || 'Agent',
      date_added: new Date().toISOString().split('T')[0]
    };

    let propertyInserted = false;

    try {
      const { error: insertError } = await client
        .from('properties')
        .insert(insertPayload);

      if (insertError) {
        throw mapSupabaseError(
          insertError,
          'Unable to save this property. Please try again.',
          {
            operation: 'properties.insert',
            propertyInserted: false
          }
        );
      }

      propertyInserted = true;

      // Persist up to 4 image records into `public.property_images` when permanent URLs are supplied
      if (sanitizedPermanentUrls.length > 0) {
        const initialImageRecords: PersistedPropertyImage[] =
          sanitizedPermanentUrls.map((url, idx) => ({
            id:
              input.propertyImages?.[idx]?.id &&
              /^[0-9a-f-]{36}$/i.test(input.propertyImages[idx].id)
                ? input.propertyImages[idx].id
                : generateUuid(),
            propertyId,
            storagePath: input.propertyImages?.[idx]?.storagePath,
            url,
            displayOrder: idx,
            altText:
              input.propertyImages?.[idx]?.altText ||
              `${input.title.trim()} — ${idx === 0 ? 'Main Photo' : `Photo ${idx + 1}`}`
          }));
        await storageService.savePropertyImageRecords(propertyId, initialImageRecords);
      }

      const created = await this.getPropertyById(propertyId);
      if (created) {
        if (created.images.length === 0 && sanitizedPermanentUrls.length > 0) {
          created.images = sanitizedPermanentUrls;
          created.propertyImages = sanitizedPermanentUrls.map((url, idx) => ({
            id: `${propertyId}-img-${idx}`,
            propertyId,
            url,
            displayOrder: idx,
            altText: `${input.title.trim()} — Photo ${idx + 1}`
          }));
        }
        return created;
      }

      // Fallback when backend `public.properties` SELECT RLS policy hides `pending` / `draft` rows
      return mapSupabaseRowToProperty(insertPayload);
    } catch (err) {
      throw mapSupabaseError(
        err,
        'Unable to save this property. Please try again.',
        {
          operation: propertyInserted ? 'property_images.insert' : 'properties.insert',
          propertyInserted,
          imageUploadSucceeded: propertyInserted ? sanitizedPermanentUrls.length > 0 : undefined,
          imageMetadataInserted: false
        }
      );
    }
  }

  /**
   * Updates an existing property record in `public.properties` and syncs its up-to-4 images.
   */
  public async updateProperty(
    id: string,
    input: UpdatePropertyInput,
    currentUser?: User | null
  ): Promise<Property> {
    if (!id) {
      throw new ServiceError('Property ID is required for update.', 'VALIDATION_ERROR', 400);
    }

    const client = getRequiredSupabaseClient();
    const authenticatedUserId = await this.resolveActiveSessionUserId();
    await this.assertAdminUser(authenticatedUserId, currentUser);

    if (input.advertiser) {
      await this.ensureAdvertiserProfile(authenticatedUserId, input.advertiser, currentUser);
    }

    const updatePayload: Record<string, unknown> = {};

    if (input.title !== undefined) updatePayload.title = input.title.trim();
    if (input.transaction !== undefined) updatePayload.transaction = input.transaction;
    if (input.propertyType !== undefined) updatePayload.property_type = input.propertyType;
    if (input.price !== undefined && Number.isFinite(Number(input.price))) {
      updatePayload.price = Number(input.price);
    }
    if (input.currency !== undefined) updatePayload.currency = input.currency;
    if (input.pricePeriod !== undefined) updatePayload.price_period = input.pricePeriod;
    if (input.location !== undefined) updatePayload.location = input.location.trim();
    if (input.district !== undefined) updatePayload.district = input.district.trim();
    if (input.address !== undefined) updatePayload.address = input.address.trim();
    if (input.coordinates !== undefined) {
      if (Number.isFinite(Number(input.coordinates.lat))) {
        updatePayload.latitude = Number(input.coordinates.lat);
      }
      if (Number.isFinite(Number(input.coordinates.lng))) {
        updatePayload.longitude = Number(input.coordinates.lng);
      }
    }
    if (input.bedrooms !== undefined && Number.isFinite(Number(input.bedrooms))) {
      updatePayload.bedrooms = Math.max(0, Number(input.bedrooms));
    }
    if (input.bathrooms !== undefined && Number.isFinite(Number(input.bathrooms))) {
      updatePayload.bathrooms = Math.max(0, Number(input.bathrooms));
    }
    if (input.parking !== undefined && Number.isFinite(Number(input.parking))) {
      updatePayload.parking = Math.max(0, Number(input.parking));
    }
    if (input.landSizeDecimals !== undefined) {
      updatePayload.land_size_decimals = Number.isFinite(Number(input.landSizeDecimals))
        ? Number(input.landSizeDecimals)
        : null;
    }
    if (input.buildingSizeSqm !== undefined) {
      updatePayload.building_size_sqm = Number.isFinite(Number(input.buildingSizeSqm))
        ? Number(input.buildingSizeSqm)
        : null;
    }
    if (input.tenure !== undefined) updatePayload.tenure = input.tenure;
    if (input.furnished !== undefined) updatePayload.furnished = Boolean(input.furnished);
    if (input.availability !== undefined) updatePayload.availability = input.availability;
    if (input.listingStatus !== undefined) {
      updatePayload.listing_status = input.listingStatus === 'draft' ? 'draft' : 'pending';
    }
    if (input.description !== undefined) updatePayload.description = input.description.trim();
    if (input.features !== undefined) updatePayload.features = input.features;
    if (input.videoUrl !== undefined) {
      updatePayload.video_url = input.videoUrl?.trim() || null;
    }
    if (input.neighborhoodHighlights !== undefined) {
      updatePayload.neighborhood_highlights = input.neighborhoodHighlights;
    }
    if (input.advertiser?.type !== undefined) {
      updatePayload.advertiser_type = input.advertiser.type;
    }

    const sanitizedUrls = input.images
      ? filterPermanentImageUrls(input.images).slice(0, MAX_PROPERTY_IMAGES_COUNT)
      : undefined;

    if (sanitizedUrls !== undefined || input.advertiser !== undefined || input.floorPlanUrl !== undefined) {
      updatePayload.floor_plan_url = encodeEmbeddedPropertyMeta({
        images: sanitizedUrls || [],
        advertiser: input.advertiser,
        realFloorPlanUrl: input.floorPlanUrl?.trim() || null
      });
    }

    let propertyUpdated = false;

    try {
      if (Object.keys(updatePayload).length > 0) {
        const { error: updateError } = await client
          .from('properties')
          .update(updatePayload)
          .eq('id', id);

        if (updateError) {
          throw mapSupabaseError(
            updateError,
            'Unable to update this property. Please try again.',
            {
              operation: 'properties.update',
              propertyInserted: true
            }
          );
        }
      }

      propertyUpdated = true;

      if (sanitizedUrls && sanitizedUrls.length > 0) {
        const records: PersistedPropertyImage[] = sanitizedUrls.map((url, idx) => ({
          id:
            input.propertyImages?.[idx]?.id &&
            /^[0-9a-f-]{36}$/i.test(input.propertyImages[idx].id)
              ? input.propertyImages[idx].id
              : generateUuid(),
          propertyId: id,
          storagePath: input.propertyImages?.[idx]?.storagePath,
          url,
          displayOrder: idx,
          altText:
            input.propertyImages?.[idx]?.altText ||
            `${input.title?.trim() || 'Property'} — Photo ${idx + 1}`
        }));
        await storageService.savePropertyImageRecords(id, records);
      }

      const updated = await this.getPropertyById(id);
      if (updated) {
        return updated;
      }

      // Fallback if SELECT RLS policy hides non-published listings
      return mapSupabaseRowToProperty({
        id,
        slug: id,
        ...updatePayload
      });
    } catch (err) {
      throw mapSupabaseError(
        err,
        'Unable to save this property. Please try again.',
        {
          operation: propertyUpdated ? 'property_images.upsert' : 'properties.update',
          propertyInserted: true,
          imageMetadataInserted: propertyUpdated ? false : undefined
        }
      );
    }
  }

  public validatePropertyImageFile(file: File): void {
    storageService.validatePropertyImageFile(file);
  }

  /**
   * Uploads selected `File` objects (up to 4 total images per property) to Supabase Storage
   * (`property-images` bucket) and creates `property_images` records in PostgreSQL.
   */
  public async uploadPropertyImages(
    propertyId: string,
    files: File[],
    startOrder?: number,
    onFileProgress?: (fileIndex: number, progressPercent: number) => void,
    currentUser?: User | null
  ): Promise<PersistedPropertyImage[]> {
    if (!propertyId) {
      throw new ServiceError(
        'A saved property ID is required before uploading images.',
        'VALIDATION_ERROR',
        400
      );
    }
    if (!files || files.length === 0) return [];

    const authenticatedUserId = await this.resolveActiveSessionUserId();
    await this.assertAdminUser(authenticatedUserId, currentUser);

    const existingImages = await storageService.getPropertyImages(propertyId);
    const baseOrder = startOrder ?? existingImages.length;

    return storageService.uploadPropertyImages(
      files,
      propertyId,
      baseOrder,
      onFileProgress
    );
  }

  /**
   * Removes a persisted image from Supabase Storage and deletes its `property_images` row,
   * then re-indexes remaining images.
   */
  public async removePropertyImage(
    propertyId: string,
    image: Pick<PersistedPropertyImage, 'id' | 'storagePath' | 'url'>,
    currentUser?: User | null
  ): Promise<Property> {
    if (!propertyId) {
      throw new ServiceError('Property ID is required.', 'VALIDATION_ERROR', 400);
    }

    const authenticatedUserId = await this.resolveActiveSessionUserId();
    await this.assertAdminUser(authenticatedUserId, currentUser);

    await storageService.deletePropertyImage(
      image.storagePath || '',
      image.id,
      propertyId
    );

    const remaining = await storageService.getPropertyImages(propertyId);
    if (remaining.length > 0) {
      await storageService.reorderPropertyImages(
        propertyId,
        remaining.map((r) => r.id)
      );
    }

    const refreshed = await this.getPropertyById(propertyId);
    if (!refreshed) {
      throw new ServiceError('Property not found after image removal.', 'NOT_FOUND', 404);
    }
    return refreshed;
  }

  /**
   * Updates display order in `property_images`.
   */
  public async reorderPropertyImages(
    propertyId: string,
    orderedImages: PersistedPropertyImage[],
    currentUser?: User | null
  ): Promise<Property> {
    if (!propertyId) {
      throw new ServiceError('Property ID is required.', 'VALIDATION_ERROR', 400);
    }

    const authenticatedUserId = await this.resolveActiveSessionUserId();
    await this.assertAdminUser(authenticatedUserId, currentUser);

    const sanitizedOrder = orderedImages
      .filter((img) => Boolean(img.id) && !img.url.startsWith('blob:'))
      .slice(0, MAX_PROPERTY_IMAGES_COUNT)
      .map((img) => img.id);

    await storageService.reorderPropertyImages(propertyId, sanitizedOrder);

    const refreshed = await this.getPropertyById(propertyId);
    if (!refreshed) {
      throw new ServiceError('Property not found after reordering images.', 'NOT_FOUND', 404);
    }
    return refreshed;
  }

  /**
   * Submits a draft listing for admin verification (`listing_status = 'pending'`, `verification_status = 'pending'`).
   */
  public async submitPropertyForVerification(
    id: string,
    currentUser?: User | null
  ): Promise<Property> {
    const client = getRequiredSupabaseClient();
    const authenticatedUserId = await this.resolveActiveSessionUserId();
    await this.assertAdminUser(authenticatedUserId, currentUser);

    try {
      const { error } = await client
        .from('properties')
        .update({
          listing_status: 'pending',
          verification_status: 'pending'
        })
        .eq('id', id);

      if (error) {
        throw mapSupabaseError(
          error,
          'Unable to submit this listing for verification. Please try again.'
        );
      }

      const updated = await this.getPropertyById(id);
      if (!updated) {
        throw new ServiceError(
          `Property with ID "${id}" not found.`,
          'NOT_FOUND',
          404
        );
      }
      return updated;
    } catch (err) {
      throw mapSupabaseError(
        err,
        'Unable to submit this listing for verification. Please try again.'
      );
    }
  }

  /**
   * Admin / authorized verification update: updates `properties` status columns and
   * upserts the audit record in `property_verifications`.
   */
  public async updatePropertyVerification(
    input: UpdatePropertyVerificationInput
  ): Promise<Property> {
    const client = getRequiredSupabaseClient();
    const { data: sessionData } = await client.auth.getSession();
    const adminUserId = sessionData.session?.user?.id || null;

    const current = await this.getPropertyById(input.propertyId);
    if (!current) {
      throw new ServiceError(
        `Property with ID "${input.propertyId}" not found.`,
        'NOT_FOUND',
        404
      );
    }

    const targetStatus: VerificationStatus =
      input.verificationStatus || input.status || current.verificationStatus;

    const nextDetails = {
      advertiser_verified:
        input.advertiserVerified ??
        input.checklist?.advertiserVerified ??
        current.verificationDetails.advertiserVerified ??
        false,
      location_confirmed:
        input.locationConfirmed ??
        input.checklist?.locationConfirmed ??
        current.verificationDetails.locationConfirmed ??
        false,
      price_confirmed:
        input.priceConfirmed ??
        input.checklist?.priceConfirmed ??
        current.verificationDetails.priceConfirmed ??
        false,
      availability_confirmed:
        input.availabilityConfirmed ??
        input.checklist?.availabilityConfirmed ??
        current.verificationDetails.availabilityConfirmed ??
        false,
      notes: input.notes ?? current.verificationDetails.notes ?? null,
      verified_at:
        targetStatus === 'verified' ? new Date().toISOString() : null,
      verified_by: adminUserId
    };

    const nextListingStatus: ListingStatus =
      input.publishListing !== undefined
        ? input.publishListing
          ? 'published'
          : 'pending'
        : targetStatus === 'verified'
        ? 'published'
        : current.listingStatus;

    try {
      const { error: propError } = await client
        .from('properties')
        .update({
          verification_status: targetStatus,
          listing_status: nextListingStatus
        })
        .eq('id', input.propertyId);

      if (propError) {
        throw mapSupabaseError(
          propError,
          'Unable to update property verification status.'
        );
      }

      // Check if a `property_verifications` row already exists for this property
      const { data: existingVerif } = await client
        .from('property_verifications')
        .select('id')
        .eq('property_id', input.propertyId)
        .maybeSingle();

      if (existingVerif?.id) {
        await client
          .from('property_verifications')
          .update(nextDetails)
          .eq('id', existingVerif.id);
      } else {
        await client.from('property_verifications').insert({
          id: generateUuid(),
          property_id: input.propertyId,
          ...nextDetails
        });
      }

      const refreshed = await this.getPropertyById(input.propertyId);
      if (!refreshed) {
        throw new ServiceError('Property not found after verification update.', 'NOT_FOUND', 404);
      }

      return refreshed;
    } catch (err) {
      throw mapSupabaseError(
        err,
        'Unable to update property verification status.'
      );
    }
  }

  /**
   * Deletes a property listing, safely cleaning up all associated property images
   * from Supabase Storage and removing all database records.
   *
   * Security:
   * - Enforces that the caller is authenticated.
   * - Checks that the caller's profile role is 'admin' (or owner of the property).
   * - Storage and database operations execute under the authenticated user's session,
   *   relying on Supabase RLS policies on `public.properties`, `public.property_images`,
   *   and `storage.objects`.
   */
  public async deleteProperty(
    propertyId: string,
    currentUser?: User | null
  ): Promise<void> {
    if (!propertyId || !propertyId.trim()) {
      throw new ServiceError(
        'Property ID is required for deletion.',
        'VALIDATION_ERROR',
        400
      );
    }

    const client = getRequiredSupabaseClient();
    const { data: sessionData } = await client.auth.getSession();
    const authenticatedUserId = sessionData.session?.user?.id;

    if (!authenticatedUserId) {
      throw new ServiceError(
        'Authentication required to delete properties.',
        'UNAUTHORIZED',
        401
      );
    }

    // Verify role or ownership
    let userRole = currentUser?.role;
    let userId = currentUser?.id;
    if (!userRole || userId !== authenticatedUserId) {
      const { data: profile } = await client
        .from('profiles')
        .select('id, role')
        .eq('id', authenticatedUserId)
        .maybeSingle();
      userRole = (profile?.role as UserRole) || 'buyer';
      userId = profile?.id;
    }

    // 1. Fetch property details to verify existence, ownership, and collect image files
    const { data: existingProp, error: fetchErr } = await client
      .from('properties')
      .select('id, advertiser_id')
      .eq('id', propertyId)
      .maybeSingle();

    if (fetchErr) {
      throw mapSupabaseError(fetchErr, 'Unable to locate property for deletion.', {
        operation: 'properties.select (delete)'
      });
    }

    if (!existingProp) {
      throw new ServiceError(
        'Property not found or already deleted.',
        'NOT_FOUND',
        404
      );
    }

    // Only admin or owner can delete
    const isAdmin = userRole === 'admin';
    const isOwner = existingProp.advertiser_id === authenticatedUserId;

    if (!isAdmin && !isOwner) {
      throw new ServiceError(
        'You do not have permission to delete this listing. Only verified administrators or the listing owner can delete listings.',
        'FORBIDDEN',
        403
      );
    }

    // 2. Fetch associated property images to clean up storage files
    const { data: imageRows } = await client
      .from('property_images')
      .select('id, storage_path, public_url')
      .eq('property_id', propertyId);

    const storagePathsToDelete: string[] = [];
    if (Array.isArray(imageRows)) {
      for (const row of imageRows) {
        if (row.storage_path) {
          storagePathsToDelete.push(row.storage_path);
        } else if (row.public_url) {
          const rawUrl = String(row.public_url).trim();
          if (rawUrl && !rawUrl.startsWith('data:')) {
            const marker = `/${PROPERTY_IMAGES_BUCKET}/`;
            const idx = rawUrl.indexOf(marker);
            if (idx !== -1) {
              storagePathsToDelete.push(rawUrl.slice(idx + marker.length));
            } else if (rawUrl.includes(`properties/${propertyId}/`)) {
              const pIdx = rawUrl.indexOf(`properties/${propertyId}/`);
              storagePathsToDelete.push(rawUrl.slice(pIdx));
            }
          }
        }
      }
    }

    // 3. Remove image files from Supabase Storage bucket
    if (storagePathsToDelete.length > 0) {
      try {
        await client.storage.from(PROPERTY_IMAGES_BUCKET).remove(storagePathsToDelete);
      } catch (storageErr) {
        console.warn('[propertyService] Non-fatal image storage cleanup error:', storageErr);
      }
    }

    // Attempt folder cleanup for properties/{propertyId}
    try {
      const { data: listedFolderFiles } = await client.storage
        .from(PROPERTY_IMAGES_BUCKET)
        .list(`properties/${propertyId}`);
      if (Array.isArray(listedFolderFiles) && listedFolderFiles.length > 0) {
        const remainingPaths = listedFolderFiles.map(
          (f) => `properties/${propertyId}/${f.name}`
        );
        await client.storage.from(PROPERTY_IMAGES_BUCKET).remove(remainingPaths);
      }
    } catch {
      // Non-fatal folder cleanup
    }

    // 4. Clean up relational child records before deleting the parent property
    try {
      await client.from('property_images').delete().eq('property_id', propertyId);
    } catch {
      // Handled by ON DELETE CASCADE if configured
    }

    try {
      await client.from('property_verifications').delete().eq('property_id', propertyId);
    } catch {}

    try {
      await client.from('saved_properties').delete().eq('property_id', propertyId);
    } catch {}

    try {
      await client.from('enquiries').delete().eq('property_id', propertyId);
    } catch {}

    try {
      await client.from('viewing_requests').delete().eq('property_id', propertyId);
    } catch {}

    // 5. Delete the parent property record
    const { error: deleteError } = await client
      .from('properties')
      .delete()
      .eq('id', propertyId);

    if (deleteError) {
      throw mapSupabaseError(
        deleteError,
        'Failed to delete property listing. Please ensure the database allows deletion.'
      );
    }
  }
}

export const propertyService = new PropertyService();

export const deleteProperty = (
  propertyId: string,
  currentUser?: User | null
): Promise<void> => propertyService.deleteProperty(propertyId, currentUser);
