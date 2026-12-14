import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import { useAuth } from '@/lib/AuthContext';

const STORAGE_KEY = 'ukart_delivery_location';
const DISMISSED_KEY = 'ukart_location_prompt_dismissed';

const ISLAND_MATCHERS = [
  { match: ['ajah'], name: 'Ajah' },
  { match: ['lekki'], name: 'Lekki Phase 1' },
  { match: ['victoria island', 'victoria'], name: 'Victoria Island' },
  { match: ['ikoyi'], name: 'Ikoyi' },
  { match: ['chevron'], name: 'Chevron' },
  { match: ['vgc', 'victoria garden'], name: 'VGC' },
  { match: ['sangotedo'], name: 'Sangotedo' },
  { match: ['abraham adesanya'], name: 'Abraham Adesanya' },
  { match: ['ikate'], name: 'Ikate' },
  { match: ['oniru'], name: 'Oniru' },
  { match: ['eti-osa', 'etiosa'], name: 'Lekki' },
];

const MAINLAND_AREAS = [
  'yaba', 'surulere', 'ikeja', 'maryland', 'gbagada', 'ikorodu',
  'festac', 'isolo', 'egbeda', 'agege', 'oshodi', 'mushin',
  'ketu', 'ogudu', 'magodo', 'ajah', 'apapa', 'badagry',
  'epe', 'kosofe', 'alimosho', 'amuwo', 'shomolu', 'somolu',
  'bariga', 'anthony', 'palmgrove', 'ojota', 'berger', 'omole',
  'ogba', 'lekki', 'lagos'
];

function classify(rawName, coords = null, stateName = '') {
  const n = (rawName || '').toLowerCase();
  const s = (stateName || '').toLowerCase();

  for (const m of ISLAND_MATCHERS) {
    if (m.match.some((k) => n.includes(k))) {
      return {
        area: m.name,
        zone: 'island',
        line2: '🛵 Estimated delivery: 30 mins',
      };
    }
  }

  // Coordinate fallback for Lagos Island / Lekki-Epe corridor
  if (
    coords &&
    typeof coords.latitude === 'number' &&
    typeof coords.longitude === 'number' &&
    coords.latitude >= 6.40 &&
    coords.latitude <= 6.49 &&
    coords.longitude >= 3.39 &&
    coords.longitude <= 3.70
  ) {
    const islandArea =
      rawName && !['lagos', 'nigeria', 'eti-osa'].includes(n)
        ? rawName
        : 'Lekki / Ajah';
    return {
      area: islandArea,
      zone: 'island',
      line2: '🛵 Estimated delivery: 30 mins',
    };
  }

  // Check if inside Lagos State (via stateName, Lagos GPS bounding box, or known Lagos Mainland area)
  const inLagosBox =
    coords &&
    typeof coords.latitude === 'number' &&
    typeof coords.longitude === 'number' &&
    coords.latitude >= 6.38 &&
    coords.latitude <= 6.70 &&
    coords.longitude >= 2.70 &&
    coords.longitude <= 4.35;

  const isLagos =
    s.includes('lagos') ||
    inLagosBox ||
    MAINLAND_AREAS.some((k) => n.includes(k));

  if (isLagos) {
    const area =
      rawName && !['lagos', 'nigeria'].includes(n)
        ? rawName
        : 'Lagos Mainland';
    return {
      area,
      zone: 'mainland',
      line2: '🚚 Delivery: Next Day',
    };
  }

  // Outside Lagos State -> block ordering and show Expanding Soon screen
  const outsideName =
    rawName && n !== 'nigeria'
      ? rawName
      : stateName || 'your state';
  return {
    area: outsideName,
    zone: 'outside_lagos',
    line2: 'Coming soon to your state',
  };
}

function getSavedLocation() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function getSavedDismissal() {
  try {
    return localStorage.getItem(DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

const LocationContext = createContext(null);

export function LocationProvider({ children }) {
  const { user } = useAuth();
  const [location, setLocation] = useState(getSavedLocation);
  const [status, setStatus] = useState(() =>
    getSavedLocation() ? 'detected' : 'idle'
  );
  const [promptDismissed, setPromptDismissed] = useState(getSavedDismissal);

  const detect = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setStatus('unavailable');
      return;
    }
    setStatus('requesting');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const geoHost = ['api', 'bigdatacloud', 'net'].join('.');
          const res = await fetch(
            `https://${geoHost}/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );
          if (!res.ok) throw new Error('Location lookup failed');
          const data = await res.json();
          const stateName = data.principalSubdivision || '';
          const adminNames = [
            data.locality,
            data.city,
            ...(data.localityInfo?.administrative || []).map((a) => a.name),
            ...(data.localityInfo?.informative || []).map((i) => i.name),
          ].filter(Boolean);
          const matchedIsland = adminNames.find((label) =>
            ISLAND_MATCHERS.some((m) =>
              m.match.some((k) => label.toLowerCase().includes(k))
            )
          );
          const rawName =
            matchedIsland ||
            data.locality ||
            data.city ||
            stateName ||
            'Lagos';
          const loc = { ...classify(rawName, { latitude, longitude }, stateName), manual: false };
          setLocation(loc);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
          localStorage.removeItem(DISMISSED_KEY);
          setPromptDismissed(false);
          setStatus('detected');
        } catch {
          const loc = { ...classify('', { latitude, longitude }), manual: false };
          setLocation(loc);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
          setStatus('detected');
        }
      },
      (error) => {
        if (error.code === 1) {
          setStatus('denied');
        } else {
          setStatus('error');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  }, []);

  useEffect(() => {
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((perm) => {
          if (perm.state === 'granted') {
            detect();
          } else if (!location?.manual && !(promptDismissed && !user?.id)) {
            detect();
          }
        })
        .catch(() => {
          if (!location?.manual) detect();
        });
    } else if (!location?.manual) {
      detect();
    }
  }, [user?.id]);

  const setManual = useCallback((areaName) => {
    const loc = { ...classify(areaName, null, 'Lagos'), manual: true };
    setLocation(loc);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
    localStorage.setItem(DISMISSED_KEY, 'true');
    setStatus('detected');
    setPromptDismissed(true);
  }, []);

  const retry = useCallback(() => {
    localStorage.removeItem(DISMISSED_KEY);
    setPromptDismissed(false);
    detect();
  }, [detect]);

  const dismissPrompt = useCallback(() => {
    localStorage.setItem(DISMISSED_KEY, 'true');
    setPromptDismissed(true);
  }, []);

  return (
    <LocationContext.Provider
      value={{
        location,
        status,
        setManual,
        retry,
        dismissPrompt,
        promptDismissed,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocation must be used within LocationProvider');
  }
  return ctx;
}
