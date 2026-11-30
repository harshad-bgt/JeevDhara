import React, { useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api';
import JeevDharaLoader from './JeevDharaLoader';
import {
  MapPin,
  Plus,
  Minus,
  Maximize2,
  Minimize2,
  RotateCcw,
  Scan,
  AlertCircle,
} from 'lucide-react';

const DEFAULT_CENTER = [20.5937, 78.9629]; // India overview
const DEFAULT_ZOOM = 5;

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const LiveDonorMap = ({
  donors: propDonors,
  institutions: propInstitutions,
  loading: propLoading,
  error: propError,
  selectedCentreId = null,
  onSelectCentre = null,
  onResetFilters = null,
}) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const layersRef = useRef({ clusterLayer: null, heatLayer: null, radarLayer: null });
  const institutionMarkersRef = useRef(new Map());
  const networkBoundsRef = useRef(null);

  const isControlled = propDonors !== undefined && propInstitutions !== undefined;

  const [internalDonors, setInternalDonors] = useState([]);
  const [internalInstitutions, setInternalInstitutions] = useState([]);
  const [internalRequests, setInternalRequests] = useState([]);
  const [internalLoading, setInternalLoading] = useState(!isControlled);
  const [internalError, setInternalError] = useState(null);

  const [mapReady, setMapReady] = useState(false);
  const [viewMode, setViewMode] = useState('cluster'); // 'cluster' | 'radar' | 'heatmap'
  const [layerFilter, setLayerFilter] = useState('all'); // 'all' | 'donors' | 'hospitals' | 'bloodbanks'
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tileError, setTileError] = useState(false);

  const rawDonors = isControlled ? propDonors : internalDonors;
  const rawInstitutions = isControlled ? propInstitutions : internalInstitutions;
  const loading = isControlled ? Boolean(propLoading) : internalLoading;
  const error = isControlled ? propError : internalError;

  const donors = useMemo(() => {
    if (layerFilter === 'hospitals' || layerFilter === 'bloodbanks') return [];
    if (layerFilter === 'donors') return rawDonors.filter((d) => d.isAvailable !== false);
    return rawDonors;
  }, [rawDonors, layerFilter]);

  const institutions = useMemo(() => {
    if (layerFilter === 'donors') return [];
    if (layerFilter === 'hospitals') return rawInstitutions.filter((i) => i.role === 'hospital');
    if (layerFilter === 'bloodbanks') return rawInstitutions.filter((i) => i.role === 'bloodbank');
    return rawInstitutions;
  }, [rawInstitutions, layerFilter]);

  // Standalone fetch only when not controlled by NetworkSection
  useEffect(() => {
    if (isControlled) return;
    let mounted = true;
    const fetchData = async () => {
      try {
        const [donorsRes, requestsRes] = await Promise.all([
          api.get('/donors/live'),
          api.get('/requests/active').catch(() => ({ data: { success: true, requests: [] } })),
        ]);
        if (!mounted) return;
        if (donorsRes.data?.success) {
          setInternalDonors(donorsRes.data.donors || []);
          setInternalInstitutions(donorsRes.data.institutions || []);
        }
        if (requestsRes.data?.success) {
          setInternalRequests(requestsRes.data.requests || []);
        }
      } catch (err) {
        if (!mounted) return;
        setInternalError(err.message || 'Unable to load the live network. Please try again.');
      } finally {
        if (mounted) setInternalLoading(false);
      }
    };
    fetchData();
    return () => {
      mounted = false;
    };
  }, [isControlled]);

  // Escape key closes fullscreen
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  // Invalidate Leaflet size when fullscreen toggles
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const timer = setTimeout(() => map.invalidateSize(), 180);
    return () => clearTimeout(timer);
  }, [isFullscreen]);

  // Load Leaflet + Plugins and initialize map
  useEffect(() => {
    if (mapInstanceRef.current) return;
    let cancelled = false;

    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    const loadDependencies = async () => {
      if (!window.L) {
        await new Promise((resolve) => {
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
          script.onload = resolve;
          document.head.appendChild(script);
        });
      }

      if (!document.getElementById('leaflet-cluster-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-cluster-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css';
        document.head.appendChild(link);
      }

      if (!window.L.markerClusterGroup) {
        await new Promise((resolve) => {
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js';
          script.onload = resolve;
          document.head.appendChild(script);
        });
      }

      if (!window.L.heatLayer) {
        await new Promise((resolve) => {
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/leaflet.heat@0.2.0/dist/leaflet-heat.js';
          script.onload = resolve;
          document.head.appendChild(script);
        });
      }

      return window.L;
    };

    loadDependencies().then((L) => {
      if (cancelled || !mapRef.current || mapInstanceRef.current) return;

      const map = L.map(mapRef.current, {
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        zoomControl: false, // Using custom dark editorial controls
        scrollWheelZoom: true,
        attributionControl: true,
      });

      // Primary free dark raster basemap (no API key, no watermark)
      const esriDark = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: '&copy; OpenStreetMap contributors &copy; Esri',
          maxZoom: 18,
        }
      );

      let switchedToOsmFallback = false;
      let failedTileCount = 0;

      esriDark.on('tileerror', () => {
        failedTileCount += 1;
        if (!switchedToOsmFallback && failedTileCount >= 3) {
          switchedToOsmFallback = true;
          map.removeLayer(esriDark);
          const osmFallback = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19,
          });
          let osmErrors = 0;
          osmFallback.on('tileerror', () => {
            osmErrors += 1;
            if (osmErrors >= 4) setTileError(true);
          });
          osmFallback.on('tileload', () => setTileError(false));
          osmFallback.addTo(map);
          tileLayerRef.current = osmFallback;
          map.getPane('tilePane')?.classList.add('osm-dark-filter');
        }
      });

      esriDark.on('tileload', () => {
        setTileError(false);
      });

      esriDark.addTo(map);
      tileLayerRef.current = esriDark;
      mapInstanceRef.current = map;
      setMapReady(true);

      setTimeout(() => map.invalidateSize(), 200);
    });

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const hasLocations = useMemo(
    () =>
      donors.some((d) => d.coordinates?.lat && d.coordinates?.lng) ||
      institutions.some((i) => i.coordinates?.lat && i.coordinates?.lng),
    [donors, institutions]
  );

  // Render markers & clusters whenever data, selection, or viewMode changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const L = window.L;
    if (!mapReady || !map || !L) return;

    if (layersRef.current.clusterLayer) map.removeLayer(layersRef.current.clusterLayer);
    if (layersRef.current.heatLayer) map.removeLayer(layersRef.current.heatLayer);
    if (layersRef.current.radarLayer) map.removeLayer(layersRef.current.radarLayer);
    institutionMarkersRef.current.clear();

    const createDonorIcon = (bloodGroup, isAvailable) => {
      const bg = isAvailable ? '#E32636' : '#27272A';
      const border = isAvailable ? '#FF6B78' : '#52525B';
      const glow = isAvailable ? '0 0 12px rgba(227,38,54,0.55)' : 'none';
      const dotColor = isAvailable ? '#20B8A5' : '#71717A';
      const label = escapeHtml(bloodGroup || 'O+');

      const html = `
        <div style="position:relative;width:32px;height:36px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 4px 10px rgba(0,0,0,0.65));">
          <div style="width:30px;height:30px;border-radius:50% 50% 50% 6px;transform:rotate(-45deg);background:${bg};border:1.5px solid ${border};box-shadow:${glow};display:flex;align-items:center;justify-content:center;">
            <span style="transform:rotate(45deg);color:#FFFFFF;font-size:10px;font-weight:800;letter-spacing:-0.02em;">${label}</span>
          </div>
          <span style="position:absolute;top:0;right:0;width:8px;height:8px;border-radius:50%;background:${dotColor};border:1.5px solid #050505;"></span>
        </div>
      `;

      return L.divIcon({
        html,
        className: 'jd-donor-marker',
        iconSize: [32, 36],
        iconAnchor: [16, 34],
        popupAnchor: [0, -30],
      });
    };

    const createInstitutionIcon = (role, isSelected) => {
      const isHospital = role === 'hospital';
      const bg = isHospital ? '#20B8A5' : '#0F9D8A';
      const ring = isSelected ? '0 0 0 4px rgba(245,245,245,0.35), 0 0 18px rgba(32,184,165,0.75)' : '0 4px 12px rgba(0,0,0,0.6)';
      const iconSvg = isHospital
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#050505" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v12"/><path d="M6 12h12"/></svg>'
        : '<svg width="15" height="15" viewBox="0 0 24 24" fill="#050505"><path d="M12 2.5C12 2.5 6 9.5 6 14a6 6 0 0 0 12 0c0-4.5-6-11.5-6-11.5z"/></svg>';

      const html = `
        <div style="width:32px;height:32px;border-radius:10px;background:${bg};border:1.5px solid #F5F5F5;box-shadow:${ring};display:flex;align-items:center;justify-content:center;">
          ${iconSvg}
        </div>
      `;

      return L.divIcon({
        html,
        className: 'jd-inst-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16],
      });
    };

    const bounds = [];

    const addDonorMarkers = (targetLayer) => {
      donors.forEach((donor) => {
        if (!donor.coordinates?.lat || !donor.coordinates?.lng) return;
        const icon = createDonorIcon(donor.bloodGroup || 'O+', donor.isAvailable !== false);
        const availText = donor.isAvailable !== false ? 'Available' : 'Unavailable';
        const availColor = donor.isAvailable !== false ? '#20B8A5' : '#A1A1AA';
        const maskedName = escapeHtml(donor.name || 'Verified Donor');
        const approxZone = escapeHtml(donor.location || 'Approximate Zone');
        const bg = escapeHtml(donor.bloodGroup || 'O+');

        const popupHtml = `
          <div style="min-width:190px;color:#F5F5F5;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
              <span style="background:#E32636;color:#fff;font-weight:800;padding:3px 9px;border-radius:6px;font-size:12px;">${bg}</span>
              <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:${availColor};">${availText}</span>
            </div>
            <div style="font-size:13px;font-weight:600;margin-bottom:3px;">${maskedName}</div>
            <div style="font-size:11px;color:#A1A1AA;">Zone: ${approxZone}</div>
            <div style="font-size:10px;color:#71717A;margin-top:6px;border-top:1px solid rgba(255,255,255,0.08);padding-top:6px;">
              Approximate location only. Exact donor address is protected.
            </div>
          </div>
        `;

        const marker = L.marker([donor.coordinates.lat, donor.coordinates.lng], {
          icon,
          _entityType: 'donor',
        }).bindPopup(popupHtml, { closeButton: true, maxWidth: 240 });

        targetLayer.addLayer(marker);
        bounds.push([donor.coordinates.lat, donor.coordinates.lng]);
      });
    };

    const addInstitutionMarkers = (targetLayer) => {
      institutions.forEach((inst) => {
        if (!inst.coordinates?.lat || !inst.coordinates?.lng) return;
        const isSelected = selectedCentreId === inst._id;
        const icon = createInstitutionIcon(inst.role, isSelected);
        const name = escapeHtml(inst.hospitalName || inst.bloodBankName || inst.name || 'Centre');
        const typeLabel = inst.role === 'hospital' ? 'Hospital' : 'Blood Bank';
        const badgeColor = inst.role === 'hospital' ? '#20B8A5' : '#0F9D8A';
        const loc = escapeHtml(inst.location || 'Verified Location');
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${inst.coordinates.lat},${inst.coordinates.lng}`;

        let inventoryHtml =
          '<div style="font-size:11px;color:#71717A;margin-top:6px;">No current unit counts reported</div>';
        if (inst.availableUnits && Object.keys(inst.availableUnits).length > 0) {
          const entries = Object.entries(inst.availableUnits).filter(([, c]) => Number(c) > 0);
          if (entries.length > 0) {
            inventoryHtml =
              '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:8px;">' +
              entries
                .map(
                  ([bg, count]) =>
                    `<div style="text-align:center;background:#1A1A1E;padding:4px 2px;border-radius:6px;border:1px solid rgba(255,255,255,0.08);"><div style="font-size:10px;font-weight:700;color:#E32636;">${escapeHtml(bg)}</div><div style="font-size:11px;font-weight:700;color:#F5F5F5;">${Number(count)}</div></div>`
                )
                .join('') +
              '</div>';
          }
        }

        const popupHtml = `
          <div style="min-width:210px;color:#F5F5F5;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
              <span style="background:${badgeColor};color:#050505;font-weight:800;padding:2px 8px;border-radius:999px;font-size:10px;text-transform:uppercase;">${typeLabel}</span>
              <span style="font-size:10px;color:#20B8A5;font-weight:600;">Active</span>
            </div>
            <div style="font-size:14px;font-weight:700;line-height:1.3;">${name}</div>
            <div style="font-size:11px;color:#A1A1AA;margin-top:2px;">${loc}</div>
            ${inventoryHtml}
            <div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);display:flex;justify-content:flex-end;">
              <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" style="color:#20B8A5;font-size:11px;font-weight:700;text-decoration:none;text-transform:uppercase;letter-spacing:0.08em;">Directions &rarr;</a>
            </div>
          </div>
        `;

        const marker = L.marker([inst.coordinates.lat, inst.coordinates.lng], {
          icon,
          zIndexOffset: isSelected ? 900 : 500,
          _entityType: 'institution',
        }).bindPopup(popupHtml, { closeButton: true, maxWidth: 260 });

        if (onSelectCentre) {
          marker.on('click', () => onSelectCentre(inst._id));
        }

        targetLayer.addLayer(marker);
        institutionMarkersRef.current.set(inst._id, marker);
        bounds.push([inst.coordinates.lat, inst.coordinates.lng]);
      });
    };

    if (viewMode === 'cluster') {
      const clusterGroup = L.markerClusterGroup({
        chunkedLoading: true,
        maxClusterRadius: 48,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        iconCreateFunction: (cluster) => {
          const children = cluster.getAllChildMarkers();
          const donorCount = children.filter((m) => m.options._entityType === 'donor').length;
          const instCount = children.length - donorCount;
          const isInstHeavy = instCount >= donorCount;
          const accent = isInstHeavy ? '#20B8A5' : '#E32636';
          const glow = isInstHeavy ? 'rgba(32,184,165,0.35)' : 'rgba(227,38,54,0.38)';
          const count = cluster.getChildCount();

          return L.divIcon({
            html: `<div style="width:38px;height:38px;border-radius:50%;background:#111114;border:2px solid ${accent};box-shadow:0 0 16px ${glow};display:flex;align-items:center;justify-content:center;color:#F5F5F5;font-size:12px;font-weight:800;">${count}</div>`,
            className: 'jd-cluster-wrapper',
            iconSize: [38, 38],
          });
        },
      });
      addDonorMarkers(clusterGroup);
      addInstitutionMarkers(clusterGroup);
      map.addLayer(clusterGroup);
      layersRef.current.clusterLayer = clusterGroup;
    } else if (viewMode === 'heatmap') {
      const heatData = donors
        .filter((d) => d.coordinates?.lat && d.coordinates?.lng)
        .map((d) => [d.coordinates.lat, d.coordinates.lng, d.isAvailable !== false ? 1.0 : 0.35]);

      const heatLayer = L.heatLayer(heatData, {
        radius: 26,
        blur: 20,
        maxZoom: 15,
        max: 1.0,
        gradient: { 0.3: '#781D2A', 0.65: '#E32636', 1.0: '#FF6B78' },
      });
      map.addLayer(heatLayer);
      layersRef.current.heatLayer = heatLayer;
      heatData.forEach((pt) => bounds.push([pt[0], pt[1]]));
    } else {
      const radarGroup = L.layerGroup();
      addDonorMarkers(radarGroup);
      addInstitutionMarkers(radarGroup);

      internalRequests.forEach((req) => {
        if (!req.coordinates?.lat || !req.coordinates?.lng) return;
        L.circle([req.coordinates.lat, req.coordinates.lng], {
          radius: 10000,
          color: '#E32636',
          weight: 1,
          opacity: 0.6,
          fillColor: '#E32636',
          fillOpacity: 0.06,
          dashArray: '4, 8',
        }).addTo(radarGroup);
        bounds.push([req.coordinates.lat, req.coordinates.lng]);
      });

      map.addLayer(radarGroup);
      layersRef.current.radarLayer = radarGroup;
    }

    if (bounds.length > 0) {
      const b = L.latLngBounds(bounds);
      networkBoundsRef.current = b;
      if (!selectedCentreId) {
        map.fitBounds(b, { padding: [44, 44], maxZoom: 12 });
      }
    } else {
      networkBoundsRef.current = null;
    }
  }, [mapReady, donors, institutions, internalRequests, viewMode, selectedCentreId, onSelectCentre]);

  // Smoothly fly to selected institution and open its popup
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedCentreId) return;
    const targetInst = institutions.find((i) => i._id === selectedCentreId);
    if (!targetInst?.coordinates?.lat || !targetInst?.coordinates?.lng) return;

    map.flyTo([targetInst.coordinates.lat, targetInst.coordinates.lng], 13, {
      duration: 0.75,
    });
    const marker = institutionMarkersRef.current.get(selectedCentreId);
    if (marker) {
      setTimeout(() => {
        try {
          marker.openPopup();
        } catch {
          // Marker may be inside a collapsed cluster until flyTo finishes
        }
      }, 450);
    }
  }, [selectedCentreId, institutions]);

  const handleFitNetwork = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (networkBoundsRef.current) {
      map.fitBounds(networkBoundsRef.current, { padding: [44, 44], maxZoom: 12 });
    } else {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
    }
  };

  const handleResetView = () => {
    if (onResetFilters) onResetFilters();
    handleFitNetwork();
  };

  return (
    <div
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#050505] p-4 sm:p-6 flex flex-col'
          : 'p-4 sm:p-5 flex flex-col h-full'
      } space-y-3`}
    >
      {/* Map Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MapPin className="w-4 h-4 text-[#E32636]" />
          <h3 className="font-display text-base sm:text-lg font-medium text-[#F5F5F5]">
            Live Network Map
          </h3>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 bg-[#171717] p-1 rounded-full border border-white/[0.08]">
            {[
              { id: 'cluster', label: 'Clusters' },
              { id: 'radar', label: 'Radar' },
              { id: 'heatmap', label: 'Heatmap' },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className={`px-3 py-1 text-[11px] font-semibold uppercase tracking-wider rounded-full transition-colors cursor-pointer ${
                  viewMode === mode.id
                    ? 'bg-[#E32636] text-white'
                    : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Map Viewport */}
      <div
        className={`relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#09090b] ${
          isFullscreen ? 'flex-1 min-h-[380px]' : 'h-[340px] sm:h-[430px] lg:flex-1 lg:min-h-[430px]'
        }`}
      >
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center z-20 bg-[#050505]/85 backdrop-blur-sm">
            <JeevDharaLoader size="sm" message="Connecting lives..." />
          </div>
        )}

        {!loading && error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-20 bg-[#050505]/90 p-6 text-center gap-3">
            <AlertCircle className="w-7 h-7 text-[#E32636]" />
            <p className="text-sm text-[#F5F5F5]">
              Unable to load the live network. Please try again.
            </p>
          </div>
        )}

        {!loading && !error && !hasLocations && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-20 bg-[#050505]/80 p-6 text-center gap-3 pointer-events-auto">
            <p className="text-sm text-[#A1A1AA]">No locations found for this filter.</p>
            {onResetFilters && (
              <button
                type="button"
                onClick={handleResetView}
                className="rounded-full border border-white/15 px-4 py-1.5 text-xs uppercase tracking-wider text-[#F5F5F5] hover:border-[#E32636] cursor-pointer"
              >
                Reset Filter
              </button>
            )}
          </div>
        )}

        {tileError && (
          <div className="absolute top-3 left-3 z-20 rounded-lg bg-[#171717]/95 border border-[#E32636]/40 px-3 py-1.5 text-[11px] text-[#FCA5A5]">
            Map tiles are temporarily unavailable.
          </div>
        )}

        {/* Floating Map Layer Selector (Top-Left Dark GIS Panel) */}
        <div className="absolute top-3 left-3 z-[400] flex flex-col gap-1 rounded-xl bg-[#121215]/90 backdrop-blur-md border border-white/15 p-1.5 shadow-xl">
          {[
            { id: 'all', label: 'Show All', dot: '#F5F5F5' },
            { id: 'donors', label: 'Available Donors', dot: '#E32636' },
            { id: 'hospitals', label: 'Hospitals', dot: '#20B8A5' },
            { id: 'bloodbanks', label: 'Blood Banks', dot: '#26B879' },
          ].map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => setLayerFilter(layer.id)}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer text-left ${
                layerFilter === layer.id
                  ? 'bg-white/15 text-[#F5F5F5]'
                  : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: layer.dot }}
              />
              <span>{layer.label}</span>
            </button>
          ))}
        </div>

        {/* Custom Dark Map Controls */}
        <div className="absolute top-3 right-3 z-[400] flex flex-col gap-1.5">
          <button
            type="button"
            title="Zoom in"
            aria-label="Zoom in"
            onClick={() => mapInstanceRef.current?.zoomIn()}
            className="w-8 h-8 rounded-lg bg-[#121215]/90 border border-white/15 text-[#F5F5F5] hover:border-[#E32636] flex items-center justify-center cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Zoom out"
            aria-label="Zoom out"
            onClick={() => mapInstanceRef.current?.zoomOut()}
            className="w-8 h-8 rounded-lg bg-[#121215]/90 border border-white/15 text-[#F5F5F5] hover:border-[#E32636] flex items-center justify-center cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Fit to network"
            aria-label="Fit to network"
            onClick={handleFitNetwork}
            className="w-8 h-8 rounded-lg bg-[#121215]/90 border border-white/15 text-[#F5F5F5] hover:border-[#20B8A5] flex items-center justify-center cursor-pointer"
          >
            <Scan className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Reset map view"
            aria-label="Reset map view"
            onClick={handleResetView}
            className="w-8 h-8 rounded-lg bg-[#121215]/90 border border-white/15 text-[#F5F5F5] hover:border-[#E32636] flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
            onClick={() => setIsFullscreen((prev) => !prev)}
            className="w-8 h-8 rounded-lg bg-[#121215]/90 border border-white/15 text-[#F5F5F5] hover:border-[#20B8A5] flex items-center justify-center cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div ref={mapRef} style={{ width: '100%', height: '100%', zIndex: 1 }} />
      </div>

      {/* Concise Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] text-[#A1A1AA]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E32636]" />
            Donor (Available)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#20B8A5]" />
            Hospital
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#0F9D8A]" />
            Blood Bank
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#3F3F46] border border-[#71717A]" />
            Unavailable
          </span>
        </div>
        <span className="text-[10px] text-[#71717A]">
          Donor coordinates are privacy-masked
        </span>
      </div>
    </div>
  );
};

export default LiveDonorMap;
