export interface GeocodeResult {
  displayName: string;
  lat: number;
  lng: number;
}

export async function geocodeAddress(query: string): Promise<GeocodeResult[]> {
  const q = query.trim();
  if (!q) return [];

  // 1. Try Photon (Komoot) directly - CORS enabled, free, no API key required
  try {
    const res = await fetch(
      `https://photon.komoot.io/api/?limit=5&q=${encodeURIComponent(q)}`
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.features) && data.features.length > 0) {
        return data.features
          .filter((f: any) => Array.isArray(f?.geometry?.coordinates))
          .map((f: any) => {
            const [lng, lat] = f.geometry.coordinates;
            const props = f.properties || {};
            const parts = [props.name, props.city, props.state, props.country].filter(Boolean);
            return {
              displayName: parts.join(', ') || q,
              lat: Number(lat),
              lng: Number(lng)
            };
          });
      }
    }
  } catch {
    // Fallback below
  }

  // 2. Fallback to OpenStreetMap Nominatim directly (CORS enabled, no API key)
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=5&addressdetails=1&q=${encodeURIComponent(q)}`,
      {
        headers: {
          'Accept-Language': 'es'
        }
      }
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data.map((item: any) => ({
          displayName: item.display_name || q,
          lat: Number(item.lat),
          lng: Number(item.lon)
        }));
      }
    }
  } catch {
    // Fallback below
  }

  // 3. Final fallback to local Express proxy if running
  try {
    const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.results)) {
        return data.results;
      }
    }
  } catch {
    // Ignore
  }

  return [];
}

export async function reverseGeocodeCoords(lat: number, lng: number): Promise<string> {
  // 1. Try Photon reverse geocoding directly (CORS enabled, no API key)
  try {
    const res = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`);
    if (res.ok) {
      const data = await res.json();
      const props = data?.features?.[0]?.properties;
      if (props) {
        const label = [props.district || props.suburb || props.name, props.city || props.state]
          .filter(Boolean)
          .join(', ');
        if (label) return label;
      }
    }
  } catch {
    // Fallback below
  }

  // 2. Fallback to Nominatim reverse
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
      { headers: { 'Accept-Language': 'es' } }
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const city =
        addr.suburb ||
        addr.neighbourhood ||
        addr.city ||
        addr.town ||
        addr.village ||
        addr.state ||
        data?.display_name?.split(',').slice(0, 2).join(',');
      if (city) return city;
    }
  } catch {
    // Fallback
  }

  return `Ubicación (${lat.toFixed(3)}, ${lng.toFixed(3)})`;
}
