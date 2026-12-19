export const publicPagePaths = {
  home: '/',
  airportTaxi: '/airport-taxi',
  airportPickup: '/airport-pickup',
  airportDrop: '/airport-drop',
  oneWayTaxi: '/one-way-taxi',
  roundTripTaxi: '/round-trip-taxi',
  localTaxi: '/local-taxi',
  outstationTaxi: '/outstation-taxi',
  gujaratRoutes: '/gujarat-routes',
  fleet: '/fleet',
  sedanRates: '/rates/sedan',
  ertigaRates: '/rates/ertiga',
  kiaCarensRates: '/rates/kia-carens',
  innovaCrystaRates: '/rates/innova-crysta',
  rates: '/rates',
  taxiRoutes: '/taxi-routes',
  about: '/about',
  forDrivers: '/for-drivers',
  contact: '/contact',
  faq: '/faq',
  bookTaxi: '/book-taxi',
  privacyPolicy: '/privacy-policy',
  termsAndConditions: '/terms-and-conditions',
} as const;

export const destinations = [
  ['rajkot-railway-station', 'Rajkot Railway Station', 'A clear city pickup point for arrivals and departures'],
  ['ahmedabad', 'Ahmedabad', 'Airport links, city stays and early departures'],
  ['jamnagar', 'Jamnagar', 'A calm ride toward the Gulf of Kutch'],
  ['dwarka', 'Dwarka', 'Long-distance journeys, planned properly'],
  ['somnath', 'Somnath', 'Temple town transfers with room to breathe'],
  ['vadodara', 'Vadodara', 'A considered connection across central Gujarat'],
  ['bhavnagar', 'Bhavnagar', 'From airport arrivals to coastal Gujarat'],
  ['gandhinagar', 'Gandhinagar', 'Capital city transfers without the guesswork'],
  ['junagadh', 'Junagadh', 'A direct route to the foothills of Girnar'],
  ['porbandar', 'Porbandar', 'West-coast transfers with a driver ready'],
] as const;

// Every declared public page and destination is indexable. Legacy redirects
// and the catch-all page are intentionally excluded from the sitemap.
export const sitemapStaticPaths: string[] = [
  ...Object.values(publicPagePaths),
  ...destinations.map(([slug]) => `/${slug}`),
];
