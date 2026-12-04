export interface SurfSpot {
  id: string;
  name: string;
  city: string;
  region: string;
  lat: number;
  lng: number;
}

export const SURF_SPOTS: SurfSpot[] = [
  {
    id: "hossegor",
    name: "Hossegor",
    city: "Soorts-Hossegor",
    region: "Landes",
    lat: 43.6667,
    lng: -1.4425,
  },
  {
    id: "biarritz",
    name: "Biarritz",
    city: "Biarritz",
    region: "Pays Basque",
    lat: 43.4832,
    lng: -1.5586,
  },
  {
    id: "anglet",
    name: "Anglet",
    city: "Anglet",
    region: "Pays Basque",
    lat: 43.5011,
    lng: -1.5394,
  },
  {
    id: "lacanau",
    name: "Lacanau",
    city: "Lacanau-Océan",
    region: "Gironde",
    lat: 45.0028,
    lng: -1.2019,
  },
  {
    id: "la-torche",
    name: "La Torche",
    city: "Plomeur",
    region: "Finistère",
    lat: 47.8367,
    lng: -4.3547,
  },
  {
    id: "les-sables-dolonne",
    name: "Les Sables-d'Olonne",
    city: "Les Sables-d'Olonne",
    region: "Vendée",
    lat: 46.4964,
    lng: -1.7833,
  },
  {
    id: "etretat",
    name: "Étretat",
    city: "Étretat",
    region: "Seine-Maritime",
    lat: 49.7072,
    lng: 0.2044,
  },
  {
    id: "sete",
    name: "Sète",
    city: "Sète",
    region: "Hérault",
    lat: 43.3975,
    lng: 3.6928,
  },
];

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’-]/g, " ")
    .trim();
}

/**
 * Resolves coordinates for a known French surf spot by spot name or city.
 * Returns null if no predefined spot matches.
 */
export function findSpotInfo(
  spot?: string | null,
  city?: string | null
): SurfSpot | null {
  const candidates = [spot, city].filter((v): v is string => Boolean(v && v.trim()));
  for (const raw of candidates) {
    const query = normalize(raw);
    const match = SURF_SPOTS.find((s) => {
      const nameNorm = normalize(s.name);
      const cityNorm = normalize(s.city);
      return (
        query === nameNorm ||
        query === cityNorm ||
        query.includes(nameNorm) ||
        nameNorm.includes(query) ||
        query.includes(cityNorm)
      );
    });
    if (match) return match;
  }
  return null;
}
