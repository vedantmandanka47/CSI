'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth-context';
import { apiClient, ApiError } from '@/lib/api-client';
import {
  VenueDetail,
  ConflictCheckResponse,
  RoleCode,
  PermissionCode,
} from '@csi/shared';
import {
  Building2,
  Plus,
  ShieldAlert,
  Clock,
  RefreshCw,
} from 'lucide-react';
import {
  VenueFormModal,
  VenueFormState,
  defaultVenueForm,
} from '@/components/admin/venues/venue-form-modal';
import { VenuesCatalogTab } from '@/components/admin/venues/venues-catalog-tab';
import { VenueConflictDetectorTab } from '@/components/admin/venues/venue-conflict-detector-tab';

export default function AdminVenuesPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<'catalog' | 'detector'>('catalog');
  const [venues, setVenues] = useState<VenueDetail[]>([]);
  const [loadingVenues, setLoadingVenues] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [buildingFilter, setBuildingFilter] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVenueId, setEditingVenueId] = useState<string | null>(null);
  const [venueForm, setVenueForm] = useState<VenueFormState>(defaultVenueForm);
  const [submittingVenue, setSubmittingVenue] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Live Conflict Detector State
  const [selectedVenueId, setSelectedVenueId] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [checkingConflict, setCheckingConflict] = useState(false);
  const [conflictResult, setConflictResult] = useState<ConflictCheckResponse | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);

  // Quick Event Booking State
  const [eventTitle, setEventTitle] = useState('');
  const [eventSlug, setEventSlug] = useState('');
  const [eventCategory, setEventCategory] = useState('workshop');
  const [eventCapacity, setEventCapacity] = useState(50);
  const [eventDesc, setEventDesc] = useState('');
  const [bookingEvent, setBookingEvent] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);

  const isAuthorized =
    user &&
    (user.roles.includes(RoleCode.PRESIDENT) ||
      user.roles.includes(RoleCode.VP) ||
      user.roles.includes(RoleCode.CORE) ||
      user.roles.includes(RoleCode.SUBCORE) ||
      user.roles.includes(RoleCode.ADMIN) ||
      user.permissions.includes(PermissionCode.VENUE_BOOK));

  const fetchVenues = useCallback(async () => {
    setLoadingVenues(true);
    try {
      const res = await apiClient.get<{ data: VenueDetail[] }>('/venues');
      setVenues(res.data);
      if (res.data.length > 0 && res.data[0] && !selectedVenueId) {
        setSelectedVenueId(res.data[0].id);
      }
    } catch {
      // ignore
    } finally {
      setLoadingVenues(false);
    }
  }, [selectedVenueId]);

  useEffect(() => {
    if (isAuthenticated && isAuthorized) {
      void fetchVenues();
    }
  }, [isAuthenticated, isAuthorized, fetchVenues]);

  // Set default times for detector (e.g. tomorrow 10:00 to 12:00)
  useEffect(() => {
    if (!startTime && !endTime) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);
      const tomorrowEnd = new Date(tomorrow);
      tomorrowEnd.setHours(12, 0, 0, 0);

      const toLocalIso = (d: Date) => {
        const offset = d.getTimezoneOffset();
        const adjusted = new Date(d.getTime() - offset * 60 * 1000);
        return adjusted.toISOString().slice(0, 16);
      };

      setStartTime(toLocalIso(tomorrow));
      setEndTime(toLocalIso(tomorrowEnd));
    }
  }, [startTime, endTime]);

  // Check Conflict Function
  const handleCheckConflict = async () => {
    if (!selectedVenueId || !startTime || !endTime) return;
    setCheckingConflict(true);
    setConflictResult(null);
    setConflictError(null);
    setBookingSuccess(null);

    try {
      const startIso = new Date(startTime).toISOString();
      const endIso = new Date(endTime).toISOString();

      if (new Date(endIso) <= new Date(startIso)) {
        setConflictError('End time must be strictly after start time.');
        setCheckingConflict(false);
        return;
      }

      const res = await apiClient.post<{ data: ConflictCheckResponse }>(
        '/events/check-conflicts',
        {
          venue_id: selectedVenueId,
          starts_at: startIso,
          ends_at: endIso,
        },
      );
      setConflictResult(res.data);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setConflictError(err.message);
      } else {
        setConflictError('Failed to verify venue availability.');
      }
    } finally {
      setCheckingConflict(false);
    }
  };

  // Submit Venue Modal (Create or Edit)
  const handleSaveVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingVenue(true);
    setModalError(null);

    try {
      if (editingVenueId) {
        await apiClient.put(`/venues/${editingVenueId}`, venueForm);
      } else {
        await apiClient.post('/venues', venueForm);
      }
      setIsModalOpen(false);
      setEditingVenueId(null);
      setVenueForm(defaultVenueForm);
      await fetchVenues();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setModalError(err.message);
      } else {
        setModalError('Failed to save venue record.');
      }
    } finally {
      setSubmittingVenue(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (v: VenueDetail) => {
    setEditingVenueId(v.id);
    setVenueForm({
      name: v.name,
      description: v.description || '',
      building: v.building,
      room_number: v.room_number || '',
      capacity: v.capacity,
      map_url: v.map_url || '',
      contact: v.contact || '',
      notes: v.notes || '',
      av_capabilities: v.av_capabilities,
      is_available: v.is_available,
      is_active: v.is_active,
    });
    setModalError(null);
    setIsModalOpen(true);
  };

  // Toggle AV capability pill in form
  const toggleAvCapability = (cap: string) => {
    setVenueForm((prev) => {
      const exists = prev.av_capabilities.includes(cap);
      return {
        ...prev,
        av_capabilities: exists
          ? prev.av_capabilities.filter((c) => c !== cap)
          : [...prev.av_capabilities, cap],
      };
    });
  };

  // Quick Event Booking
  const handleBookEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conflictResult?.available) return;

    setBookingEvent(true);
    setConflictError(null);
    setBookingSuccess(null);

    try {
      const startIso = new Date(startTime).toISOString();
      const endIso = new Date(endTime).toISOString();

      const res = await apiClient.post<{ data: { id: string; slug: string; title: string } }>(
        '/events',
        {
          slug: eventSlug.trim(),
          title: eventTitle.trim(),
          description: eventDesc.trim() || 'Official chapter event scheduled in campus facility.',
          category: eventCategory,
          venue_id: selectedVenueId,
          starts_at: startIso,
          ends_at: endIso,
          capacity: eventCapacity,
        },
      );

      setBookingSuccess(
        `Event "${res.data.title}" successfully booked and confirmed at venue! PostgreSQL exclusion constraint validated.`,
      );
      setEventTitle('');
      setEventSlug('');
      setEventDesc('');
      void handleCheckConflict();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setConflictError(`Booking Conflict: ${err.message}`);
      } else {
        setConflictError('Failed to book event. Please try again.');
      }
    } finally {
      setBookingEvent(false);
    }
  };

  // Filtered venues
  const filteredVenues = venues.filter((v) => {
    const matchesBuilding =
      buildingFilter === 'all' || v.building.toLowerCase() === buildingFilter.toLowerCase();
    const matchesSearch =
      v.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      v.building.toLowerCase().includes(searchFilter.toLowerCase()) ||
      (v.room_number && v.room_number.toLowerCase().includes(searchFilter.toLowerCase()));
    return matchesBuilding && matchesSearch;
  });

  const selectedVenueObj = venues.find((v) => v.id === selectedVenueId);

  if (authLoading) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center px-4 py-12">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-medium text-text-muted">Loading campus venue registry...</p>
        </div>
      </main>
    );
  }

  if (!isAuthenticated || !isAuthorized) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-lg items-center justify-center px-4 py-12">
        <div className="rounded-xl border border-border bg-surface p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-danger/10 text-danger">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="font-display text-xl font-bold text-text">Access Restricted</h2>
          <p className="mt-2 text-sm text-text-muted">
            Managing university facilities and booking reservations requires executive permissions.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              href="/login"
              className="w-full rounded-md bg-primary py-2.5 text-xs font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
            >
              Sign In with Authorized Account
            </Link>
            <Link
              href="/"
              className="w-full rounded-md border border-border bg-surface py-2.5 text-xs font-semibold text-text hover:bg-surface-raised"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs text-text-muted">
        <Link href="/" className="hover:text-text">
          Home
        </Link>
        <span>/</span>
        <Link href="/admin/members" className="hover:text-text">
          Admin
        </Link>
        <span>/</span>
        <span className="font-medium text-text">Venue Registry</span>
      </nav>

      {/* Page Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-0.5 text-xs font-medium text-primary">
            <Building2 className="h-3.5 w-3.5" />
            <span>M10 Campus Facility Registry</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-text sm:text-3xl">
            Campus Venue Registry & Double-Booking Prevention
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            PostgreSQL btree_gist mathematical conflict exclusion with automated schedule verification.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void fetchVenues()}
            className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-xs font-semibold text-text shadow-sm hover:bg-surface-raised"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingVenueId(null);
              setVenueForm(defaultVenueForm);
              setModalError(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Venue</span>
          </button>
        </div>
      </div>

      {/* Mode Navigation Tabs */}
      <div className="mt-6 flex border-b border-border">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`flex items-center gap-2 border-b-2 px-6 py-3 text-sm font-semibold transition-colors ${
            activeTab === 'catalog'
              ? 'border-primary text-primary'
              : 'border-transparent text-text-muted hover:text-text'
          }`}
        >
          <Building2 className="h-4 w-4" />
          <span>Campus Venues ({venues.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('detector')}
          className={`flex items-center gap-2 border-b-2 px-6 py-3 text-sm font-semibold transition-colors ${
            activeTab === 'detector'
              ? 'border-primary text-primary'
              : 'border-transparent text-text-muted hover:text-text'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>Live Conflict Detector & Booking</span>
        </button>
      </div>

      {/* TAB 1: VENUES CATALOG */}
      {activeTab === 'catalog' && (
        <VenuesCatalogTab
          venues={venues}
          filteredVenues={filteredVenues}
          loadingVenues={loadingVenues}
          searchFilter={searchFilter}
          setSearchFilter={setSearchFilter}
          buildingFilter={buildingFilter}
          setBuildingFilter={setBuildingFilter}
          onSelectVenueForDetector={(venueId) => {
            setSelectedVenueId(venueId);
            setActiveTab('detector');
          }}
          onOpenEdit={handleOpenEdit}
        />
      )}

      {/* TAB 2: LIVE CONFLICT DETECTOR & BOOKING */}
      {activeTab === 'detector' && (
        <VenueConflictDetectorTab
          venues={venues}
          selectedVenueId={selectedVenueId}
          setSelectedVenueId={setSelectedVenueId}
          selectedVenueObj={selectedVenueObj}
          startTime={startTime}
          setStartTime={setStartTime}
          endTime={endTime}
          setEndTime={setEndTime}
          checkingConflict={checkingConflict}
          conflictResult={conflictResult}
          setConflictResult={setConflictResult}
          conflictError={conflictError}
          onCheckConflict={handleCheckConflict}
          eventTitle={eventTitle}
          setEventTitle={setEventTitle}
          eventSlug={eventSlug}
          setEventSlug={setEventSlug}
          eventCategory={eventCategory}
          setEventCategory={setEventCategory}
          eventCapacity={eventCapacity}
          setEventCapacity={setEventCapacity}
          eventDesc={eventDesc}
          setEventDesc={setEventDesc}
          bookingEvent={bookingEvent}
          bookingSuccess={bookingSuccess}
          onBookEvent={handleBookEvent}
        />
      )}

      {/* CREATE / EDIT VENUE MODAL */}
      <VenueFormModal
        isOpen={isModalOpen}
        editingVenueId={editingVenueId}
        venueForm={venueForm}
        setVenueForm={setVenueForm}
        submittingVenue={submittingVenue}
        modalError={modalError}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveVenue}
        onToggleAvCapability={toggleAvCapability}
      />
    </main>
  );
}
