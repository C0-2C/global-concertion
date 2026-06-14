/**
 * countryMap.ts
 * Manual override map: normalized AQUASTAT country name → ISO3 code.
 * Keys should be the result of normalizeName() applied to the raw AQUASTAT "Area" string.
 */

export const COUNTRY_NAME_TO_ISO3: Record<string, string> = {
  // AQUASTAT uses these names; World Bank uses different ones
  "united states of america": "USA",
  "russian federation": "RUS",
  "iran (islamic republic of)": "IRN",
  "iran islamic republic of": "IRN",
  "republic of korea": "KOR",
  "democratic people's republic of korea": "PRK",
  "democratic peoples republic of korea": "PRK",
  "viet nam": "VNM",
  "bolivia (plurinational state of)": "BOL",
  "bolivia plurinational state of": "BOL",
  "venezuela (bolivarian republic of)": "VEN",
  "venezuela bolivarian republic of": "VEN",
  "united republic of tanzania": "TZA",
  "türkiye": "TUR",
  "turkiye": "TUR",
  "turkey": "TUR",
  "egypt": "EGY",
  "syrian arab republic": "SYR",
  "czechia": "CZE",
  "czech republic": "CZE",
  "slovakia": "SVK",
  "republic of moldova": "MDA",
  "moldova republic of": "MDA",
  "lao people's democratic republic": "LAO",
  "lao peoples democratic republic": "LAO",
  "brunei darussalam": "BRN",
  "united kingdom of great britain and northern ireland": "GBR",
  "united kingdom": "GBR",
  "hong kong": "HKG",
  "hong kong special administrative region": "HKG",
  "china, hong kong sar": "HKG",
  "congo": "COG",
  "democratic republic of the congo": "COD",
  "china, mainland": "CHN",
  "china mainland": "CHN",
  "taiwan": "TWN",
  "taiwan province of china": "TWN",
  "south korea": "KOR",
  "north korea": "PRK",
  "vietnam": "VNM",
  "bolivia": "BOL",
  "venezuela": "VEN",
  "tanzania": "TZA",
  "moldova": "MDA",
  "laos": "LAO",
  "brunei": "BRN",
  "syria": "SYR",
  "iran": "IRN",
  "russia": "RUS",
  "united states": "USA",
  "south africa": "ZAF",
  "saudi arabia": "SAU",
  "united arab emirates": "ARE",
  "korea, republic of": "KOR",
  "korea republic of": "KOR",
  "korea, dem. people's rep.": "PRK",
};

/**
 * Normalize a country name for fuzzy matching:
 * - lowercase
 * - remove leading/trailing whitespace
 * - collapse multiple spaces
 * - remove common punctuation that differs between sources
 */
export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[,\.]/g, "")
    .replace(/'/g, "'") // smart quotes → straight
    .replace(/'/g, "'");
}

/**
 * Given a raw AQUASTAT area name, try to resolve it to an ISO3 code.
 * First tries the manual override map, then falls back to returning null.
 */
export function resolveAquastatName(rawName: string): string | null {
  const normalized = normalizeName(rawName);
  return COUNTRY_NAME_TO_ISO3[normalized] ?? null;
}
