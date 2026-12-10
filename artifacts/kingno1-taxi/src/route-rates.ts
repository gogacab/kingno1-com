export type RouteRate = {
  source: string;
  destination: string;
  kilometres: number;
  rates: {
    Sedan: number;
    Ertiga: number;
    'Kia Carens': number;
    'Innova Crysta': number;
  };
};

type RawRouteRate = [string, string, number, number, number, number, number];

const rawRouteRates: RawRouteRate[] = [
  ['Hirasar Airport', 'Vadodara', 290, 4030, 4730, 6530, 5830],
  ['Hirasar Airport', 'Bharuch', 370, 5070, 5770, 7570, 6870],
  ['Hirasar Airport', 'Nadiad', 235, 3315, 4015, 5815, 5115],
  ['Hirasar Airport', 'Anand', 250, 3510, 4210, 6010, 5310],
  ['Hirasar Airport', 'Dakor', 270, 3770, 4470, 6270, 5570],
  ['Hirasar Airport', 'Khambhat', 220, 3120, 3820, 5620, 4920],
  ['Hirasar Airport', 'Statue of Unity', 415, 5655, 6355, 8155, 7455],
  ['Hirasar Airport', 'Halol', 355, 4875, 5575, 7375, 6675],
  ['Hirasar Airport', 'Kevadiya', 410, 5590, 6290, 8090, 7390],
  ['Hirasar Airport', 'Rajpipla', 395, 5395, 6095, 7895, 7195],
  ['Hirasar Airport', 'Ankleshwar', 380, 5200, 5900, 7700, 7000],
  ['Hirasar Airport', 'Dahej', 360, 4940, 5640, 7440, 6740],
  ['Hirasar Airport', 'Dabhoi', 360, 4940, 5640, 7440, 6740],
  ['Hirasar Airport', 'Surat', 450, 6110, 6810, 8610, 7910],
  ['Hirasar Airport', 'Surat Hazira', 465, 6305, 7005, 8805, 8105],
  ['Hirasar Airport', 'Vyara', 485, 6565, 7265, 9065, 8365],
  ['Hirasar Airport', 'Bardoli', 490, 6630, 7330, 9130, 8430],
  ['Hirasar Airport', 'Songadh', 505, 6825, 7525, 9325, 8625],
  ['Hirasar Airport', 'Navsari', 460, 6240, 6940, 8740, 8040],
  ['Hirasar Airport', 'Bilimora', 492, 6656, 7356, 9156, 8456],
  ['Hirasar Airport', 'Valsad', 515, 6955, 7655, 9455, 8755],
  ['Hirasar Airport', 'Silvasa', 560, 7540, 8240, 10040, 9340],
  ['Hirasar Airport', 'Vapi', 540, 7280, 7980, 9780, 9080],
  ['Hirasar Airport', 'Umargam', 570, 7670, 8370, 10170, 9470],
  ['Hirasar Airport', 'Daman', 540, 7280, 7980, 9780, 9080],
  ['Hirasar Airport', 'Dahanu', 600, 8060, 8760, 10560, 9860],
  ['Hirasar Airport', 'Kosamba', 440, 5980, 6680, 8480, 7780],
  ['Hirasar Airport', 'Mumbai', 700, 9360, 10060, 11860, 11160],
  ['Hirasar Airport', 'Navi Mumbai', 710, 9490, 10190, 11990, 11290],
  ['Hirasar Airport', 'Mehsana', 250, 4010, 4710, 6510, 5810],
  ['Hirasar Airport', 'Unjha', 275, 4385, 5085, 6885, 6185],
  ['Hirasar Airport', 'Kadi', 215, 3055, 3755, 5555, 4855],
  ['Hirasar Airport', 'Patan', 265, 4235, 4935, 6735, 6035],
  ['Hirasar Airport', 'Himatnagar', 315, 4985, 5685, 7485, 6785],
  ['Hirasar Airport', 'Modasa', 324, 5120, 5820, 7620, 6920],
  ['Hirasar Airport', 'Kalol', 245, 3935, 4635, 6435, 5735],
  ['Hirasar Airport', 'Vishnagar', 275, 4385, 5085, 6885, 6185],
  ['Hirasar Airport', 'Siddhpur', 290, 4610, 5310, 7110, 6410],
  ['Hirasar Airport', 'Palanpur', 320, 5060, 5760, 7560, 6860],
  ['Hirasar Airport', 'Deesa', 315, 4985, 5685, 7485, 6785],
  ['Hirasar Airport', 'Idar', 470, 7310, 8010, 9810, 9110],
  ['Hirasar Airport', 'Khedbrahma', 350, 5510, 6210, 8010, 7310],
  ['Hirasar Airport', 'Ambaji', 365, 5735, 6435, 8235, 7535],
  ['Hirasar Airport', 'Abu Road', 370, 5810, 6510, 8310, 7610],
  ['Hirasar Airport', 'Mount Abu', 400, 6260, 6960, 8760, 8060],
  ['Hirasar Airport', 'Dhanera', 365, 5735, 6435, 8235, 7535],
  ['Hirasar Airport', 'Tharad', 325, 5135, 5835, 7635, 6935],
  ['Hirasar Airport', 'Radhanpur', 252, 4040, 4740, 6540, 5840],
  ['Hirasar Airport', 'Harij', 235, 3785, 4485, 6285, 5585],
  ['Hirasar Airport', 'Becharaji', 220, 3560, 4260, 6060, 5360],
  ['Hirasar Airport', 'Gandhinagar', 240, 3380, 4080, 5880, 5180],
  ['Hirasar Airport', 'Mansa', 265, 3705, 4405, 6205, 5505],
  ['Hirasar Airport', 'Talod', 285, 3965, 4665, 6465, 5765],
  ['Hirasar Airport', 'Viramgam', 175, 2535, 3235, 5035, 4335],
  ['Hirasar Airport', 'Dharagadhra', 150, 2210, 2910, 4710, 4010],
  ['Hirasar Airport', 'Halvad', 135, 2015, 2715, 4515, 3815],
  ['Hirasar Airport', 'Surendranagar', 106, 1638, 2338, 4138, 3438],
  ['Hirasar Airport', 'Morbi', 66, 1118, 1818, 3618, 2918],
  ['Hirasar Airport', 'Limbdi', 116, 1768, 2468, 4268, 3568],
  ['Hirasar Airport', 'Wankaner', 50, 910, 1610, 3410, 2710],
  ['Hirasar Airport', 'rajkot', 35, 855, 1555, 3355, 2655],
  ['Hirasar Airport', 'Gondal', 40, 1660, 2360, 4160, 3460],
  ['Hirasar Airport', 'Jetpur', 70, 1860, 2560, 4360, 3660],
  ['Hirasar Airport', 'Upleta', 110, 2060, 2760, 4560, 3860],
  ['Hirasar Airport', 'Junagadh', 105, 2060, 2760, 4560, 3860],
  ['Hirasar Airport', 'Chotila', 50, 1560, 2260, 4060, 3360],
  ['Hirasar Airport', 'Dhrol', 50, 1560, 2260, 4060, 3360],
  ['Hirasar Airport', 'Jamnagar', 90, 1760, 2460, 4260, 3560],
  ['Hirasar Airport', 'Moti Khavdi Jamnagar', 125, 1885, 2585, 4385, 3685],
  ['Hirasar Airport', 'Khambhalia', 155, 2275, 2975, 4775, 4075],
  ['Hirasar Airport', 'Bhatiya', 200, 2860, 3560, 5360, 4660],
  ['Hirasar Airport', 'Dwarka', 225, 3960, 4660, 6460, 5760],
  ['Hirasar Airport', 'Okha', 250, 4460, 5160, 6960, 6260],
  ['Hirasar Airport', 'Jamjodhpur', 140, 2460, 3160, 4960, 4260],
  ['Hirasar Airport', 'Kalavad', 50, 1860, 2560, 4360, 3660],
  ['Hirasar Airport', 'Keshod', 140, 2460, 3160, 4960, 4260],
  ['Hirasar Airport', 'Mangrol', 165, 3060, 3760, 5560, 4860],
  ['Hirasar Airport', 'Somnath', 200, 3760, 4460, 6260, 5560],
  ['Hirasar Airport', 'Porbandar', 180, 3560, 4260, 6060, 5360],
  ['Hirasar Airport', 'Talaja', 170, 3260, 3960, 5760, 5060],
  ['Hirasar Airport', 'Sasan Gir', 165, 3760, 4460, 6260, 5560],
  ['Hirasar Airport', 'Sutrapada', 205, 3760, 4460, 6260, 5560],
  ['Hirasar Airport', 'Visavadar', 135, 2760, 3460, 5260, 4560],
  ['Hirasar Airport', 'Bagasara', 105, 2160, 2860, 4660, 3960],
  ['Hirasar Airport', 'Kodinar', 210, 3960, 4660, 6460, 5760],
  ['Hirasar Airport', 'Diu', 230, 4060, 4760, 6560, 5860],
  ['Hirasar Airport', 'Veraval', 190, 3760, 4460, 6260, 5560],
  ['Hirasar Airport', 'Vadnagar', 285, 4760, 5460, 7260, 6560],
  ['Hirasar Airport', 'Una', 215, 4060, 4760, 6560, 5860],
  ['Hirasar Airport', 'Girgadhada', 220, 3660, 4360, 6160, 5460],
  ['Hirasar Airport', 'Rajula', 190, 560, 1260, 3060, 2360],
  ['Hirasar Airport', 'Dhari', 130, 2760, 3460, 5260, 4560],
  ['Hirasar Airport', 'Savar Kundla', 150, 3260, 3960, 5760, 5060],
  ['Hirasar Airport', 'Mahuva', 210, 3660, 4360, 6160, 5460],
  ['Hirasar Airport', 'Moti Vadal', 180, 3660, 4360, 6160, 5460],
  ['Hirasar Airport', 'Gariyadhar', 135, 3260, 3960, 5760, 5060],
  ['Hirasar Airport', 'Palitana', 170, 3760, 4460, 6260, 5560],
  ['Hirasar Airport', 'Alang', 205, 3760, 4460, 6260, 5560],
  ['Hirasar Airport', 'Talaja', 205, 3760, 4460, 6260, 5560],
  ['Hirasar Airport', 'Bhavnagar', 175, 3260, 3960, 5760, 5060],
  ['Hirasar Airport', 'Vallbhipur', 150, 3260, 3960, 5760, 5060],
  ['Hirasar Airport', 'Botad', 115, 2660, 3360, 5160, 4460],
  ['Hirasar Airport', 'Sarangpur Hanuman', 125, 2660, 3360, 5160, 4460],
  ['Hirasar Airport', 'Dhoraji', 90, 2060, 2760, 4560, 3860],
  ['Hirasar Airport', 'Dhandhuka', 145, 2560, 3260, 5060, 4360],
  ['Hirasar Airport', 'Dholera', 175, 2660, 3360, 5160, 4460],
  ['Hirasar Airport', 'Bagodara', 160, 2340, 3040, 4840, 4140],
  ['Hirasar Airport', 'Borsad', 245, 3445, 4145, 5945, 5245],
  ['Hirasar Airport', 'Dharmaj', 230, 3250, 3950, 5750, 5050],
  ['Hirasar Airport', 'Petlad', 240, 3380, 4080, 5880, 5180],
  ['Hirasar Airport', 'Kheda', 215, 3055, 3755, 5555, 4855],
  ['Hirasar Airport', 'Dholka', 185, 2665, 3365, 5165, 4465],
  ['Hirasar Airport', 'Bavla', 185, 2665, 3365, 5165, 4465],
  ['Hirasar Airport', 'Sanand', 205, 2925, 3625, 5425, 4725],
  ['Hirasar Airport', 'Changodar', 200, 2860, 3560, 5360, 4660],
  ['Hirasar Airport', 'Bareja', 215, 3055, 3755, 5555, 4855],
  ['Hirasar Airport', 'Mahemdavad', 225, 3185, 3885, 5685, 4985],
  ['Hirasar Airport', 'Kathlal', 260, 3640, 4340, 6140, 5440],
  ['Hirasar Airport', 'Kapadvanj', 275, 3835, 4535, 6335, 5635],
  ['Hirasar Airport', 'Dahegam', 255, 3575, 4275, 6075, 5375],
  ['Hirasar Airport', 'Bayad', 310, 4290, 4990, 6790, 6090],
  ['Hirasar Airport', 'Santrampur', 370, 5070, 5770, 7570, 6870],
  ['Hirasar Airport', 'Jhalod', 405, 5525, 6225, 8025, 7325],
  ['Hirasar Airport', 'Devgadh Baria', 390, 5330, 6030, 7830, 7130],
  ['Hirasar Airport', 'Chhota udepur', 400, 5460, 6160, 7960, 7260],
  ['Hirasar Airport', 'Bodeli', 360, 4940, 5640, 7440, 6740],
  ['Hirasar Airport', 'Bhachau', 155, 2275, 2975, 4775, 4075],
  ['Hirasar Airport', 'Gandhidham', 190, 3530, 4430, 7230, 5530],
  ['Hirasar Airport', 'Mundra', 245, 3445, 4145, 5945, 5245],
  ['Hirasar Airport', 'Mandvi Bhuj', 265, 3705, 4405, 6205, 5505],
  ['Hirasar Airport', 'Bhuj', 230, 3250, 3950, 5750, 5050],
  ['Hirasar Airport', 'Nakhatrana', 285, 3965, 4665, 6465, 5765],
  ['Hirasar Airport', 'Naliya', 330, 4550, 5250, 7050, 6350],
  ['Hirasar Airport', 'Kutch', 300, 4160, 4860, 6660, 5960],
  ['Hirasar Airport', 'Rapar', 170, 2470, 3170, 4970, 4270],
  ['Hirasar Airport', 'Diyodar', 300, 4160, 4860, 6660, 5960],
  ['Hirasar Airport', 'Bhabhar', 285, 4535, 5235, 7035, 6335],
  ['Hirasar Airport', 'Ranpur', 120, 2060, 2760, 4560, 3860],
  ['Hirasar Airport', 'Dhanera', 365, 6100, 7500, 9300, 9800],
  ['Hirasar Airport', 'Vadodara', 288, 3500, 4500, 6300, 6000],
  ['Hirasar Airport', 'Baroda', 288, 3500, 4500, 6300, 6000],
  ['Hirasar Airport', 'Ahmedabad', 235, 2500, 3500, 5600, 3500],
  ['Hirasar Airport', 'Ahmedabad airport', 235, 2500, 3500, 5600, 3500],
  ['Hirasar Airport', 'Vadodara airport', 288, 3500, 4500, 6300, 6000],
  ['Hirasar Airport', 'Gandhinagar', 235, 2500, 3500, 5600, 3500],
  ['Hirasar Airport', 'Nadiad', 210, 3140, 4040, 5840, 5040],
  ['Hirasar Airport', 'Surat', 448, 5500, 6500, 8300, 8000],
  ['Hirasar Airport', 'Anand', 250, 4510, 5210, 7010, 6310],
  ['Hirasar Airport', 'sapar', 40, 1100, 1600, 2300, 3500],
  ['Hirasar Airport', 'Jamnagar', 95, 2100, 3000, 4800, 4600],
  ['Hirasar Airport', 'Bhuj', 230, 3200, 4200, 6000, 5500],
  ['Hirasar Airport', 'rajkot railway station', 35, 855, 1555, 3355, 2655],
  ['Jamnagar', 'Hirasar Airport', 95, 2100, 3000, 4800, 4600],
  ['rajkot railway station', 'Hirasar Airport', 35, 855, 1555, 3355, 2655],
];

export const routeRates: RouteRate[] = rawRouteRates.map(([source, destination, kilometres, sedan, ertiga, kiaCarens, innova]) => ({
  source,
  destination,
  kilometres,
  rates: {
    Sedan: sedan,
    Ertiga: ertiga,
    'Kia Carens': kiaCarens,
    'Innova Crysta': innova,
  },
}));

export function routeSlug(source: string, destination: string) {
  return `${source}-to-${destination}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function routeRateSlug(route: RouteRate) {
  return `${routeSlug(route.source, route.destination)}-taxi`;
}

export function legacyRouteRateSlug(route: RouteRate) {
  return `${routeSlug(route.source, route.destination)}-${route.kilometres}-km-${route.rates.Sedan}`;
}

export const uniqueRouteRates = (() => {
  const seen = new Set<string>();
  return routeRates.filter((route) => {
    const slug = routeRateSlug(route);
    if (seen.has(slug)) return false;
    seen.add(slug);
    return true;
  });
})();

const routeEndpointAliases: Record<string, string> = {
  'hirasar-airport-hsr-rajkot': 'hirasar-airport',
};

function normalizeRouteEndpoint(value: string) {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return routeEndpointAliases[slug] || slug;
}

export function findRouteRateByEndpoints(source: string, destination: string) {
  const normalizedSource = normalizeRouteEndpoint(source);
  const normalizedDestination = normalizeRouteEndpoint(destination);
  if (!normalizedSource || !normalizedDestination) return undefined;

  return routeRates.find(
    (route) =>
      normalizeRouteEndpoint(route.source) === normalizedSource &&
      normalizeRouteEndpoint(route.destination) === normalizedDestination,
  );
}