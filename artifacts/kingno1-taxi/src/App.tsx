import { createContext, useContext, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  ArrowRight,
  ArrowUpRight,
  CarFront,
  ChevronDown,
  CircleAlert,
  Clock3,
  Luggage,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  getGetBookingConfigQueryKey,
  getListRouteDistanceOverridesQueryKey,
  useCreateBookingEnquiry,
  useGetBookingConfig,
  useListRouteDistanceOverrides,
  useSubmitRouteRateAccess,
} from '@workspace/api-client-react';
import type {
  BookingConfig,
  BookingEnquiryInput,
} from '@workspace/api-client-react';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import NotFound from '@/pages/not-found';
import AdminDashboard from '@/pages/admin-dashboard';
import { findRouteRateByEndpoints, legacyRouteRateSlug, routeRates, routeRateSlug, uniqueRouteRates, type RouteRate } from './route-rates';
import { RouteEditorialGuide } from './RouteEditorialGuide';
import { RouteMap } from './RouteMap';
import { destinations, publicPagePaths } from './site-routes';

const queryClient = new QueryClient();

type UnlockedRouteRates = {
  routeSlug: string;
  kilometres: number;
  rates: RouteRate['rates'];
};

const RouteRateAccessContext = createContext<{
  routeSlug: string | null;
  unlockedRoute: UnlockedRouteRates | null;
  routes: RouteRate[];
  distanceError: boolean;
  grantAccess: (routeSlug: string, details: { kilometres: number; rates: { sedan: number; ertiga: number; kiaCarens: number; innovaCrysta: number } }) => void;
}>({
  routeSlug: null,
  unlockedRoute: null,
  routes: uniqueRouteRates,
  distanceError: false,
  grantAccess: () => undefined,
});

function RouteRateAccessProvider({ children }: { children: ReactNode }) {
  const [unlockedRouteSlug, setUnlockedRouteSlug] = useState<string | null>(null);
  const [unlockedRoute, setUnlockedRoute] = useState<UnlockedRouteRates | null>(null);
  const distanceQuery = useListRouteDistanceOverrides({
    query: {
      queryKey: getListRouteDistanceOverridesQueryKey(),
      retry: false,
      staleTime: 5 * 60 * 1000,
    },
  });
  const distanceBySlug = useMemo(
    () => new Map((distanceQuery.data ?? []).map((override) => [override.routeSlug, override.kilometres])),
    [distanceQuery.data],
  );
  const routes = useMemo(
    () => uniqueRouteRates.map((route) => ({
      ...route,
      kilometres: distanceBySlug.get(routeRateSlug(route)) ?? route.kilometres,
    })),
    [distanceBySlug],
  );
  const grantAccess = (
    routeSlug: string,
    details: { kilometres: number; rates: { sedan: number; ertiga: number; kiaCarens: number; innovaCrysta: number } },
  ) => {
    setUnlockedRouteSlug(routeSlug);
    setUnlockedRoute({
      routeSlug,
      kilometres: details.kilometres,
      rates: {
        Sedan: details.rates.sedan,
        Ertiga: details.rates.ertiga,
        'Kia Carens': details.rates.kiaCarens,
        'Innova Crysta': details.rates.innovaCrysta,
      },
    });
  };

  return (
    <RouteRateAccessContext.Provider value={{ routeSlug: unlockedRouteSlug, unlockedRoute, routes, distanceError: distanceQuery.isError, grantAccess }}>
      {children}
    </RouteRateAccessContext.Provider>
  );
}

const fallbackConfig: BookingConfig = {
  airport: 'Hirasar Airport (HSR), Rajkot',
  tripTypes: ['Airport Pickup', 'Airport Drop', 'One Way', 'Round Trip', 'Local Taxi', 'Outstation Taxi'],
  vehicleTypes: [
    { name: 'Sedan', capacity: 4, luggage: '2 large bags' },
    { name: 'Ertiga', capacity: 6, luggage: '3 large bags' },
    { name: 'Kia Carens', capacity: 6, luggage: '4 large bags' },
    { name: 'Innova Crysta', capacity: 7, luggage: '4 large bags' },
  ],
};

const rateOptions = [
  { vehicle: 'Sedan', slug: 'sedan', rate: '₹11', note: 'For lighter luggage and everyday city transfers' },
  { vehicle: 'Ertiga', slug: 'ertiga', rate: '₹14', note: 'For families and flexible group space' },
  { vehicle: 'Kia Carens', slug: 'kia-carens', rate: '₹18', note: 'For longer roads and a little more comfort' },
  { vehicle: 'Innova Crysta', slug: 'innova-crysta', rate: '₹22', note: 'For spacious travel with the most room' },
] as const;

const vehicleDetails = {
  Sedan: {
    model: 'Maruti Suzuki Swift Dzire / Hyundai Aura',
    capacity: 4,
    luggage: '2 large bags',
    summary: 'A neat private car for city transfers, airport connections and everyday Gujarat travel.',
    points: [
      ['BEST FOR', 'Airport drops and pickups', 'A practical fit when the group is small and the luggage is light.'],
      ['SPACE', 'Comfort for up to 4', 'Keep the ride easy for a couple, a small family or a business traveller.'],
      ['RATE', '₹11 per kilometre', 'A clear starting point before we review your exact route and timing.'],
    ],
  },
  Ertiga: {
    model: 'Maruti Suzuki Ertiga / Rumion',
    capacity: 6,
    luggage: '3 large bags',
    summary: 'Flexible family space for airport travel, local rides and longer journeys across Gujarat.',
    points: [
      ['BEST FOR', 'Families and small groups', 'A useful choice when a smaller vehicle would feel too tight for the people or bags.'],
      ['SPACE', 'Comfort for up to 6', 'Bring everyone together without making the longer road feel crowded.'],
      ['RATE', '₹14 per kilometre', 'A starting rate for planning before route-specific details are confirmed.'],
    ],
  },
  'Kia Carens': {
    model: 'Kia Carens',
    capacity: 6,
    luggage: '4 large bags',
    summary: 'A considered option for longer roads, family itineraries and travellers who want extra breathing room.',
    points: [
      ['BEST FOR', 'Longer Gujarat routes', 'Make airport connections and intercity journeys more comfortable from the start.'],
      ['SPACE', 'Comfort for up to 6', 'Useful when passengers and luggage both need thoughtful space.'],
      ['RATE', '₹18 per kilometre', 'Use the starting number as a guide while we review the complete journey.'],
    ],
  },
  'Innova Crysta': {
    model: 'Toyota Innova Crysta',
    capacity: 7,
    luggage: '4 large bags',
    summary: 'The spacious choice for larger groups, fuller luggage and long-distance travel across Gujarat.',
    points: [
      ['BEST FOR', 'Fuller days on the road', 'Choose more room when the journey is long or the itinerary carries more with it.'],
      ['SPACE', 'Comfort for up to 7', 'Keep a larger family or group together with room for the bags they need.'],
      ['RATE', '₹22 per kilometre', 'A clear starting point before the route, timing and availability are reviewed.'],
    ],
  },
} as const;

const routeVehicleOptions = [
  { name: 'Sedan', rateKey: 'Sedan', note: 'A practical fit for a smaller group and lighter luggage.' },
  { name: 'Ertiga', rateKey: 'Ertiga', note: 'Flexible space for families and extra bags on the road.' },
  { name: 'Kia Carens', rateKey: 'Kia Carens', note: 'More breathing room for a longer intercity journey.' },
  { name: 'Innova Crysta', rateKey: 'Innova Crysta', note: 'The spacious choice for larger groups and fuller luggage.' },
] as const;

function routeRatePageHref(
  route: (typeof routeRates)[number],
  preferences: { vehicle?: string; travelDate?: string; travelTime?: string } = {},
) {
  const params = new URLSearchParams();
  if (preferences.vehicle) params.set('vehicle', preferences.vehicle);
  if (preferences.travelDate) params.set('travelDate', preferences.travelDate);
  if (preferences.travelTime) params.set('travelTime', preferences.travelTime);
  const query = params.toString();
  return `/${routeRateSlug(route)}${query ? `?${query}` : ''}`;
}

const businessWhatsAppNumber = '919106983722';
const indianMobilePattern = /^[6-9][0-9]{9}$/;

function buildWhatsAppLink(form: BookingEnquiryInput, reference: string) {
  const details = [
    'Hello KINGNO1.COM, I have submitted a taxi booking enquiry.',
    `Reference: ${reference}`,
    `Name: ${form.customerName}`,
    `Mobile: +91 ${form.mobile}`,
    `WhatsApp: +91 ${form.whatsappNumber}`,
    `Route: ${form.pickup} to ${form.destination}`,
    `Date: ${form.travelDate}`,
    `Time: ${form.travelTime}`,
    `Passengers: ${form.passengers}`,
    `Vehicle: ${form.vehicle}`,
    form.notes ? `Description: ${form.notes}` : '',
  ].filter(Boolean).join('\n');

  return `https://wa.me/${businessWhatsAppNumber}?text=${encodeURIComponent(details)}`;
}

const pickupSuggestions = [
  'Hirasar Airport (HSR), Rajkot',
  'Hirasar Airport',
  'Rajkot Railway Station',
  'Rajkot',
  'Ahmedabad',
  'Jamnagar',
  'Dwarka',
  'Somnath',
  'Vadodara',
  'Bhavnagar',
  'Gandhinagar',
  'Junagadh',
  'Porbandar',
];

const destinationSuggestions = [
  ...destinations.map(([, name]) => name),
  'Hirasar Airport',
  'Sabarmati Ashram, Ahmedabad',
  'Dwarkadhish Temple, Dwarka',
  'Somnath Temple, Somnath',
  'Girnar, Junagadh',
];

type DestinationDetail = {
  eyebrow: string;
  titleStart: string;
  titleEmphasis: string;
  copy: string;
  routeStory: string;
  manifestoStart: string;
  manifestoEmphasis: string;
  steps: [string, string, string][];
  sectionTitle: string;
  cards: [string, string, string][];
  places: [string, string, string][];
  closingTitle: string;
  closingCopy: string;
  seoDescription: string;
};

const destinationDetails: Record<string, DestinationDetail> = {
  ahmedabad: {
    eyebrow: 'Ahmedabad route',
    titleStart: 'Make the city',
    titleEmphasis: 'the next stop.',
    copy: 'From Hirasar Airport to Ahmedabad, plan the longer first leg before the bags are on the carousel. A clear pickup point and a sensible vehicle make the arrival feel easier.',
    routeStory: 'Ahmedabad is often the next chapter after landing at Hirasar Airport: a hotel check-in, a workday, a family visit or a longer Gujarat itinerary. The easiest way to make the connection feel calm is to decide the practical details early. Share the exact area or address, the time you expect to leave and how much luggage is travelling with you. A private taxi keeps the route direct and gives the group one simple conversation from airport arrival to city doorstep.',
    manifestoStart: 'A good arrival',
    manifestoEmphasis: 'has a little margin.',
    steps: [
      ['01', 'For early departures', 'Share the flight or reporting time in the enquiry so the team can understand how much time your morning needs.'],
      ['02', 'For city stays', 'Add the hotel, neighbourhood or meeting point rather than only writing Ahmedabad.'],
      ['03', 'For the return', 'If the trip is round-trip, include the return day now so both legs can be considered together.'],
    ],
    sectionTitle: 'Useful details for an Ahmedabad ride.',
    cards: [
      ['AIRPORT', 'Hirasar to Ahmedabad', 'A practical intercity connection when the airport is the start of a wider Gujarat trip.'],
      ['BUSINESS', 'Arrive ready', 'Keep the destination and arrival time clear when a meeting or check-in is waiting.'],
      ['FAMILY', 'Bring the right space', 'Ertiga, Kia Carens or Innova Crysta can make the longer ride easier when luggage comes along.'],
    ],
    places: [
      ['SABARMATI ASHRAM', 'A quiet first stop', 'Set aside time for the riverfront ashram and its thoughtful museum before heading into the city.'],
      ['ADALAJ STEPWELL', 'A pause on the way', 'The stepwell makes a memorable stop when your route or return plan passes through the northern side of Ahmedabad.'],
      ['OLD CITY', 'For an unhurried walk', 'Plan the old city separately when you want food, architecture and a slower evening after the drive.'],
    ],
    closingTitle: 'Ahmedabad is easier when the first connection is already clear.',
    closingCopy: 'Tell us where you are starting, where you are going and how many people are travelling. We will review the route and vehicle for your date.',
    seoDescription: 'Book a Hirasar Airport to Ahmedabad taxi with KINGNO1.COM. Share your date, pickup, destination and vehicle preference for a clear route enquiry.',
  },
  'rajkot-railway-station': {
    eyebrow: 'Rajkot Railway Station route',
    titleStart: 'Start from the city',
    titleEmphasis: 'with clarity.',
    copy: 'Rajkot Railway Station is a practical pickup point for arrivals heading home, to the airport or onward across Gujarat. Keep the meeting point and timing visible from the start.',
    routeStory: 'Rajkot Railway Station brings travellers directly into the city, whether they have arrived by train, are catching an onward connection or are arranging a pickup for family. A clear station-side meeting point makes the next leg easier to coordinate. Share the train timing, the direction you are travelling and how much luggage is coming along. From the station to Hirasar Airport, a hotel or another Gujarat city, the right details give the ride a clear beginning.',
    manifestoStart: 'Shorter route,',
    manifestoEmphasis: 'still worth planning.',
    steps: [
      ['01', 'Choose the direction', 'Tell us whether you are leaving Rajkot Railway Station, travelling toward the station or arranging both sides of the journey.'],
      ['02', 'Name the exact stop', 'Add the station, hotel, home, office or neighbourhood so the pickup conversation is useful.'],
      ['03', 'Leave room for bags', 'A Sedan works for lighter travel; choose a larger vehicle when the group arrives with more luggage.'],
    ],
    sectionTitle: 'Make the railway station connection feel straightforward.',
    cards: [
      ['PICKUP', 'From Rajkot Railway Station', 'Share your train arrival time and the address you need to reach after the journey.'],
      ['AIRPORT', 'To Hirasar Airport', 'For airport connections, include the flight timing and preferred station pickup point.'],
      ['LOCAL', 'Around Rajkot', 'Use the destination field for a landmark, hotel or another city stop.'],
    ],
    places: [
      ['KABA GANDHI NO DELO', 'A little local history', 'The childhood home of Mahatma Gandhi offers a compact, reflective stop in the city.'],
      ['WATSON MUSEUM', 'A slower afternoon', 'Keep time for the museum and its collection when the Rajkot visit is more than a quick transfer.'],
      ['AJI DAM', 'Open air after the road', 'A simple place to stretch the day with water, space and a break from the city streets.'],
    ],
    closingTitle: 'Rajkot Railway Station is easy when the next step is clear.',
    closingCopy: 'Send the station, destination, timing and number of travellers. We will help you choose the right vehicle for the city connection.',
    seoDescription: 'Book a Rajkot Railway Station taxi with KINGNO1.COM for station pickups, Hirasar Airport transfers and city travel.',
  },
  jamnagar: {
    eyebrow: 'Jamnagar route',
    titleStart: 'Take the road',
    titleEmphasis: 'toward Jamnagar.',
    copy: 'A Jamnagar journey is long enough to reward a little preparation. Start with the airport, city or home pickup point, then choose a vehicle that leaves everyone comfortable for the ride.',
    routeStory: 'The road to Jamnagar is best treated as a proper intercity journey rather than a quick airport transfer. You may be travelling for work, returning home, meeting family or continuing toward the coast, and each reason changes the useful details. Include the real starting point, the final address and any return preference. When the route is longer, a little extra space for people and bags can make the whole ride feel more relaxed.',
    manifestoStart: 'The longer road',
    manifestoEmphasis: 'needs fewer decisions.',
    steps: [
      ['01', 'Set the starting point', 'Use Hirasar Airport, Rajkot or your current Jamnagar-side location as the actual pickup detail.'],
      ['02', 'Plan for the people', 'Passenger count and luggage help decide whether a Sedan, Ertiga, Kia Carens or Innova Crysta fits best.'],
      ['03', 'Think about the return', 'If you need to come back, include the return timing or flexibility while the route is being reviewed.'],
    ],
    sectionTitle: 'A calmer way to plan the Jamnagar road.',
    cards: [
      ['INTERCITY', 'Airport to Jamnagar', 'A private point-to-point ride keeps the route focused on your schedule.'],
      ['SPACE', 'Travel with breathing room', 'Larger vehicles are useful when the trip includes family, work bags or a full set of luggage.'],
      ['TIMING', 'Share the real time', 'An accurate pickup time gives the booking team something practical to work with.'],
    ],
    places: [
      ['LAKHOTA LAKE', 'An easy city pause', 'The lake and its museum make a natural break when you have an hour or two in Jamnagar.'],
      ['BALA HANUMAN TEMPLE', 'A familiar city landmark', 'Include the temple area when you want to see a well-known part of Jamnagar without adding a long detour.'],
      ['MARINE NATIONAL PARK', 'For a fuller plan', 'Keep this for a dedicated coastal day and check access conditions before you set out.'],
    ],
    closingTitle: 'Jamnagar deserves a route plan, not a last-minute scramble.',
    closingCopy: 'Tell us the date, direction and number of travellers. We will review the journey around the vehicle and timing you need.',
    seoDescription: 'Arrange a Hirasar Airport to Jamnagar taxi with KINGNO1.COM. Enquire for a comfortable one-way or round-trip Gujarat journey.',
  },
  dwarka: {
    eyebrow: 'Dwarka route',
    titleStart: 'Make space for',
    titleEmphasis: 'the long way.',
    copy: 'Dwarka is the kind of destination where the road is part of the day. Organise the departure, passengers and luggage before setting out from Hirasar Airport or Rajkot.',
    routeStory: 'A Dwarka trip is rarely only about getting from one pin to another. It can be a pilgrimage, a family journey or the first part of a wider western Gujarat plan. Give the route enough room for the people travelling, the bags they are carrying and the stops they may want to make. If the return is part of the same trip, mention it early. A vehicle chosen for comfort makes the long road feel more like part of the experience.',
    manifestoStart: 'A pilgrimage road',
    manifestoEmphasis: 'should feel unhurried.',
    steps: [
      ['01', 'Start with the full plan', 'Share whether this is a one-way ride, a return journey or part of a wider Gujarat itinerary.'],
      ['02', 'Choose comfortable space', 'For families and longer hours on the road, Ertiga, Kia Carens and Innova Crysta offer more room to settle in.'],
      ['03', 'Keep the day realistic', 'Include stops or a return preference in the notes so the enquiry reflects how you actually want to travel.'],
    ],
    sectionTitle: 'Before you set out for Dwarka.',
    cards: [
      ['PILGRIMAGE', 'Travel at your pace', 'A private car lets the group keep the route conversation in one place.'],
      ['FAMILY', 'Room for everyone', 'Choose by passengers and luggage, especially when the trip includes elders or children.'],
      ['RETURN', 'There and back', 'If Dwarka is a same-trip return, add the return details before the route is reviewed.'],
    ],
    places: [
      ['DWARKADHISH TEMPLE', 'The centre of the visit', 'Give the main temple enough time in your plan instead of squeezing it between transfers.'],
      ['SUDAMA SETU', 'A short evening walk', 'A gentle way to see the surroundings and let the group slow down after the road journey.'],
      ['SHIVRAJIPUR BEACH', 'A quieter change of pace', 'Consider a beach stop if your schedule allows and local conditions are suitable.'],
    ],
    closingTitle: 'For Dwarka, the right vehicle changes the whole day.',
    closingCopy: 'Share the route, group size and preferred timing. We will help shape an enquiry that matches the journey rather than guessing at it.',
    seoDescription: 'Book a private Hirasar Airport to Dwarka taxi with KINGNO1.COM for pilgrimage, family and long-distance Gujarat travel.',
  },
  somnath: {
    eyebrow: 'Somnath route',
    titleStart: 'Let the road to',
    titleEmphasis: 'Somnath breathe.',
    copy: 'For a Somnath visit, the useful details are often simple: when you arrive, who is with you and whether the return is part of the same plan.',
    routeStory: 'Somnath works best as a journey with a little breathing room around it. Travellers may be arriving from the airport, continuing from Rajkot or planning a return after a temple visit and time along the coast. Start with the date and pickup time, then choose the vehicle around the group rather than the destination alone. A clear enquiry helps the ride support the day you have planned, whether that means a direct transfer or a slower round trip.',
    manifestoStart: 'A thoughtful route',
    manifestoEmphasis: 'leaves room for the day.',
    steps: [
      ['01', 'Share your arrival', 'Add the Hirasar Airport arrival or another Gujarat pickup point, along with the date and time.'],
      ['02', 'Match the vehicle', 'A Sedan suits a smaller group; an Ertiga or Kia Carens gives families more room for the longer coastal journey.'],
      ['03', 'Include the return leg', 'Mention your return day or flexibility when Somnath is part of a planned round trip.'],
    ],
    sectionTitle: 'Plan the Somnath journey around your day.',
    cards: [
      ['TEMPLE VISIT', 'Arrive without the rush', 'Start the route with enough detail for the pickup to be reviewed properly.'],
      ['COASTAL ROAD', 'Comfort over distance', 'The right amount of space matters when the trip continues beyond the first stop.'],
      ['FAMILY', 'Keep the group together', 'A private vehicle makes a shared family itinerary easier to organise.'],
    ],
    places: [
      ['SOMNATH TEMPLE', 'Make time for the main visit', 'Keep the temple visit as the anchor of the day rather than treating it as a quick stop.'],
      ['TRIVENI SANGAM', 'A reflective pause', 'The meeting of the rivers is close to the main pilgrimage circuit and suits a quieter part of the itinerary.'],
      ['BHALKA TIRTH', 'Add a little context', 'Include this nearby pilgrimage site when you want the Somnath visit to feel more complete.'],
    ],
    closingTitle: 'Somnath feels better when the journey is part of the plan.',
    closingCopy: 'Send your pickup, destination and return preference. We will review the right vehicle for the people travelling with you.',
    seoDescription: 'Plan a Hirasar Airport to Somnath taxi with KINGNO1.COM for comfortable temple-town and coastal Gujarat travel.',
  },
  vadodara: {
    eyebrow: 'Vadodara route',
    titleStart: 'Cross Gujarat',
    titleEmphasis: 'with ease.',
    copy: 'Vadodara is a longer connection from the airport, so the booking should answer the practical questions early: pickup, timing, passenger count and luggage.',
    routeStory: 'Vadodara is a longer airport connection, which makes early clarity especially useful. The journey may lead to a hotel, a meeting, a family home or another city stop, so a city name alone is not enough for a thoughtful booking. Add the endpoint, the timing you are working around and the number of passengers. If you are carrying work bags or travelling as a family, the extra room of a larger vehicle can make the distance easier.',
    manifestoStart: 'A clear route',
    manifestoEmphasis: 'makes distance feel lighter.',
    steps: [
      ['01', 'Name the destination', 'Add the actual Vadodara hotel, home or meeting point so the route is more useful than a city name alone.'],
      ['02', 'Plan the start', 'Share when you land or when you need to leave. The booking team can then review the timing with the route.'],
      ['03', 'Choose for the road', 'Kia Carens and Innova Crysta are worth considering when the group wants more room across a longer ride.'],
    ],
    sectionTitle: 'The useful way to plan Vadodara.',
    cards: [
      ['AIRPORT', 'Start at Hirasar', 'Give the airport arrival details and the Vadodara endpoint in one enquiry.'],
      ['WORK', 'Keep the timing clear', 'For meetings and check-ins, a precise pickup time is more useful than a rough promise.'],
      ['GROUP', 'Travel with space', 'Select the vehicle around both passenger count and luggage, not seats alone.'],
    ],
    places: [
      ['LAXMI VILAS PALACE', 'A defining city visit', 'Set aside proper time for the palace grounds and museum rather than fitting them into a rushed transfer.'],
      ['SAYAJI GARDEN', 'An easy family stop', 'A useful place to slow down between city plans, especially when travelling with children.'],
      ['BARODA MUSEUM', 'For a cultural afternoon', 'Add the museum when the itinerary has room for art, history and a longer stay in the city.'],
    ],
    closingTitle: 'Vadodara is a better journey when the details travel with you.',
    closingCopy: 'Tell us the full route and the people travelling. We will come back with a trip-specific vehicle and availability review.',
    seoDescription: 'Book a Hirasar Airport to Vadodara taxi with KINGNO1.COM for planned intercity, business and family travel.',
  },
  bhavnagar: {
    eyebrow: 'Bhavnagar route',
    titleStart: 'Head toward',
    titleEmphasis: 'the coast.',
    copy: 'The Bhavnagar route works best when the booking is built around the people travelling. Start from Hirasar Airport, Rajkot or another Gujarat pickup point and let the vehicle follow the plan.',
    routeStory: 'A Bhavnagar journey can begin at the airport, in Rajkot or from another Gujarat city, which is why the exact pickup matters as much as the destination. Families, colleagues and small groups often need different amounts of space even when they are travelling the same road. Share the passenger count, luggage and preferred timing before choosing the car. The result is a route plan built around the people travelling, not just the distance on a map.',
    manifestoStart: 'The best vehicle',
    manifestoEmphasis: 'is the one that fits the day.',
    steps: [
      ['01', 'Choose the direction', 'Tell us whether Bhavnagar is the destination, the starting point or one part of a return itinerary.'],
      ['02', 'Share the group', 'Passenger count and luggage make the difference between a neat Sedan fit and the extra room of a larger vehicle.'],
      ['03', 'Keep the timing honest', 'Add the time you actually need to leave or arrive so the route can be reviewed properly.'],
    ],
    sectionTitle: 'Details that help with a Bhavnagar booking.',
    cards: [
      ['COASTAL', 'A considered connection', 'Plan the longer Gujarat road with one clear pickup and destination conversation.'],
      ['FAMILY', 'Bring everyone along', 'Choose the vehicle around comfort, bags and how long the group will be travelling.'],
      ['RETURN', 'Keep both legs visible', 'A return request is easier to assess when the return timing is included from the start.'],
    ],
    places: [
      ['TAKHTESHWAR TEMPLE', 'A view over the city', 'The hilltop temple is a simple place to add a little perspective to a Bhavnagar visit.'],
      ['VICTORIA PARK', 'A green break', 'Keep time for a quieter walk when the group wants a break from the road and city traffic.'],
      ['GANDHI SMRITI', 'A thoughtful local stop', 'Add the memorial when your itinerary has space for a more reflective part of the city.'],
    ],
    closingTitle: 'For Bhavnagar, start with the people and the road will follow.',
    closingCopy: 'Share your route and group details. We will help you make a vehicle choice that feels right for the journey.',
    seoDescription: 'Book a Hirasar Airport to Bhavnagar taxi with KINGNO1.COM for private, family and round-trip Gujarat travel.',
  },
  gandhinagar: {
    eyebrow: 'Gandhinagar route',
    titleStart: 'Keep the capital',
    titleEmphasis: 'connection clear.',
    copy: 'A Gandhinagar transfer may be part of a tight workday or the beginning of a wider Gujarat visit. Put the arrival time, endpoint and return plan in the enquiry from the start.',
    routeStory: 'Gandhinagar transfers often sit inside a larger day: an airport arrival, a meeting, a hotel check-in or a return journey that needs to happen on time. That makes the endpoint and schedule worth stating clearly. Add the office, residence, hotel or landmark you actually need, rather than leaving the destination at the city level. When the return is known, include it too, so the vehicle and timing can be considered as one complete plan.',
    manifestoStart: 'A calm transfer',
    manifestoEmphasis: 'protects the rest of the day.',
    steps: [
      ['01', 'Add the actual stop', 'Use the office, hotel, residence or meeting location rather than leaving the destination at just Gandhinagar.'],
      ['02', 'Work backward from timing', 'Share your flight or appointment time so the pickup request carries the right context.'],
      ['03', 'Plan the return', 'If the car is needed again, include the return day and approximate timing for a more complete review.'],
    ],
    sectionTitle: 'Make the Gandhinagar transfer work around you.',
    cards: [
      ['MEETING', 'Arrive with a plan', 'A precise endpoint and timing help when the ride leads straight into the day.'],
      ['AIRPORT', 'From Hirasar to the capital', 'Start with your arrival details and the address you need to reach.'],
      ['RETURN', 'Close the loop', 'Add the return information when this is more than a one-way transfer.'],
    ],
    places: [
      ['AKSHARDHAM', 'A calm architectural stop', 'Allow enough time for the complex and its visitor arrangements instead of rushing through before a meeting.'],
      ['ADALAJ STEPWELL', 'A nearby heritage pause', 'A natural addition when the route passes between Ahmedabad and Gandhinagar.'],
      ['INDRODA NATURE PARK', 'A change from city plans', 'Useful for families or travellers who want an open-air stop in the middle of the itinerary.'],
    ],
    closingTitle: 'Gandhinagar is easier when the route does not compete with the day.',
    closingCopy: 'Tell us the timing you are working around, then choose the vehicle that fits your passengers and luggage.',
    seoDescription: 'Arrange a Hirasar Airport to Gandhinagar taxi with KINGNO1.COM for airport, business and return transfers.',
  },
  junagadh: {
    eyebrow: 'Junagadh route',
    titleStart: 'A road toward',
    titleEmphasis: 'the foothills.',
    copy: 'Junagadh brings together a longer drive and a destination with its own pace. Give the journey enough room for the people, bags and stops that matter to your day.',
    routeStory: 'Junagadh rewards travellers who leave some space in the schedule. The route can be a direct city transfer, a family visit or the beginning of a day planned around Girnar and the old city. Tell us whether you are travelling one way or returning, then choose a vehicle that suits the people and day bags coming along. A clear starting point and realistic timing help the ride feel like part of the visit instead of an interruption before it.',
    manifestoStart: 'Go for the view,',
    manifestoEmphasis: 'not the scramble.',
    steps: [
      ['01', 'Start with where you land', 'Add Hirasar Airport, Rajkot or another pickup point and include the time you expect to begin.'],
      ['02', 'Choose for the group', 'Families and groups travelling toward Junagadh may find the extra room of an Ertiga, Kia Carens or Innova Crysta useful.'],
      ['03', 'Tell us about the day', 'Add a return preference or meaningful stop in the notes when the trip is more than a simple transfer.'],
    ],
    sectionTitle: 'Plan the Junagadh ride with the whole day in mind.',
    cards: [
      ['GIRNAR', 'Make the approach easier', 'A planned private ride lets you keep the day focused on the destination.'],
      ['GROUP', 'Choose useful space', 'The right vehicle keeps people and day bags comfortable across the route.'],
      ['RETURN', 'Come back with a plan', 'Share the return timing early when Junagadh is part of a same-trip itinerary.'],
    ],
    places: [
      ['GIRNAR HILL', 'Plan the time, not just the stop', 'The hill needs energy and a realistic schedule, so keep it as a proper part of the day.'],
      ['UPARKOT FORT', 'A walk through history', 'Give the fort and its old city setting more than a passing glance if heritage is part of your trip.'],
      ['MAHABAT MAQABARA', 'A distinctive city landmark', 'Add this ornate mausoleum to a Junagadh city loop when the schedule allows.'],
    ],
    closingTitle: 'Junagadh is worth taking slowly. Let the booking do the early work.',
    closingCopy: 'Send the route, date and group details. We will review a vehicle that suits the road and the day you have planned.',
    seoDescription: 'Book a Hirasar Airport to Junagadh taxi with KINGNO1.COM for Girnar, family and private Gujarat travel.',
  },
  porbandar: {
    eyebrow: 'Porbandar route',
    titleStart: 'Take the west coast',
    titleEmphasis: 'at your pace.',
    copy: 'Porbandar is a proper road journey from the airport. A little more detail before departure means fewer questions once the trip is underway.',
    routeStory: 'Porbandar is a longer western Gujarat route, and the best experience starts with a complete picture of the journey. Add the pickup city, the actual destination and any stop or return leg that matters. The group may be travelling for family, work, pilgrimage or simply to spend time by the coast; the vehicle should match that reason. When people and luggage have room to settle in, the distance becomes much easier to enjoy.',
    manifestoStart: 'For the far route,',
    manifestoEmphasis: 'clarity is comfort.',
    steps: [
      ['01', 'Set the full route', 'Tell us the pickup city, Porbandar endpoint and whether there are stops or a return journey to include.'],
      ['02', 'Pick for the distance', 'The vehicle should give the group room to settle in, especially when luggage is part of the plan.'],
      ['03', 'Allow for the day', 'Share the timing you need rather than a vague morning or evening preference.'],
    ],
    sectionTitle: 'A better starting point for Porbandar.',
    cards: [
      ['WEST COAST', 'One clear road plan', 'Keep the pickup, destination and timing in one enquiry so the route can be reviewed properly.'],
      ['SPACE', 'Travel without crowding', 'Ertiga, Kia Carens and Innova Crysta are practical options for longer group journeys.'],
      ['FLEXIBILITY', 'Build in the return', 'Let the team know if Porbandar is one leg of a wider Gujarat trip.'],
    ],
    places: [
      ['KIRTI MANDIR', 'A meaningful city visit', 'Set aside a little time for the memorial and its connection to Porbandar’s history.'],
      ['SUDAMA MANDIR', 'A compact pilgrimage stop', 'Easy to consider when you are already spending time in the city centre.'],
      ['PORBANDAR CHOWPATTY', 'End near the water', 'A simple place for an evening walk after a long road day, depending on the weather.'],
    ],
    closingTitle: 'Porbandar takes time. Your booking should save it.',
    closingCopy: 'Share the complete route and vehicle preference. We will respond with the details needed for this longer road.',
    seoDescription: 'Arrange a Hirasar Airport to Porbandar taxi with KINGNO1.COM for comfortable west-coast and outstation travel.',
  },
};

const faqs = [
  ['Where do I meet my taxi at Hirasar Airport?', 'Share your flight or arrival details in the enquiry. We will confirm a clear pickup point and driver contact details when your booking is accepted.'],
  ['Can I book an airport drop from another Gujarat city?', 'Yes. Choose Airport drop and enter your current pickup city. The route directory is a starting point; the booking team can review longer or unusual routes.'],
  ['Which vehicle should I choose?', 'Sedan suits smaller parties and light luggage. Ertiga is a practical middle ground, while Kia Carens and Innova Crysta give larger groups more space for longer rides.'],
  ['How far ahead should I book?', 'As early as you can, especially for early-morning flights and long-distance travel. Same-day enquiries can still be sent for availability.'],
  ['Is the fare shown online?', 'We confirm the route and vehicle first, then share the trip details. This keeps the enquiry accurate for airport timings, luggage and intercity distance.'],
  ['Can I change my booking details?', 'Send an updated enquiry or contact the team with your reference. Changes are subject to driver and vehicle availability.'],
] as const;

function Shell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const path = location.split('?')[0];
    const slug = path.slice(1);
    const destination = destinations.find(([key]) => key === slug);
    const destinationName = destination?.[1];
    const destinationDetail = destinationDetails[slug];
    const rateSlug = path.startsWith('/rates/') ? path.slice('/rates/'.length) : '';
    const rateOption = rateOptions.find((option) => option.slug === rateSlug);
    const routeRateSlugValue = path.startsWith('/route-rates/')
      ? path.slice('/route-rates/'.length)
      : path.slice(1);
    const routeRate = routeRates.find((route) =>
      routeRateSlug(route) === routeRateSlugValue ||
      (path.startsWith('/route-rates/') && legacyRouteRateSlug(route) === routeRateSlugValue),
    );
    const title = destinationName
      ? `Hirasar Airport to ${destinationName} Taxi | KINGNO1.COM`
      : rateOption
        ? `${rateOption.vehicle} Taxi Rate | KINGNO1.COM`
        : routeRate
          ? `${routeRate.source} to ${routeRate.destination} Taxi Fare | KINGNO1.COM`
      : path === '/'
        ? 'Hirasar Airport Taxi Service Across Gujarat | KINGNO1.COM'
        : path === '/rates'
          ? 'Taxi Rates by Vehicle | KINGNO1.COM'
          : path === '/taxi-routes'
            ? 'Taxi Routes from Hirasar Airport | KINGNO1.COM'
        : path === '/for-drivers'
          ? 'If You Are a Driver | KINGNO1.COM'
        : `${path.slice(1).replaceAll('-', ' ')} | KINGNO1.COM`;
    const description = destinationName
      ? destinationDetail?.seoDescription || `Book a reliable taxi from Hirasar Airport to ${destinationName} with KINGNO1.COM. Choose your vehicle, share your travel details and send an enquiry.`
      : rateOption
        ? `View the KINGNO1.COM ${rateOption.vehicle} taxi rate: ${rateOption.rate} per kilometre. Review vehicle space and send your Gujarat route enquiry.`
      : routeRate
        ? `View taxi fares from ${routeRate.source} to ${routeRate.destination}. Compare four vehicles, see the ${routeRate.kilometres} kilometre route and send a fixed-route enquiry.`
      : path === '/rates'
        ? 'Compare KINGNO1.COM starting taxi rates: Sedan ₹11/km, Ertiga ₹14/km, Kia Carens ₹18/km and Innova Crysta ₹22/km.'
      : path === '/taxi-routes'
          ? `Browse ${uniqueRouteRates.length} fixed-route taxi fares from Hirasar Airport and selected Gujarat return routes with Sedan, Ertiga, Kia Carens and Innova Crysta options.`
      : path === '/for-drivers'
        ? 'Explore Sirf Taxi Partner, a driver network for outstation trips and return-route opportunities. Download the driver app from Google Play.'
      : 'Reliable Hirasar Airport taxi and Gujarat cab service for airport pickup, airport drop, local, one-way, round-trip and outstation travel.';
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.title = title;
    let descriptionTag = document.querySelector('meta[name="description"]');
    if (!descriptionTag) {
      descriptionTag = document.createElement('meta');
      descriptionTag.setAttribute('name', 'description');
      document.head.appendChild(descriptionTag);
    }
    descriptionTag.setAttribute('content', description);
    let ogTitle = document.querySelector('meta[property="og:title"]');
    if (!ogTitle) {
      ogTitle = document.createElement('meta');
      ogTitle.setAttribute('property', 'og:title');
      document.head.appendChild(ogTitle);
    }
    ogTitle.setAttribute('content', title);
  }, [location]);
  const links = [
    ['/airport-taxi', 'Airport taxi'],
    ['/gujarat-routes', 'Routes'],
    ['/fleet', 'Fleet'],
    ['/rates', 'Rates'],
    ['/taxi-routes', 'Taxi routes'],
    ['/for-drivers', 'For drivers'],
    ['/about', 'Why Kingno1'],
    ['/faq', 'FAQ'],
  ];
  return (
    <div className="site-shell">
      <div className="topline">
        <div className="container-wide topline-inner">
          <span>Private transfers across Gujarat</span>
          <span>Hirasar Airport · Rajkot · India</span>
        </div>
      </div>
      <header className="nav">
        <div className="container-wide nav-inner">
          <Link href="/" className="brand" data-testid="link-brand" onClick={() => setMenuOpen(false)}>
            <img className="brand-logo" src={`${import.meta.env.BASE_URL}kingno1-logo.png`} alt="KingNo1.com taxi service provider at Hirasar Airport" />
          </Link>
          <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
            {links.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className={`nav-link ${location === href ? 'active' : ''}`}
                data-testid={`link-nav-${label.toLowerCase().replaceAll(' ', '-')}`}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </Link>
            ))}
            <Link href="/contact" className="nav-link" data-testid="link-nav-contact" onClick={() => setMenuOpen(false)}>Contact</Link>
          </nav>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
             <a href="tel:+919106983722" className="nav-call" data-testid="link-nav-call"><Phone size={14} /> Call now</a>
            <Link href="/book-taxi" className="nav-cta" data-testid="link-nav-book">Book a taxi <ArrowUpRight size={14} /></Link>
            <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation" data-testid="button-toggle-menu">
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>
      {children}
      <div className="sticky-actions">
        <a href="tel:+919106983722" className="button-quiet" data-testid="link-sticky-call"><Phone size={15} /> Call now</a>
        <Link href="/book-taxi" className="button-primary button-gold" data-testid="link-sticky-book"><ArrowUpRight size={15} /> Book taxi</Link>
      </div>
      <Footer />
    </div>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <FooterRouteDirectory />
      <div className="container-wide footer-grid">
        <div className="footer-brand-column">
          <Link href="/" className="brand" data-testid="link-footer-brand"><img className="footer-brand-logo" src={`${import.meta.env.BASE_URL}kingno1-logo.png`} alt="KINGNO1.COM taxi service provider at Hirasar Airport" /></Link>
          <p className="footer-brand-copy">Planned journeys across Gujarat, with the details confirmed before you travel.</p>
          <p className="footer-disclosure">Service role: KINGNO1.COM does not own vehicles or operate rides. It connects customers with independent commercial tour operators.</p>
        </div>
        <div className="footer-nav-group"><h4>Stay in touch</h4><a href="tel:+919106983722" data-testid="link-footer-phone">+91 9106983722</a><a href="mailto:gogacab@ahmedabadairporttaxi.com" data-testid="link-footer-email">gogacab@ahmedabadairporttaxi.com</a><p>Call or email us about your Gujarat journey.</p></div>
        <div className="footer-nav-group"><h4>Explore</h4><Link href="/airport-taxi" data-testid="link-footer-airport">Airport taxi</Link><Link href="/gujarat-routes" data-testid="link-footer-routes">Gujarat routes</Link><Link href="/fleet" data-testid="link-footer-fleet">Vehicle options</Link><Link href="/rates" data-testid="link-footer-rates">Rates</Link><Link href="/faq" data-testid="link-footer-faq">FAQ</Link></div>
        <div className="footer-nav-group"><h4>Plan before you ride</h4><Link href="/book-taxi" data-testid="link-footer-book">Book a taxi</Link><Link href="/for-drivers" data-testid="link-footer-drivers">If you are a driver</Link><Link href="/contact" data-testid="link-footer-contact">Contact</Link><Link href="/about" data-testid="link-footer-about">About the service</Link><Link href="/terms-and-conditions" data-testid="link-footer-terms">Terms &amp; conditions</Link><Link href="/privacy-policy" data-testid="link-footer-privacy">Privacy policy</Link></div>
      </div>
      <div className="container-wide footer-bottom"><span>© {new Date().getFullYear()} KINGNO1.COM</span><span>Developed by <a href="https://gogashikuwebsolutions.com" target="_blank" rel="noopener noreferrer">gogashikuwebsolutions.com</a></span><span>Service information is confirmed per booking enquiry.</span></div>
    </footer>
  );
}

function FooterRouteDirectory() {
  const [location] = useLocation();
  const { routes } = useContext(RouteRateAccessContext);
  const currentPath = location.split('?')[0].replace(/\/+$/, '') || '/';
  const currentRoute = routes.find((route) => `/${routeRateSlug(route)}` === currentPath);
  const source = currentRoute?.source ?? 'Hirasar Airport';
  const topRoutes = routes.filter((route) => route.source === source).slice(0, 25);
  const airportRoutes = routes.filter((route) => /airport/i.test(route.source) && route.source === source).slice(0, 15);
  const services = [
    ['Taxi service', '/airport-taxi'], ['Local taxi', '/local-taxi'], ['Outstation taxi', '/outstation-taxi'],
    ['One way taxi', '/one-way-taxi'], ['Round trip taxi', '/round-trip-taxi'], ['Airport pickup', '/airport-pickup'],
    ['Airport drop', '/airport-drop'], ['Gujarat taxi tours', '/gujarat-routes'], ['Fleet and rates', '/rates'],
    ['Vehicle options', '/fleet'], ['Contact the team', '/contact'],
  ] as const;
  const fallbackAirports = topRoutes.filter((route) => /airport/i.test(route.destination));
  const displayedAirports = airportRoutes.length ? airportRoutes : fallbackAirports;

  return (
    <section className="footer-directory-wrap" aria-label="Route and service directory">
      <div className="container-wide footer-directory">
        <div className="footer-directory-group">
          <h3>Top Cab Routes</h3>
          <div className="footer-directory-links">
            {topRoutes.map((route) => <Link key={routeRateSlug(route)} href={`/${routeRateSlug(route)}`} data-testid={`link-footer-route-${routeRateSlug(route)}`}>{route.source} to {route.destination} Cab</Link>)}
          </div>
        </div>
        <div className="footer-directory-group">
          <h3>Taxi &amp; Cab Services</h3>
          <div className="footer-directory-links">
            {services.map(([label, href]) => <Link key={href} href={href} data-testid={`link-footer-service-${href.replaceAll('/', '-') || 'home'}`}>{label}</Link>)}
          </div>
        </div>
        <div className="footer-directory-group">
          <h3>Airport Cab Routes</h3>
          <div className="footer-directory-links">
            {displayedAirports.map((route) => <Link key={routeRateSlug(route)} href={`/${routeRateSlug(route)}`} data-testid={`link-footer-airport-route-${routeRateSlug(route)}`}>{route.source} to {route.destination} Cab</Link>)}
          </div>
        </div>
      </div>
    </section>
  );
}

function Hero() {
  const [, navigate] = useLocation();
  const [quickForm, setQuickForm] = useState({
    tripType: 'Airport Pickup',
    pickup: '',
    destination: '',
    travelDate: '',
    travelTime: '',
    passengers: '1',
    vehicle: 'Sedan',
  });
  const updateRouteField = (field: 'pickup' | 'destination', value: string) => {
    const nextQuickForm = { ...quickForm, [field]: value };
    setQuickForm(nextQuickForm);

    const route = findRouteRateByEndpoints(nextQuickForm.pickup, nextQuickForm.destination);
    if (route) {
      navigate(routeRatePageHref(route, {
        vehicle: nextQuickForm.vehicle,
        travelDate: nextQuickForm.travelDate,
        travelTime: nextQuickForm.travelTime,
      }));
    }
  };
  const matchingRoute = findRouteRateByEndpoints(quickForm.pickup, quickForm.destination);
  const bookingHref = matchingRoute
    ? routeRatePageHref(matchingRoute, {
        vehicle: quickForm.vehicle,
        travelDate: quickForm.travelDate,
        travelTime: quickForm.travelTime,
      })
    : `/book-taxi?tripType=${encodeURIComponent(quickForm.tripType)}&pickup=${encodeURIComponent(quickForm.pickup)}&destination=${encodeURIComponent(quickForm.destination)}&travelDate=${encodeURIComponent(quickForm.travelDate)}&travelTime=${encodeURIComponent(quickForm.travelTime)}&passengers=${quickForm.passengers}&vehicle=${encodeURIComponent(quickForm.vehicle)}`;
  return (
    <section className="hero">
      <div className="container-wide hero-inner">
        <div className="reveal">
          <div className="eyebrow">Your Gujarat journey, held</div>
          <h1>The driver you hoped was <em>already waiting.</em></h1>
          <p className="hero-copy">Pre-book a private taxi from Hirasar Airport to Rajkot, Ahmedabad, Dwarka, Somnath and beyond. Clear details. Comfortable vehicles. No last-minute guesswork.</p>
          <div className="hero-actions">
            <Link href="/book-taxi" className="button-primary button-gold" data-testid="link-hero-book">Start a booking <ArrowRight size={16} /></Link>
            <Link href="/airport-taxi" className="button-quiet" data-testid="link-hero-airport">How airport pickup works</Link>
          </div>
        </div>
        <div className="hero-aside reveal reveal-delay">
           <div className="hero-booking-card">
             <div className="route-card-top"><span>Quick booking</span><span>Hirasar / Gujarat</span></div>
             <h3>Plan your next<br /><em style={{ color: 'var(--gold)' }}>ride in minutes.</em></h3>
             <div className="quick-form">
               <label>Trip type<select value={quickForm.tripType} onChange={(event) => setQuickForm({ ...quickForm, tripType: event.target.value })}><option>Airport Pickup</option><option>Airport Drop</option><option>One Way</option><option>Round Trip</option><option>Local Taxi</option><option>Outstation Taxi</option></select></label>
                 <label>Pickup<input list="quick-pickup-suggestions" value={quickForm.pickup} onChange={(event) => updateRouteField('pickup', event.target.value)} placeholder="Airport, city or landmark" /></label>
                 <label>Destination<input list="quick-destination-suggestions" value={quickForm.destination} onChange={(event) => updateRouteField('destination', event.target.value)} placeholder="City or landmark" /></label>
               <datalist id="quick-pickup-suggestions">{pickupSuggestions.map((suggestion) => <option key={suggestion} value={suggestion} />)}</datalist>
               <datalist id="quick-destination-suggestions">{destinationSuggestions.map((suggestion) => <option key={suggestion} value={suggestion} />)}</datalist>
               <div className="quick-form-row">
                 <label>Date<input type="date" value={quickForm.travelDate} onChange={(event) => setQuickForm({ ...quickForm, travelDate: event.target.value })} /></label>
                 <label>Time<input type="time" value={quickForm.travelTime} onChange={(event) => setQuickForm({ ...quickForm, travelTime: event.target.value })} /></label>
               </div>
               <div className="quick-form-row">
                  <label>Passengers<select value={quickForm.passengers} onChange={(event) => setQuickForm({ ...quickForm, passengers: event.target.value })}>{Array.from({ length: 7 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select></label>
                  <label>Car<select value={quickForm.vehicle} onChange={(event) => setQuickForm({ ...quickForm, vehicle: event.target.value })}><option>Sedan</option><option>Ertiga</option><option>Kia Carens</option><option>Innova Crysta</option></select></label>
               </div>
             </div>
              <Link href={bookingHref} className="button-primary button-gold quick-submit" data-testid="link-hero-quick-book">{matchingRoute ? 'View route rate' : 'Search / book taxi'} <ArrowRight size={15} /></Link>
              <p className="quick-form-note" data-testid="note-service-role">Note: We are a pre-booked travel service facilitator.</p>
           </div>
           <p style={{ color: '#969790', fontSize: 12, lineHeight: 1.6, margin: '24px 2px 0' }}>Tell us where you land, where you are going, and how much room you need. We will help make the next part feel easy.</p>
        </div>
      </div>
    </section>
  );
}

function Home() {
  return (
    <>
      <Hero />
      <section className="section">
        <div className="container-wide split-grid">
          <div>
            <div className="section-kicker">The simple promise</div>
            <p className="manifesto">You have already done the hard part. <em>We make the road next.</em></p>
          </div>
          <div className="number-list">
            {[
              ['01', 'Tell us the journey', 'Airport pickup, drop or city-to-city. A short enquiry gives us the shape of your trip.'],
              ['02', 'Get a clear confirmation', 'We review timing, passengers, luggage and vehicle before confirming the ride.'],
              ['03', 'Travel without the scramble', 'Your next step is a calm one: the route, driver details and pickup plan in one place.'],
            ].map(([number, title, copy]) => <div className="number-item" key={number}><span className="number">{number}</span><div><h3>{title}</h3><p>{copy}</p></div></div>)}
          </div>
        </div>
      </section>
      <section className="section-tight dark-band">
        <div className="container-wide">
          <div className="section-header"><div><div className="section-kicker">Built around arrivals</div><h2 className="section-title">Gujarat is bigger than a transfer.</h2></div><p className="section-intro">Land at Hirasar Airport and continue with a journey that fits the reason you came: business, family, pilgrimage, coast or a little more time.</p></div>
          <div className="route-grid">
            <Link href="/airport-taxi" className="route-tile gold" data-testid="link-home-airport-tile"><span className="tile-index">01 / START HERE</span><h3>From Hirasar Airport to wherever is next.</h3><span className="tile-arrow"><ArrowUpRight size={17} /></span></Link>
            <Link href="/gujarat-routes" className="route-tile dark" data-testid="link-home-routes-tile"><span className="tile-index">02 / GO FURTHER FOR ROUND TRIPS</span><h3>Saurashtra Taxi Tours</h3><span className="tile-arrow"><ArrowUpRight size={17} /></span></Link>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container-wide">
          <div className="section-header"><div><div className="section-kicker">Choose your space</div><h2 className="section-title">Four vehicles. No confusing categories.</h2></div><Link href="/fleet" className="button-quiet" data-testid="link-home-fleet">See the fleet <ArrowRight size={15} /></Link></div>
          <FleetPreview />
        </div>
      </section>
      <Reviews />
      <BookingCallout />
    </>
  );
}

const fleetVisuals = [
  { model: 'Maruti Suzuki Swift Dzire / Hyundai Aura', image: 'fleet/swift-dzire.png', description: 'Quiet, efficient city travel' },
  { model: 'Maruti Suzuki Ertiga / Rumion', image: 'fleet/ertiga.png', description: 'Flexible space for families' },
  { model: 'Kia Carens', image: 'fleet/kia-carens.jpg', description: 'Room for the longer road' },
  { model: 'Toyota Innova Crysta', image: 'fleet/innova-crysta.jpg', description: 'Our most spacious option' },
] as const;

function FleetPreview() {
  const vehicles = fallbackConfig.vehicleTypes;
  return (
    <div className="fleet-grid">
      {vehicles.map((vehicle, index) => {
        const visual = fleetVisuals[index];
        const rateOption = rateOptions.find((option) => option.vehicle === vehicle.name);
        return (
          <Link className="fleet-card" href={`/rates/${rateOption?.slug}`} key={vehicle.name} data-testid={`card-vehicle-${index}`} aria-label={`View ${vehicle.name} rate`}>
            <div>
              <div className="vehicle-graphic">
                <img src={`${import.meta.env.BASE_URL}${visual.image}`} alt={`${visual.model} taxi`} loading="lazy" />
              </div>
              <h3>{vehicle.name}</h3>
              <p className="vehicle-model">{visual.model}</p>
              <p>{visual.description}</p>
            </div>
            <div className="fleet-specs">
              <span><Users size={12} /> {vehicle.capacity}</span>
              <span><Luggage size={12} /> {vehicle.luggage.split(' ')[0]} bags</span>
              <span className="rate-link">View rate <ArrowUpRight size={12} /></span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function Reviews() {
  return <section className="section-tight"><div className="container-wide"><div className="section-header"><div><div className="section-kicker">A few words from the road</div><h2 className="section-title">Small details make a long ride better.</h2></div></div><div className="review-grid"><div className="review-card"><span className="sample-label">Sample review</span><p>“The booking was clear and the airport handover felt easy.”</p><small>Business traveller · Rajkot</small></div><div className="review-card featured"><span className="sample-label" style={{ color: '#65531b' }}>Sample review</span><p>“We had luggage, two children and a long route ahead. Having the vehicle planned before we landed made all the difference.”</p><small>Family traveller · Ahmedabad</small></div><div className="review-card"><span className="sample-label">Sample review</span><p>“No hunting for a car after a late flight. Just a straightforward next step.”</p><small>Leisure traveller · Somnath</small></div></div></div></section>;
}

function BookingCallout() {
  return <section className="booking-wrap"><div className="container-wide" style={{ textAlign: 'center' }}><div className="section-kicker" style={{ justifyContent: 'center' }}>Ready when you are</div><h2 className="section-title" style={{ margin: '16px auto', maxWidth: 690 }}>Your next ride starts with three minutes of detail.</h2><p style={{ color: '#6e6a61', maxWidth: 520, margin: '0 auto 28px', lineHeight: 1.7 }}>No account. No complicated fare calculator. Just the information needed to plan a better pickup.</p><Link href="/book-taxi" className="button-primary" data-testid="link-home-final-book">Book your taxi <ArrowUpRight size={15} /></Link></div></section>;
}

function PageHero({ eyebrow, title, copy }: { eyebrow: string; title: ReactNode; copy: string }) {
  return <section className="page-hero"><div className="container-wide page-hero-inner"><div><div className="section-kicker">{eyebrow}</div><h1>{title}</h1></div><p>{copy}</p></div></section>;
}

function AirportTaxi() {
  return <><PageHero eyebrow="Arrivals, made calmer" title={<>Hirasar Airport,<br /><em>handled.</em></>} copy="A private taxi is one less decision after a flight. Share your arrival details and we will help shape the ride from terminal to destination." /><section className="section"><div className="container-wide split-grid"><div><div className="section-kicker">The airport flow</div><p className="manifesto">From touchdown to <em>doorstep.</em></p></div><div className="number-list">{[['01', 'Before you fly', 'Send your date, time and destination. Add a flight detail or note if it helps with the pickup plan.'], ['02', 'At Hirasar Airport', 'Your booking confirmation will carry the pickup guidance available for your trip. Keep your phone reachable after landing.'], ['03', 'On the road', 'Choose the space that fits your passengers and luggage. We focus on the details that make the ride feel considered.']].map(([n, t, c]) => <div className="number-item" key={n}><span className="number">{n}</span><div><h3>{t}</h3><p>{c}</p></div></div>)}</div></div></section><section className="section-tight dark-band"><div className="container-wide"><div className="section-header"><div><div className="section-kicker">Useful by design</div><h2 className="section-title">Airport travel without the airport rush.</h2></div><p className="section-intro">The useful information is the useful luxury: a meeting point, a vehicle that fits and a route that has been discussed.</p></div><div className="review-grid"><div className="review-card"><Clock3 size={22} /><h3>Timing first</h3><p style={{ fontSize: 15 }}>We start with when you land or need to depart.</p></div><div className="review-card featured"><MapPin size={22} /><h3>Pickup clarity</h3><p style={{ fontSize: 15 }}>Clear pickup guidance is part of the booking conversation.</p></div><div className="review-card"><ShieldCheck size={22} /><h3>Details shared</h3><p style={{ fontSize: 15 }}>Driver and vehicle details are shared when your booking is confirmed.</p></div></div></div></section><BookingCallout /></>;
}

function ServicePage({ eyebrow, title, copy, promise, details }: { eyebrow: string; title: ReactNode; copy: string; promise: ReactNode; details: Array<[string, string, string]> }) {
  return <><PageHero eyebrow={eyebrow} title={title} copy={copy} /><section className="section"><div className="container-wide split-grid"><div><div className="section-kicker">The service, clearly</div><p className="manifesto">{promise}</p></div><div className="number-list">{details.map(([number, heading, detail]) => <div className="number-item" key={number}><span className="number">{number}</span><div><h3>{heading}</h3><p>{detail}</p></div></div>)}</div></div></section><section className="section-tight dark-band"><div className="container-wide"><div className="section-header"><div><div className="section-kicker">Hirasar Airport specialist</div><h2 className="section-title">Tell us the route. We will help with the rest.</h2></div><p className="section-intro">Availability, timing and vehicle fit are reviewed per enquiry so the answer stays useful for your journey.</p></div><Link href="/book-taxi" className="button-primary button-gold" data-testid={`link-service-book-${eyebrow.toLowerCase().replaceAll(' ', '-')}`}>Book this service <ArrowUpRight size={16} /></Link></div></section></>;
}

function LegalPage({ title, eyebrow, copy }: { title: string; eyebrow: string; copy: string }) {
  return <><PageHero eyebrow={eyebrow} title={<>{title}</>} copy={copy} /><section className="section"><div className="container-wide legal-copy"><h2>Information for customers</h2><p>This page is a launch placeholder for the final business-approved policy text. KINGNO1.COM will publish the applicable terms and privacy information before accepting live customer bookings.</p><h2>What to expect</h2><p>Booking enquiries are reviewed for route, timing, passenger count and vehicle availability. Sending an enquiry does not confirm a ride; a confirmation is shared only after the details are reviewed.</p><h2>Questions</h2><p>For policy questions, use the booking form and include the reference or route you are asking about.</p><Link href="/contact" className="button-primary">Contact the team <ArrowRight size={16} /></Link></div></section></>;
}

function GujaratRoutes() {
  const { routes } = useContext(RouteRateAccessContext);
  return (
    <>
      <PageHero
        eyebrow="A state to cross"
        title={<>The route is<br /><em>the reason.</em></>}
        copy={`From the first city connection to a full-day road journey, explore ${routes.length} planned Gujarat connections with a clear pickup, destination and vehicle choice.`}
      />
      <section className="section">
        <div className="container-wide">
          <div className="section-header">
            <div>
              <div className="section-kicker">{routes.length} Gujarat journeys</div>
              <h2 className="section-title">Choose the road that fits your day.</h2>
            </div>
            <p className="section-intro">Airport departures, city connections and return journeys, each ready to open into its own fare guide.</p>
          </div>
          <div className="route-directory">
            {routes.map((route, index) => (
              <Link
                href={`/${routeRateSlug(route)}`}
                className="destination-card"
                key={`${routeRateSlug(route)}-routes-page`}
                data-testid={`link-all-route-rate-${index}`}
              >
                <span>{String(index + 1).padStart(3, '0')} / {route.kilometres} KM</span>
                <div>
                  <h3>{route.source} → {route.destination}</h3>
                  <p>{route.kilometres} km journey · Pickup and drop fixed for this route</p>
                </div>
                <ArrowUpRight size={17} />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <BookingCallout />
    </>
  );
}

function Fleet() {
  return <><PageHero eyebrow="Space for the journey" title={<>Pick the car<br /><em>by feeling.</em></>} copy="Four vehicle options, each described plainly. Tell us how many people are travelling and what comes with you." /><section className="section"><div className="container-wide"><FleetPreview /><div className="split-grid" style={{ marginTop: 70 }}><div><div className="section-kicker">Our suggestion</div><p className="manifesto">More road. More luggage. <em>More room.</em></p></div><div className="number-list"><div className="number-item"><CarFront className="number" size={20} /><div><h3>For airport arrivals</h3><p>A Sedan is a neat fit for one to three passengers with lighter bags. Choose Ertiga or larger when the group or luggage needs breathing room.</p></div></div><div className="number-item"><Users className="number" size={20} /><div><h3>For family and intercity travel</h3><p>Kia Carens and Innova Crysta are designed around longer stretches, more seats and a little less compromise.</p></div></div></div></div></div></section><BookingCallout /></>;
}

function Rates({ vehicleName }: { vehicleName?: string }) {
  const selectedVehicleName = vehicleName || new URLSearchParams(window.location.search).get('vehicle');
  const selectedVehicle = rateOptions.find((option) => option.vehicle === selectedVehicleName);
  const vehicleDetail = selectedVehicle ? vehicleDetails[selectedVehicle.vehicle] : null;

  if (selectedVehicle && vehicleDetail) {
    return (
      <>
        <PageHero
          eyebrow={`${selectedVehicle.vehicle} rate guide`}
          title={<>{selectedVehicle.vehicle}<br /><em>rate guide.</em></>}
          copy={`${selectedVehicle.vehicle} starts at ${selectedVehicle.rate} per kilometre. Review the vehicle details below, then send your route for a trip-specific fare review.`}
        />
        <section className="section">
          <div className="container-wide">
            <div className="split-grid">
              <div>
                <div className="section-kicker">Your selected vehicle</div>
                <p className="manifesto">{selectedVehicle.vehicle}<br /><em>{selectedVehicle.rate} / km.</em></p>
                <p style={{ color: '#6e6a61', lineHeight: 1.7, maxWidth: 470 }}>{vehicleDetail.summary}</p>
              </div>
              <article className="rate-card selected" aria-label={`${selectedVehicle.vehicle} rate`}>
                <span className="rate-index">01 / VEHICLE</span>
                <h2>{selectedVehicle.vehicle}</h2>
                <p className="vehicle-model">{vehicleDetail.model}</p>
                <div className="rate-amount">{selectedVehicle.rate}<span>/ km</span></div>
                <div className="fleet-specs">
                  <span><Users size={12} /> {vehicleDetail.capacity} passengers</span>
                  <span><Luggage size={12} /> {vehicleDetail.luggage}</span>
                </div>
              </article>
            </div>
          </div>
        </section>
        <BookingPage fixedVehicleName={selectedVehicle.vehicle} />
        <section className="section-tight">
          <div className="container-wide">
            <div className="section-header">
              <div>
                <div className="section-kicker">A better fit for the journey</div>
                <h2 className="section-title">Know what this vehicle is built to do.</h2>
              </div>
              <p className="section-intro">Starting rates are shown per kilometre. The final route total is reviewed around your date, direction, distance and trip details.</p>
            </div>
            <div className="review-grid">
              {vehicleDetail.points.map(([eyebrow, title, copy]) => (
                <div className="review-card" key={eyebrow}>
                  <span className="sample-label">{eyebrow}</span>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container-wide split-grid">
            <div>
              <div className="section-kicker">Before you send the enquiry</div>
              <p className="manifesto">The right details make<br /><em>the rate useful.</em></p>
            </div>
            <div className="rate-copy">
              <p>Tell us where you are starting, where you need to go, when you are travelling and how many people are coming with you. That gives us the context to review the route properly.</p>
              <p>{selectedVehicle.vehicle} is listed at {selectedVehicle.rate} per kilometre as a planning starting point. Tolls, parking, special waiting time, route changes and other trip-specific items are discussed before the booking is confirmed.</p>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHero
        eyebrow="Clear starting rates"
        title={<>Know the rate<br /><em>before the ride.</em></>}
        copy="Four vehicles, four simple starting points. Choose the space that fits your journey, then send the route for a trip-specific fare review."
      />
      <section className="section">
        <div className="container-wide">
          <div className="section-header">
            <div>
              <div className="section-kicker">Vehicle rates</div>
              <h2 className="section-title">Simple numbers. A better place to start.</h2>
            </div>
            <p className="section-intro">Starting rates are shown per kilometre. Your final route total is reviewed around the date, direction, distance and trip details.</p>
          </div>
          <div className="rate-grid">
            {rateOptions.map((option, index) => (
              <Link href={`/rates/${option.slug}`} id={`rate-${option.slug}`} className={`rate-card ${!selectedVehicle && index === 1 ? 'featured' : ''} ${selectedVehicle?.vehicle === option.vehicle ? 'selected' : ''}`} key={option.vehicle} data-testid={`card-rate-${option.slug}`}>
                <span className="rate-index">0{index + 1} / VEHICLE</span>
                <h3>{option.vehicle}</h3>
                <div className="rate-amount">{option.rate}<span>/ km</span></div>
                <p>{option.note}</p>
              </Link>
            ))}
          </div>
          <p className="rate-note">These are starting vehicle rates for planning. Tolls, parking, special waiting time, route changes and other trip-specific items are discussed before the booking is confirmed.</p>
        </div>
      </section>
      <section className="section">
        <div className="container-wide split-grid">
          <div>
            <div className="section-kicker">A rate should answer something</div>
            <p className="manifesto">Less guessing.<br /><em>More useful planning.</em></p>
          </div>
          <div className="rate-copy">
            <p>Choosing a taxi should not begin with a mystery number. You usually already know the important part: where you are starting, where you need to go, how many people are travelling and whether the bags will take up as much room as the passengers. The rate page gives you a practical first look at the vehicle options before you open the booking form.</p>
            <p>The Sedan is the neat, everyday choice at ₹11 per kilometre. It suits a smaller group with lighter luggage and works well for airport drops, city transfers and straightforward one-way rides. It is easy to choose when you want a comfortable private car without paying for space you will not use. If your group is compact and the route is familiar, the Sedan keeps the decision simple.</p>
            <p>The Ertiga starts at ₹14 per kilometre and gives a family or small group more flexibility. It is useful when there are extra bags, children, or people who would rather not make a longer ride feel crowded. The step up from a Sedan is not only about the seat count. It is about keeping the conversation, luggage and journey comfortable when the day does not go exactly to plan.</p>
            <p>Kia Carens is listed at ₹18 per kilometre for travellers who want more breathing room across a longer road. It can be a considered choice for Hirasar Airport connections to Ahmedabad, Jamnagar, Dwarka, Somnath or another Gujarat destination. When the route is part of a family visit, pilgrimage, business day or multi-stop plan, a little additional room can make the hours on the road feel calmer.</p>
            <p>Innova Crysta starts at ₹22 per kilometre and is the spacious option for larger groups, fuller luggage or travellers who value room over the lowest starting number. It is especially worth considering for longer intercity journeys where everyone will be in the car for a while. The best choice is the one that matches the actual day, not simply the cheapest line on a list.</p>
            <p>Use these rates to compare the space you need, then send the pickup, destination, travel date, time, passenger count and vehicle preference. We will review the route and come back with the details that apply to your enquiry. A clear starting rate should make the next conversation easier, not pretend that every journey is identical.</p>
          </div>
        </div>
      </section>
      <section className="section-tight dark-band">
        <div className="container-wide">
          <div className="section-header">
            <div>
              <div className="section-kicker">Before you send the enquiry</div>
              <h2 className="section-title">The right rate starts with the right details.</h2>
            </div>
            <p className="section-intro">A route-specific response is more useful than a promise built from incomplete information.</p>
          </div>
          <div className="number-list">
            {[
              ['01', 'Tell us the real route', 'Add the actual pickup and destination, whether that is Hirasar Airport, Rajkot Railway Station, a hotel or a landmark.'],
              ['02', 'Choose around the people', 'Passenger count and luggage help turn a rate into a vehicle choice that feels comfortable in practice.'],
              ['03', 'Leave room for the day', 'Share the date, time, return plan and any stops so the fare conversation is based on the journey you really have.'],
            ].map(([number, title, copy]) => <div className="number-item" key={number}><span className="number">{number}</span><div><h3>{title}</h3><p>{copy}</p></div></div>)}
          </div>
        </div>
      </section>
      <BookingCallout />
    </>
  );
}

function RatesOverview() {
  return <Rates />;
}

function About() {
  return <><PageHero eyebrow="Why this exists" title={<>A better first<br /><em>hour in Gujarat.</em></>} copy="KINGNO1.COM is designed around a simple moment: arriving somewhere new and wanting the next step to feel dependable." /><section className="section"><div className="container-wide split-grid"><div><div className="section-kicker">Our point of view</div><p className="manifesto">Good travel starts before the <em>engine does.</em></p></div><div><p style={{ fontSize: 18, lineHeight: 1.7, marginTop: 0 }}>We believe booking a taxi should not require local knowledge, repeated calls or a last-minute scramble. The useful things are simple: ask the right questions, describe the vehicle honestly and make the pickup plan easy to understand.</p><p style={{ color: '#706d66', lineHeight: 1.7 }}>We are building a customer-facing service for travellers moving through Hirasar Airport and Gujarat. Availability, driver details and route specifics are confirmed per enquiry so the information you receive is relevant to your trip.</p></div></div></section><section className="section-tight dark-band"><div className="container-wide"><div className="section-header"><div><div className="section-kicker">Service principles</div><h2 className="section-title">Calm is a feature.</h2></div></div><div className="number-list">{[['01', 'Say what is true', 'Clear vehicle options and service information, without grand promises.'], ['02', 'Design for tired travellers', 'A good booking flow respects small screens, flight times and the attention left after a long day.'], ['03', 'Keep the route open', 'Gujarat is not one destination. It is a network of cities, coastlines, temples and reasons to travel.']].map(([n, t, c]) => <div className="number-item" key={n}><span className="number">{n}</span><div><h3>{t}</h3><p>{c}</p></div></div>)}</div></div></section><BookingCallout /></>;
}

function DriverPartnersPage() {
  return (
    <>
      <PageHero
        eyebrow="For driver partners"
        title={<>If you are<br /><em>a driver.</em></>}
        copy="Sirf Taxi Partner presents a network for drivers and outstation passengers, with a focus on finding return-route trips and reducing empty kilometres."
      />
      <section className="section">
        <div className="container-wide split-grid">
          <div>
            <div className="section-kicker">Meet Sirf Taxi Partner</div>
            <p className="manifesto">Make the return journey <em>count.</em></p>
          </div>
          <div>
            <p style={{ fontSize: 17, lineHeight: 1.75, marginTop: 0, color: '#68665f' }}>
              Sirf Taxi Partner describes itself as a driver-partner platform connecting outstation drivers with passengers travelling along matching routes. Its website highlights return-trip matching, sharing trip opportunities with other drivers, and tools for managing bookings and earnings.
            </p>
            <p style={{ color: '#68665f', lineHeight: 1.75 }}>
              The driver app listing describes features such as return-route matching, driver and vehicle profiles, transparent trip pricing, and OTP trip confirmation. Availability, onboarding requirements, and app features may change, so check Sirf Taxi Partner’s own website and app listing for the latest information.
            </p>
          </div>
        </div>
      </section>
      <section className="section-tight dark-band">
        <div className="container-wide">
          <div className="section-header">
            <div>
              <div className="section-kicker">Explore the partner platform</div>
              <h2 className="section-title">See whether it fits your next route.</h2>
            </div>
            <p className="section-intro">Visit the partner website to learn more, or open the Android app listing to review details and download the driver app.</p>
          </div>
          <div className="hero-actions">
            <a className="button-primary button-gold" href="https://play.google.com/store/apps/details?id=com.sirftaxipartner.driver" target="_blank" rel="noopener noreferrer" data-testid="link-driver-app">
              Download the driver app <ArrowUpRight size={16} />
            </a>
            <a className="button-quiet" style={{ color: 'var(--paper)', borderColor: 'rgba(247, 244, 236, .45)' }} href="https://sirftaxipartner.com/" target="_blank" rel="noopener noreferrer" data-testid="link-driver-partner-site">
              Visit Sirf Taxi Partner <ArrowUpRight size={16} />
            </a>
          </div>
          <p style={{ color: '#c6c5bf', lineHeight: 1.7, fontSize: 13, marginTop: 22 }}>
            Sirf Taxi Partner is described here based on information on its public website and Google Play listing. Please contact its team directly for driver onboarding and platform support.
          </p>
        </div>
      </section>
    </>
  );
}

function Contact() {
  return <><PageHero eyebrow="Need a hand?" title={<>Start with a<br /><em>conversation.</em></>} copy="For a route question, a change to an enquiry or help choosing a vehicle, use the booking form. It gives us the details needed to respond usefully." /><section className="section"><div className="container-wide booking-layout"><div><div className="section-kicker">Customer-safe contact</div><p className="manifesto">No invented promises. Just a clear <em>next step.</em></p><p style={{ color: '#706d66', lineHeight: 1.7 }}>Call or email us directly, or send a booking enquiry with your travel date and destination for a route-specific response.</p><div style={{ marginTop: 28, display: 'grid', gap: 14 }}><a href="tel:+919106983722" className="button-quiet" data-testid="link-contact-call"><Phone size={16} /> +91 9106983722</a><a href="mailto:gogacab@ahmedabadairporttaxi.com" className="button-quiet" data-testid="link-contact-email">gogacab@ahmedabadairporttaxi.com</a></div></div><div className="booking-form"><h2 style={{ font: '500 30px var(--app-font-serif)', marginTop: 0 }}>The quickest way to get help</h2><p style={{ color: '#706d66', lineHeight: 1.6 }}>Send the journey details and we can respond with the right questions.</p><Link href="/book-taxi" className="button-primary" data-testid="link-contact-book">Open booking form <ArrowRight size={16} /></Link></div></div></section></>;
}

function FAQ() {
  const [open, setOpen] = useState(0);
  return <><PageHero eyebrow="Questions, answered" title={<>The useful<br /><em>shortlist.</em></>} copy="A few straightforward answers for airport pickups, vehicle choices and longer journeys across Gujarat." /><section className="section"><div className="container-wide"><div className="faq-list">{faqs.map(([question, answer], index) => <div className="faq-item" key={question}><button className="faq-question" onClick={() => setOpen(open === index ? -1 : index)} aria-expanded={open === index} data-testid={`button-faq-${index}`}><span>{question}</span>{open === index ? <X size={18} /> : <ChevronDown size={18} />}</button>{open === index && <div className="faq-answer" data-testid={`text-faq-answer-${index}`}>{answer}</div>}</div>)}</div></div></section><BookingCallout /></>;
}

function RouteRatesDirectory() {
  const { routes } = useContext(RouteRateAccessContext);
  return (
    <>
      <PageHero
        eyebrow="Fixed route rates"
        title={<>Know the route.<br /><em>Choose the car.</em></>}
        copy="Browse every planned KINGNO1.COM connection. Each journey has its own distance, four vehicle prices and a booking form with the pickup and destination already set."
      />
      <section className="section">
        <div className="container-wide">
          <div className="section-header">
            <div>
              <div className="section-kicker">{routes.length} route entries</div>
              <h2 className="section-title">A clear fare for the road ahead.</h2>
            </div>
            <p className="section-intro">Choose a route to compare Sedan, Ertiga, Kia Carens and Innova Crysta prices for the exact pickup and drop.</p>
          </div>
          <div className="route-directory">
            {routes.map((route, index) => (
              <Link
                href={`/${routeRateSlug(route)}`}
                className="destination-card"
                key={`${routeRateSlug(route)}-${index}`}
                data-testid={`link-route-rate-${index}`}
              >
                <span>{String(index + 1).padStart(3, '0')} / {route.kilometres} KM</span>
                <div>
                  <h3>{route.source} → {route.destination}</h3>
                  <p>{route.kilometres} km journey · Pickup and drop fixed for this route</p>
                </div>
                <ArrowUpRight size={17} />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function RouteRatesPage() {
  const [location] = useLocation();
  const routeAccess = useContext(RouteRateAccessContext);
  const slug = location.split('?')[0].replace(/\/$/, '').slice(1);
  const baseRoute = routeAccess.routes.find((item) => routeRateSlug(item) === slug) ?? routeAccess.routes[0];
  const unlockedRoute = routeAccess.unlockedRoute?.routeSlug === slug ? routeAccess.unlockedRoute : null;
  const route = unlockedRoute && baseRoute
    ? { ...baseRoute, kilometres: unlockedRoute.kilometres, rates: unlockedRoute.rates }
    : baseRoute;
  if (!route) return <NotFound />;
  const submitAccess = useSubmitRouteRateAccess();
  const hasRouteAccess = routeAccess.routeSlug === slug;
  const [accessFormOpen, setAccessFormOpen] = useState(false);
  const [accessMobile, setAccessMobile] = useState('');
  const [accessError, setAccessError] = useState('');
  const requestedVehicle = new URLSearchParams(window.location.search).get('vehicle');
  const initialVehicle = routeVehicleOptions.find((vehicle) => vehicle.name === requestedVehicle)?.name;

  useEffect(() => {
    setAccessMobile('');
    setAccessError('');
    setAccessFormOpen(false);
  }, [slug]);

  const requestRouteRates = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const mobile = accessMobile.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setAccessError('Enter a valid 10-digit Indian mobile number.');
      return;
    }

    setAccessError('');
    submitAccess.mutate(
      {
        data: {
          mobile,
          routeSlug: routeRateSlug(route),
          source: route.source,
          destination: route.destination,
          distanceKm: route.kilometres,
          pageUrl: window.location.href.split('#')[0],
          rates: {
            sedan: route.rates.Sedan,
            ertiga: route.rates.Ertiga,
            kiaCarens: route.rates['Kia Carens'],
            innovaCrysta: route.rates['Innova Crysta'],
          },
        },
      },
      {
        onSuccess: (result) => {
          setAccessMobile('');
          routeAccess.grantAccess(routeRateSlug(route), {
            kilometres: result.kilometres,
            rates: result.rates,
          });
        },
        onError: () => setAccessError('We could not send your route request. Please try again.'),
      },
    );
  };

  useEffect(() => {
    if (window.location.hash !== '#route-booking') return;
    requestAnimationFrame(() => document.getElementById('route-booking')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [location]);

  return (
    <>
      <section className="route-hero">
        <div className="container-wide route-hero-inner">
          <div className="route-hero-copy reveal">
            <div className="route-hero-kicker">KINGNO1 · ROUTE FARES · GUJARAT</div>
            <h1>{route.source}<br /><span>to {route.destination}</span></h1>
            <p>A pre-booked journey, planned around your pickup and destination. Compare the listed route distance, then enquire when you’re ready.</p>
          </div>
          <div className="route-hero-stamp" aria-label={`${route.kilometres} kilometres, one way`}>
            <span>LISTED DISTANCE</span>
            <strong>{route.kilometres}</strong>
            <small>KM · ONE WAY</small>
          </div>
        </div>
      </section>
      {routeAccess.distanceError && (
        <div className="container-wide route-distance-update-warning" role="status" data-testid="status-route-distance-refresh">
          Current saved distance updates could not be loaded. The listed route information may be out of date.
        </div>
      )}
      <RouteMap key={slug} route={route} />
      {!hasRouteAccess ? (
        <section className="section route-rate-access-section" id="route-fare-access">
          <div className="container-wide">
            <div className="route-access-layout">
              <div>
                <div className="section-kicker">The public route guide</div>
                <h2 className="section-title">A clearer plan<br />starts here.</h2>
                <p className="route-access-copy">Explore the route guide below without signing in. To view the listed vehicle fares and open the route booking form, share a mobile number with our booking team.</p>
              </div>
              <div className="route-rate-access-panel" data-testid="panel-route-rate-access">
                <div className="section-kicker">Unlock this route</div>
                <h2>See the fares &amp; enquiry form</h2>
                <p className="route-rate-access-description">The guide stays public. Choose to view this route’s listed vehicle fares and booking form by sharing a mobile number with our booking team.</p>
                {!accessFormOpen ? (
                  <button
                    type="button"
                    className="route-rate-access-cta"
                    aria-expanded="false"
                    aria-controls="route-rate-access-form"
                    onClick={() => setAccessFormOpen(true)}
                    data-testid="button-open-route-rate-access"
                  >
                    Enter number to view fares <ArrowRight size={15} />
                  </button>
                ) : (
                <form id="route-rate-access-form" onSubmit={requestRouteRates} className="route-rate-access-form">
                  <label htmlFor="route-rate-mobile">Mobile number <span>10 digits · required</span></label>
                  <div className="route-rate-access-controls">
                    <span className="route-rate-country-code" aria-hidden="true">+91</span>
                    <input
                      id="route-rate-mobile"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      value={accessMobile}
                      onChange={(event) => {
                        setAccessMobile(event.target.value.replace(/\D/g, '').slice(0, 10));
                        setAccessError('');
                      }}
                      placeholder="Enter mobile number"
                      maxLength={10}
                      pattern="[6-9][0-9]{9}"
                      aria-describedby="route-rate-access-note route-rate-access-error"
                      required
                      data-testid="input-route-rate-mobile"
                    />
                    <button type="submit" disabled={submitAccess.isPending} data-testid="button-submit-route-rate-access">
                      {submitAccess.isPending ? 'Sending…' : 'View route fares'} <ArrowRight size={15} />
                    </button>
                  </div>
                  {accessError && <p id="route-rate-access-error" className="route-rate-access-error" role="alert">{accessError}</p>}
                  <p id="route-rate-access-note" className="route-rate-access-note">By continuing, you ask KINGNO1’s booking team to contact you about this route. No booking is confirmed by this step.</p>
                </form>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="section route-fares-section">
            <div className="container-wide">
              <div className="section-header">
                <div>
                  <div className="section-kicker">Listed one-way fares</div>
                  <h2 className="section-title">Choose your<br />travel class.</h2>
                </div>
                <p className="section-intro">For {route.source} to {route.destination}, {route.kilometres} km one way. Compare the published vehicle totals, then send your trip details for availability review.</p>
              </div>
              <p className="route-fare-caption"><span>VEHICLE</span><span>LISTED ROUTE TOTAL</span></p>
              <div className="rate-grid">
                {routeVehicleOptions.map((vehicle, index) => (
                  <a
                    href={`/${routeRateSlug(route)}?vehicle=${encodeURIComponent(vehicle.name)}#route-booking`}
                    className={`rate-card route-rate-link route-fare-card ${index === 1 ? 'featured' : ''}`}
                    key={vehicle.name}
                    aria-label={`Book ${vehicle.name} for ${route.source} to ${route.destination} at ₹${route.rates[vehicle.rateKey]}`}
                    data-testid={`card-route-rate-${vehicle.rateKey.toLowerCase().replaceAll(' ', '-')}`}
                  >
                    <span className="rate-index">0{index + 1} · UP TO {vehicleDetails[vehicle.name].capacity} PASSENGERS</span>
                    <h3>{vehicle.name}</h3>
                    <div className="rate-amount">₹{route.rates[vehicle.rateKey]}<span> one way</span></div>
                    <p>{vehicle.note}</p>
                    <span className="route-rate-link-cta">Enquire with this vehicle <ArrowUpRight size={15} /></span>
                  </a>
                ))}
              </div>
              <p className="rate-note">Listed total applies to the route endpoints shown and selected vehicle. Additional stops, waiting, changed pickup details or a return journey need separate review. Availability and final trip details are confirmed after enquiry.</p>
            </div>
          </section>
          <section className="section route-clarity-section">
            <div className="container-wide split-grid">
              <div>
                <div className="section-kicker">A route, not a guess</div>
                <p className="manifesto">Know the route.<br /><em>Then make a plan.</em></p>
              </div>
              <div className="rate-copy">
                <p>This page is built around the listed journey from {route.source} to {route.destination}. The distance shown comes from KINGNO1’s fare data; it is not a promise of road mileage or arrival time.</p>
                <p>Select the vehicle around your passengers and luggage. The form keeps the listed endpoints in place while you add your travel date, time and contact details. KINGNO1 is a pre-booked travel-service facilitator; submitting an enquiry starts an availability review and does not confirm a ride.</p>
              </div>
            </div>
          </section>
          <RouteBookingForm route={route} initialVehicle={initialVehicle} />
        </>
      )}
      <RelatedRouteCards route={route} routes={getRelatedRoutePages(route)} />
    </>
  );
}

function RelatedRouteCards({ route, routes }: { route: (typeof routeRates)[number]; routes: (typeof routeRates)[number][] }) {
  if (!routes.length) return null;
  return (
    <section className="route-related-section">
      <div className="container-wide">
        <div className="route-related-heading">
          <div><div className="section-kicker">Keep planning</div><h2>Other listed routes</h2></div>
          <Link href="/taxi-routes" className="route-related-all">Browse route directory <ArrowUpRight size={15} /></Link>
        </div>
        <div className="route-related-grid">
          {routes.slice(0, 4).map((item, index) => (
            <Link key={routeRateSlug(item)} href={`/${routeRateSlug(item)}`} className="route-related-card" data-testid={`link-related-route-${index}`}>
              <span>{item.kilometres} KM · ONE WAY</span>
              <strong>{item.source} <i>to</i> {item.destination}</strong>
              <small>View route guide <ArrowRight size={13} /></small>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function RouteBookingForm({ route, initialVehicle }: { route: (typeof routeRates)[number]; initialVehicle?: (typeof routeVehicleOptions)[number]['name'] }) {
  const createBooking = useCreateBookingEnquiry();
  const [form, setForm] = useState<BookingEnquiryInput>(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      tripType: 'One Way',
      pickup: route.source,
      destination: route.destination,
      travelDate: params.get('travelDate') || '',
      travelTime: params.get('travelTime') || '',
      passengers: 1,
      vehicle: initialVehicle || 'Sedan',
      customerName: '',
      mobile: '',
      whatsappNumber: '',
      notes: '',
    };
  });
  const [submitted, setSubmitted] = useState<{ reference: string; receivedAt: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [whatsappSameAsMobile, setWhatsappSameAsMobile] = useState(false);
  const selectedVehicle = routeVehicleOptions.find((vehicle) => vehicle.name === form.vehicle) || routeVehicleOptions[0];
  const selectedCapacity = vehicleDetails[selectedVehicle.name].capacity;

  useEffect(() => {
    if (initialVehicle && initialVehicle !== form.vehicle) {
      setForm((current) => ({ ...current, vehicle: initialVehicle }));
    }
  }, [initialVehicle, form.vehicle]);

  const update = (key: keyof BookingEnquiryInput, value: string | number) => {
    setForm((current) => {
      if (key === 'vehicle' && typeof value === 'string') {
        const capacity = vehicleDetails[value as (typeof routeVehicleOptions)[number]['name']].capacity;
        return { ...current, vehicle: value, passengers: Math.min(current.passengers, capacity) };
      }
      return { ...current, [key]: value };
    });
    if (errors[key]) setErrors((current) => ({ ...current, [key]: '' }));
  };
  const updateMobile = (value: string) => {
    setForm((current) => ({ ...current, mobile: value, whatsappNumber: whatsappSameAsMobile ? value : current.whatsappNumber }));
    setErrors((current) => ({ ...current, mobile: '', whatsappNumber: '' }));
  };
  const toggleWhatsAppSameAsMobile = (checked: boolean) => {
    setWhatsappSameAsMobile(checked);
    if (checked) setForm((current) => ({ ...current, whatsappNumber: current.mobile }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.travelDate) next.travelDate = 'Choose a date.';
    if (!form.travelTime) next.travelTime = 'Choose a time.';
    if (form.customerName.trim().length < 2) next.customerName = 'Add your name.';
    if (!indianMobilePattern.test(form.mobile)) next.mobile = 'Enter a 10-digit Indian mobile number.';
    if (!indianMobilePattern.test(form.whatsappNumber)) next.whatsappNumber = 'Enter a 10-digit WhatsApp number.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    createBooking.mutate(
      { data: form },
      { onSuccess: (result) => setSubmitted({ reference: result.reference, receivedAt: result.receivedAt }) },
    );
  };

  if (submitted) {
    return (
      <section className="route-booking-wrap">
        <div className="container-wide route-booking-success">
          <div className="route-booking-form">
            <div className="route-booking-header">
              <h2>Booking received</h2>
              <span>{route.source} → {route.destination}</span>
            </div>
            <div className="route-booking-success-body" data-testid="status-route-booking-success">
              <strong>Reference {submitted.reference}</strong>
              <p>We received your {selectedVehicle.name} enquiry for {route.source} to {route.destination}.</p>
              <span>Received {new Date(submitted.receivedAt).toLocaleString()}</span>
              <div className="route-booking-success-actions">
                <a href={buildWhatsAppLink(form, submitted.reference)} className="button-primary button-whatsapp" data-testid="link-route-share-whatsapp">Share details on WhatsApp</a>
                <Link href="/" className="button-primary">Back to home</Link>
                <Link href="/gujarat-routes" className="button-quiet">Explore routes</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="route-booking-wrap" id="route-booking">
      <div className="container-wide route-booking-layout">
        <div className="route-booking-context">
          <div className="section-kicker">Book this route</div>
          <p className="manifesto">Choose the car.<br /><em>Set the time.</em></p>
          <p>Pick the fleet option that fits your group, then share when you want to travel. The route information above the form stays fixed to this journey.</p>
        </div>
        <div className="route-booking-form-column">
          <div className="route-booking-route-block">
            <div className="route-booking-route-heading">Route information</div>
            <div className="route-booking-route">
              <span>FIXED JOURNEY</span>
              <strong>{route.source} → {route.destination}</strong>
              <small>{route.kilometres} km · One way</small>
            </div>
          </div>
          <form className="route-booking-form" onSubmit={submit} noValidate data-testid="form-route-booking">
            <div className="route-booking-header">
              <h2>Book your Taxi</h2>
              <span>{route.kilometres} km route · Rates include the selected fleet price</span>
            </div>
            <div className="route-booking-body">
              <div className="route-booking-field">
                <label htmlFor="route-vehicle">Select Taxi</label>
                <select id="route-vehicle" value={form.vehicle} onChange={(event) => update('vehicle', event.target.value)} data-testid="select-route-vehicle">
                  {routeVehicleOptions.map((vehicle) => (
                    <option value={vehicle.name} key={vehicle.name}>
                      {vehicle.name} ₹{route.rates[vehicle.rateKey]} · up to {vehicleDetails[vehicle.name].capacity}
                    </option>
                  ))}
                </select>
                <span className="route-booking-helper">{selectedVehicle.note} Maximum {selectedCapacity} passengers.</span>
              </div>
              <div className="route-booking-field">
                <label htmlFor="route-travel-date">Date &amp; Time</label>
                <div className="route-booking-datetime">
                  <input id="route-travel-date" type="date" value={form.travelDate} onChange={(event) => update('travelDate', event.target.value)} data-testid="input-route-travel-date" />
                  <input id="route-travel-time" type="time" value={form.travelTime} onChange={(event) => update('travelTime', event.target.value)} data-testid="input-route-travel-time" />
                </div>
                {(errors.travelDate || errors.travelTime) && <span className="error-text">{errors.travelDate || errors.travelTime}</span>}
              </div>
              <div className="route-booking-field route-passengers-field">
                <label htmlFor="route-passengers">Passengers</label>
                <input
                  id="route-passengers"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={selectedCapacity}
                  value={form.passengers}
                  onChange={(event) => update('passengers', Math.min(Math.max(Number(event.target.value) || 1, 1), selectedCapacity))}
                  aria-describedby="route-passengers-note"
                  data-testid="input-route-passengers"
                />
                <span id="route-passengers-note" className="route-booking-helper">Capacity for {selectedVehicle.name}: up to {selectedCapacity} passengers.</span>
              </div>
              <div className="route-booking-field">
                <label htmlFor="route-notes">Description <span>(optional)</span></label>
                <textarea id="route-notes" value={form.notes} onChange={(event) => update('notes', event.target.value)} placeholder="Any special requirements or notes" data-testid="input-route-description" />
              </div>
              <div className="route-booking-contact">
                <div className="route-booking-contact-title">Contact details</div>
                <div className="route-booking-contact-grid">
                  <div className="route-booking-field">
                    <label htmlFor="route-customer-name">Your name</label>
                    <input id="route-customer-name" value={form.customerName} onChange={(event) => update('customerName', event.target.value)} placeholder="Name for the booking" data-testid="input-route-customer-name" />
                    {errors.customerName && <span className="error-text">{errors.customerName}</span>}
                  </div>
                  <div className="route-booking-field">
                    <label htmlFor="route-mobile">Mobile number</label>
                    <input id="route-mobile" inputMode="numeric" value={form.mobile} onChange={(event) => updateMobile(event.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit mobile number" data-testid="input-route-mobile" />
                    {errors.mobile && <span className="error-text">{errors.mobile}</span>}
                  </div>
                  <div className="route-booking-field">
                    <label htmlFor="route-whatsapp-number">WhatsApp number</label>
                    <input id="route-whatsapp-number" inputMode="numeric" value={form.whatsappNumber} onChange={(event) => update('whatsappNumber', event.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit WhatsApp number" disabled={whatsappSameAsMobile} data-testid="input-route-whatsapp-number" />
                    {errors.whatsappNumber && <span className="error-text">{errors.whatsappNumber}</span>}
                  </div>
                </div>
                <label className="whatsapp-same-field">
                  <input type="checkbox" checked={whatsappSameAsMobile} onChange={(event) => toggleWhatsAppSameAsMobile(event.target.checked)} data-testid="checkbox-route-whatsapp-same" />
                  <span>My WhatsApp number is the same as my mobile number</span>
                </label>
              </div>
              {createBooking.isError && <p className="error-text" data-testid="status-route-booking-error">We could not send that booking. Please check the details and try again.</p>}
              <p className="route-booking-note">Your enquiry is for the selected {selectedVehicle.name} at ₹{route.rates[selectedVehicle.rateKey]}. Availability is confirmed after we review the route details. Note: We are a pre-booked travel service facilitator.</p>
              <button type="submit" className="route-booking-submit" disabled={createBooking.isPending} data-testid="button-route-booking">
                {createBooking.isPending ? 'SENDING…' : 'BOOK NOW'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

function BookingPage({ fixedVehicleName, fixedPickup, fixedDestination }: { fixedVehicleName?: string; fixedPickup?: string; fixedDestination?: string }) {
  const [, navigate] = useLocation();
  const configQuery = useGetBookingConfig({ query: { queryKey: getGetBookingConfigQueryKey() } });
  const createBooking = useCreateBookingEnquiry();
  const config = configQuery.data || fallbackConfig;
  const fixedVehicle = fixedVehicleName
    ? config.vehicleTypes.find((item) => item.name === fixedVehicleName) || fallbackConfig.vehicleTypes.find((item) => item.name === fixedVehicleName)
    : undefined;
  const vehicleOptions = fixedVehicle ? [fixedVehicle] : config.vehicleTypes;
  const passengerLimit = fixedVehicle?.capacity || 7;
  const [form, setForm] = useState<BookingEnquiryInput>(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedPassengers = Number(params.get('passengers')) || 1;
    return {
      tripType: params.get('tripType') || fallbackConfig.tripTypes[0],
       pickup: fixedPickup || params.get('pickup') || 'Hirasar Airport',
       destination: fixedDestination || params.get('destination') || '',
      travelDate: params.get('travelDate') || '',
      travelTime: params.get('travelTime') || '',
      passengers: Math.min(Math.max(requestedPassengers, 1), passengerLimit),
      vehicle: fixedVehicleName || params.get('vehicle') || fallbackConfig.vehicleTypes[0].name,
      customerName: '',
      mobile: '',
       whatsappNumber: '',
      notes: '',
    };
  });
  const [submitted, setSubmitted] = useState<{ reference: string; receivedAt: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
   const [whatsappSameAsMobile, setWhatsappSameAsMobile] = useState(false);
  const update = (key: keyof BookingEnquiryInput, value: string | number) => {
    if ((key === 'pickup' && fixedPickup) || (key === 'destination' && fixedDestination) || (key === 'vehicle' && fixedVehicleName)) return;
    const nextForm = { ...form, [key]: value } as BookingEnquiryInput;
    setForm(nextForm);
    if (!fixedPickup && !fixedDestination && (key === 'pickup' || key === 'destination')) {
      const route = findRouteRateByEndpoints(nextForm.pickup, nextForm.destination);
      if (route) {
        navigate(routeRatePageHref(route, {
          vehicle: nextForm.vehicle,
          travelDate: nextForm.travelDate,
          travelTime: nextForm.travelTime,
        }));
      }
    }
  };
   const updateMobile = (value: string) => {
     setForm((current) => ({ ...current, mobile: value, whatsappNumber: whatsappSameAsMobile ? value : current.whatsappNumber }));
     setErrors((current) => ({ ...current, mobile: '', whatsappNumber: '' }));
   };
   const toggleWhatsAppSameAsMobile = (checked: boolean) => {
     setWhatsappSameAsMobile(checked);
     if (checked) setForm((current) => ({ ...current, whatsappNumber: current.mobile }));
   };
  useEffect(() => {
    const lists = [
      ['booking-pickup-suggestions', pickupSuggestions],
      ['booking-destination-suggestions', destinationSuggestions],
    ] as const;
    const created: HTMLDataListElement[] = [];
    for (const [id, values] of lists) {
      const list = document.createElement('datalist');
      list.id = id;
      values.forEach((value) => {
        const option = document.createElement('option');
        option.value = value;
        list.appendChild(option);
      });
      document.body.appendChild(list);
      created.push(list);
    }
    document.getElementById('pickup')?.setAttribute('list', 'booking-pickup-suggestions');
    document.getElementById('destination')?.setAttribute('list', 'booking-destination-suggestions');
    return () => created.forEach((list) => list.remove());
  }, []);
  useEffect(() => {
    setForm((current) => {
      let next = current;
      if (fixedVehicleName && current.vehicle !== fixedVehicleName) next = { ...next, vehicle: fixedVehicleName };
      if (fixedPickup && current.pickup !== fixedPickup) next = { ...next, pickup: fixedPickup };
      if (fixedDestination && current.destination !== fixedDestination) next = { ...next, destination: fixedDestination };
      return next;
    });
  }, [fixedVehicleName, fixedPickup, fixedDestination]);
  const validate = () => {
    const next: Record<string, string> = {};
    if (form.pickup.trim().length < 2) next.pickup = 'Add your pickup point.';
    if (form.destination.trim().length < 2) next.destination = 'Add a destination.';
    if (!form.travelDate) next.travelDate = 'Choose a travel date.';
    if (!form.travelTime) next.travelTime = 'Choose a travel time.';
    if (form.customerName.trim().length < 2) next.customerName = 'Add your name.';
     if (!indianMobilePattern.test(form.mobile)) next.mobile = 'Enter a 10-digit Indian mobile number.';
     if (!indianMobilePattern.test(form.whatsappNumber)) next.whatsappNumber = 'Enter a 10-digit WhatsApp number.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    createBooking.mutate({ data: form }, { onSuccess: (result) => setSubmitted({ reference: result.reference, receivedAt: result.receivedAt }) });
  };
   if (submitted) return <><PageHero eyebrow="Enquiry received" title={<>Your journey is<br /><em>in motion.</em></>} copy="Keep this reference for your records. The next step is a confirmation with the details for your route." /><section className="section"><div className="container-wide" style={{ maxWidth: 700 }}><div className="success-panel" data-testid="status-booking-success"><strong>Reference {submitted.reference}</strong><span>Received {new Date(submitted.receivedAt).toLocaleString()}</span></div><div style={{ marginTop: 30, display: 'flex', gap: 12, flexWrap: 'wrap' }}><a href={buildWhatsAppLink(form, submitted.reference)} className="button-primary button-whatsapp" data-testid="link-share-whatsapp">Share details on WhatsApp</a><Link href="/" className="button-primary" data-testid="link-success-home">Back to home</Link><Link href="/gujarat-routes" className="button-quiet" data-testid="link-success-routes">Explore routes</Link></div></div></section></>;
   return <><PageHero eyebrow="Make it official" title={<>Book your<br /><em>next ride.</em></>} copy={fixedVehicleName ? `Send your route details and we will review availability for the ${fixedVehicleName}.` : 'A short enquiry is all we need to start. We will review availability and follow up with the route details.'} /><section className="booking-wrap"><div className="container-wide booking-layout"><div className="booking-intro"><div className="section-kicker">One clear form</div><p className="manifesto">Travel details in.<br /><em>Guesswork out.</em></p><p style={{ color: '#6e6a61', lineHeight: 1.7 }}>The form uses the live service options when available. If the options are still loading, a sensible local list is shown so you can keep moving.</p>{fixedVehicleName && <p className="form-note">Vehicle fixed to {fixedVehicleName} for this enquiry.</p>}{configQuery.isLoading && <p className="form-note" data-testid="status-config-loading">Loading current vehicle options…</p>}{configQuery.isError && <p className="form-note" data-testid="status-config-error"><CircleAlert size={14} style={{ verticalAlign: 'middle' }} /> Showing standard options while we reconnect.</p>}</div><form className="booking-form" onSubmit={submit} noValidate data-testid="form-booking"><div className="form-grid"><div className="field"><label htmlFor="tripType">Trip type</label><select id="tripType" value={form.tripType} onChange={(e) => update('tripType', e.target.value)} data-testid="select-trip-type">{config.tripTypes.map((item) => <option key={item} value={item}>{item}</option>)}</select></div><div className="field"><label htmlFor="vehicle">Vehicle{fixedVehicleName ? ' (fixed)' : ''}</label><select id="vehicle" value={form.vehicle} onChange={(e) => update('vehicle', e.target.value)} disabled={Boolean(fixedVehicleName)} data-testid="select-vehicle">{vehicleOptions.map((item) => <option key={item.name} value={item.name}>{item.name} · {item.capacity} seats</option>)}</select></div><div className="field"><label htmlFor="pickup">Pickup point</label><input id="pickup" value={form.pickup} onChange={(e) => update('pickup', e.target.value)} placeholder="Hirasar Airport, Rajkot" data-testid="input-pickup" />{errors.pickup && <span className="error-text">{errors.pickup}</span>}</div><div className="field"><label htmlFor="destination">Destination</label><input id="destination" value={form.destination} onChange={(e) => update('destination', e.target.value)} placeholder="City, hotel or landmark" data-testid="input-destination" />{errors.destination && <span className="error-text">{errors.destination}</span>}</div><div className="field"><label htmlFor="travelDate">Travel date</label><input id="travelDate" type="date" value={form.travelDate} onChange={(e) => update('travelDate', e.target.value)} data-testid="input-travel-date" />{errors.travelDate && <span className="error-text">{errors.travelDate}</span>}</div><div className="field"><label htmlFor="travelTime">Travel time</label><input id="travelTime" type="time" value={form.travelTime} onChange={(e) => update('travelTime', e.target.value)} data-testid="input-travel-time" />{errors.travelTime && <span className="error-text">{errors.travelTime}</span>}</div><div className="field"><label htmlFor="passengers">Passengers</label><select id="passengers" value={form.passengers} onChange={(e) => update('passengers', Number(e.target.value))} data-testid="select-passengers">{Array.from({ length: passengerLimit }, (_, i) => i + 1).map((n) => <option value={n} key={n}>{n} passenger{n > 1 ? 's' : ''}</option>)}</select></div><div className="field"><label htmlFor="customerName">Your name</label><input id="customerName" value={form.customerName} onChange={(e) => update('customerName', e.target.value)} placeholder="Name for the booking" data-testid="input-customer-name" />{errors.customerName && <span className="error-text">{errors.customerName}</span>}</div><div className="field"><label htmlFor="mobile">Mobile number</label><input id="mobile" inputMode="numeric" value={form.mobile} onChange={(e) => updateMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit mobile number" data-testid="input-mobile" />{errors.mobile && <span className="error-text">{errors.mobile}</span>}</div><div className="field"><label htmlFor="whatsappNumber">WhatsApp number</label><input id="whatsappNumber" inputMode="numeric" value={form.whatsappNumber} onChange={(e) => update('whatsappNumber', e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit WhatsApp number" disabled={whatsappSameAsMobile} data-testid="input-whatsapp-number" />{errors.whatsappNumber && <span className="error-text">{errors.whatsappNumber}</span>}</div><label className="whatsapp-same-field full"><input type="checkbox" checked={whatsappSameAsMobile} onChange={(e) => toggleWhatsAppSameAsMobile(e.target.checked)} data-testid="checkbox-whatsapp-same" /><span>My WhatsApp number is the same as my mobile number</span></label><div className="field full"><label htmlFor="notes">Anything else? <span style={{ textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label><textarea id="notes" value={form.notes} onChange={(e) => update('notes', e.target.value)} placeholder="Flight number, extra luggage, accessibility note…" data-testid="input-notes" /></div></div>{createBooking.isError && <p className="error-text" data-testid="status-booking-error">We could not send that enquiry. Please check the details and try again.</p>}<p className="form-note">By sending this enquiry, you are asking for availability. A booking is confirmed only after the route details are reviewed. Note: We are a pre-booked travel service facilitator.</p><button type="submit" className="button-primary button-gold" style={{ marginTop: 20, width: '100%' }} disabled={createBooking.isPending} data-testid="button-submit-booking">{createBooking.isPending ? 'Sending enquiry…' : 'Send booking enquiry'} <ArrowRight size={16} /></button></form></div></section></>;
}

function DestinationPage() {
  const [location] = useLocation();
  const slug = location.replace('/', '');
  const destination = destinations.find(([key]) => key === slug) || destinations[0];
  const [key, name, description] = destination;
  return <><PageHero eyebrow="Gujarat destination" title={<>A ride to<br /><em>{name}.</em></>} copy={description + '. Tell us your preferred date, pickup and vehicle; we will review the journey with you.'} /><section className="section"><div className="container-wide split-grid"><div><div className="section-kicker">Plan the details</div><p className="manifesto">Leave the route.<br /><em>Keep the moment.</em></p></div><div className="number-list"><div className="number-item"><span className="number">01</span><div><h3>Start point</h3><p>Hirasar Airport, Rajkot or another Gujarat pickup point can be included in your enquiry.</p></div></div><div className="number-item"><span className="number">02</span><div><h3>Vehicle fit</h3><p>Choose from Sedan, Ertiga, Kia Carens or Innova Crysta based on the people and luggage coming with you.</p></div></div><div className="number-item"><span className="number">03</span><div><h3>Journey timing</h3><p>Long-distance availability depends on date, time and vehicle. Sending those details early helps us respond clearly.</p></div></div></div></div></section><section className="section"><div className="container-wide"><div className="section-kicker">Frequently asked</div><h2 className="section-title">The useful things to know before {name}.</h2><div className="route-directory" style={{ marginTop: 35 }}><div className="destination-card"><span>ROUTE</span><div><h3>From Hirasar Airport</h3><p>Start with the airport, your date and the vehicle space you need.</p></div></div><div className="destination-card"><span>PLANNING</span><div><h3>Book ahead</h3><p>Earlier enquiries help with long-distance availability and early departures.</p></div></div><div className="destination-card"><span>DETAILS</span><div><h3>Trip-specific reply</h3><p>Timing and availability are reviewed for each enquiry rather than guessed.</p></div></div></div></div></section><section className="section-tight dark-band"><div className="container-wide"><div className="section-header"><div><div className="section-kicker">A considered departure</div><h2 className="section-title">{name} is better when the ride is already part of the plan.</h2></div><p className="section-intro">This page is a route starting point, not a promise of a fixed fare or timing. Send the enquiry for a trip-specific response.</p></div><Link href={`/book-taxi?destination=${encodeURIComponent(name)}`} className="button-primary button-gold" data-testid={`link-destination-book-${key}`}>Plan this journey <ArrowUpRight size={16} /></Link></div></section></>;
}

function DestinationRoutePage() {
  const [location] = useLocation();
  const slug = location.split('?')[0].replace(/^\//, '');
  const destination = destinations.find(([key]) => key === slug) || destinations[0];
  const [key, name] = destination;
  const detail = destinationDetails[key] || destinationDetails.ahmedabad;

  return (
    <>
      <PageHero
        eyebrow={detail.eyebrow}
        title={<>{detail.titleStart}<br /><em>{detail.titleEmphasis}</em></>}
        copy={detail.copy}
      />
      <section className="section route-story">
        <div className="container-wide">
          <div className="section-kicker">The route in plain words</div>
          <p style={{ maxWidth: 820, fontSize: 18, lineHeight: 1.75, color: '#4f4c46', margin: '18px 0 0' }}>{detail.routeStory}</p>
        </div>
      </section>
      <section className="section">
        <div className="container-wide split-grid">
          <div>
            <div className="section-kicker">The shape of this journey</div>
            <p className="manifesto">{detail.manifestoStart}<br /><em>{detail.manifestoEmphasis}</em></p>
          </div>
          <div className="number-list">
            {detail.steps.map(([number, title, copy]) => (
              <div className="number-item" key={number}>
                <span className="number">{number}</span>
                <div><h3>{title}</h3><p>{copy}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container-wide">
          <div className="section-header">
            <div>
              <div className="section-kicker">Before you send the enquiry</div>
              <h2 className="section-title">{detail.sectionTitle}</h2>
            </div>
            <p className="section-intro">Every route has its own pace. These are the details that help us understand yours.</p>
          </div>
          <div className="route-directory" style={{ marginTop: 35 }}>
            {detail.cards.map(([label, title, copy]) => (
              <div className="destination-card" key={label}>
                <span>{label}</span>
                <div><h3>{title}</h3><p>{copy}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container-wide">
          <div className="section-header">
            <div>
              <div className="section-kicker">While you are there</div>
              <h2 className="section-title">Places worth making time for.</h2>
            </div>
            <p className="section-intro">A taxi route can be the start of a better Gujarat day. These stops are suggestions, not fixed itineraries.</p>
          </div>
          <div className="route-directory" style={{ marginTop: 35 }}>
            {detail.places.map(([label, title, copy]) => (
              <div className="destination-card" key={label}>
                <span>{label}</span>
                <div><h3>{title}</h3><p>{copy}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section-tight dark-band">
        <div className="container-wide">
          <div className="section-header">
            <div>
              <div className="section-kicker">A considered departure</div>
              <h2 className="section-title">{detail.closingTitle}</h2>
            </div>
            <p className="section-intro">{detail.closingCopy}</p>
          </div>
          <Link href={`/book-taxi?destination=${encodeURIComponent(name)}`} className="button-primary button-gold" data-testid={`link-destination-book-${key}`}>
            Plan this journey <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
    </>
  );
}

function AirportPickupPage() {
  return <ServicePage eyebrow="Airport pickup" title={<>Meet Gujarat<br /><em>with ease.</em></>} copy="Pre-book a pickup from Hirasar Airport and start the next part of the journey with a clear plan." promise={<>From terminal<br /><em>to doorstep.</em></>} details={[['01', 'Share your arrival', 'Add your travel date, time and destination so the pickup conversation starts with the right details.'], ['02', 'Choose your space', 'Sedan, Ertiga, Kia Carens and Innova Crysta keep the vehicle choice straightforward.'], ['03', 'Travel calmly', 'Pickup guidance and booking details are reviewed per enquiry before your ride is confirmed.']]} />;
}

function AirportDropPage() {
  return <ServicePage eyebrow="Airport drop" title={<>Arrive on time<br /><em>for takeoff.</em></>} copy="Arrange a dependable transfer to Hirasar Airport from Rajkot or another Gujarat pickup point." promise={<>The airport<br /><em>is the destination.</em></>} details={[['01', 'Start at your door', 'Enter your current pickup point and the time you need to leave.'], ['02', 'Plan for the flight', 'Include flight timing or an extra note so the route can be reviewed around your departure.'], ['03', 'Keep the margin', 'We review the trip details with you rather than making unsupported timing promises.']]} />;
}

function OneWayPage() {
  return <ServicePage eyebrow="One way taxi" title={<>One direction.<br /><em>Well planned.</em></>} copy="Book a one-way taxi from Hirasar Airport or across Gujarat when you need a comfortable point-to-point ride." promise={<>Go where you need<br /><em>to go next.</em></>} details={[['01', 'Set the route', 'Tell us where you are starting and where the ride should end.'], ['02', 'Choose a vehicle', 'Match the car to the people, luggage and distance in your plan.'], ['03', 'Send one enquiry', 'The team reviews availability and follows up with route-specific details.']]} />;
}

function RoundTripPage() {
  return <ServicePage eyebrow="Round trip taxi" title={<>There and back<br /><em>without rush.</em></>} copy="Keep the return leg part of the plan for family travel, business visits and longer Gujarat journeys." promise={<>A return route<br /><em>feels lighter.</em></>} details={[['01', 'Include the return', 'Use the notes field to share your return timing or how flexible the trip is.'], ['02', 'Make room', 'Select the vehicle that keeps people and luggage comfortable across both legs.'], ['03', 'Confirm the details', 'Availability and timing are reviewed before the booking is confirmed.']]} />;
}

function LocalTaxiPage() {
  return <ServicePage eyebrow="Local taxi" title={<>Your city,<br /><em>made simple.</em></>} copy="Use KINGNO1.COM for local travel around Rajkot and Gujarat city connections when you want one clear booking conversation." promise={<>Short trips still<br /><em>deserve care.</em></>} details={[['01', 'Name the stop', 'Add a hotel, neighbourhood, station or landmark as your destination.'], ['02', 'Choose your time', 'Share when you need the ride so the request can be reviewed properly.'], ['03', 'Keep it clear', 'A simple vehicle list keeps the local booking flow easy to understand.']]} />;
}

function OutstationPage() {
  return <ServicePage eyebrow="Outstation taxi" title={<>More Gujarat.<br /><em>More comfortably.</em></>} copy="Plan a longer ride from Hirasar Airport or another Gujarat city with space for the road ahead." promise={<>Long distance,<br /><em>less compromise.</em></>} details={[['01', 'Share the full route', 'Tell us the pickup, destination and any stops that matter to the journey.'], ['02', 'Size the vehicle', 'Kia Carens and Innova Crysta offer more room for longer routes, families and luggage.'], ['03', 'Plan the timing', 'Earlier enquiries help the team review availability for long-distance travel.']]} />;
}

function getRelatedRoutePages(route: (typeof routeRates)[number]) {
  const sameSource = uniqueRouteRates.filter(
    (item) => item.source.toLowerCase() === route.source.toLowerCase(),
  );
  const sourceIndex = sameSource.findIndex(
    (item) => routeRateSlug(item) === routeRateSlug(route),
  );
  const nearbySourceRoutes = [-2, -1, 1, 2]
    .map((offset) => sameSource[sourceIndex + offset])
    .filter((item): item is (typeof routeRates)[number] => Boolean(item));
  const sameDestination = uniqueRouteRates.filter(
    (item) =>
      item !== route &&
      item.destination.toLowerCase() === route.destination.toLowerCase(),
  );
  const reverse = findRouteRateByEndpoints(route.destination, route.source);
  const candidates = [reverse, ...nearbySourceRoutes, ...sameDestination];
  return [...new Map(
    candidates
      .filter((item): item is (typeof routeRates)[number] => Boolean(item))
      .map((item) => [routeRateSlug(item), item]),
  ).values()].slice(0, 6);
}

function PageEditorialContent() {
  const [location] = useLocation();
  const path = location.split("?")[0].replace(/\/$/, "") || "/";
  const routeSlug = path.slice(1);
  const route = uniqueRouteRates.find((item) => routeRateSlug(item) === routeSlug);

  if (route) {
    return (
      <RouteEditorialGuide
        route={route}
        relatedRoutes={getRelatedRoutePages(route)}
      />
    );
  }

  const destinationSlug = path.slice(1);
  const destination = destinations.find(([slug]) => slug === destinationSlug);
  if (destination) {
    const [, name, shortDescription] = destination;
    const detail = destinationDetails[destinationSlug];
    const matchingRoutes = uniqueRouteRates.filter((item) => item.destination.toLowerCase() === name.toLowerCase());
    return (
      <section className="section">
        <div className="container-wide editorial-copy">
          <div className="section-kicker">Taxi service and cab booking for {name}</div>
          <h2 className="section-title">Plan a source-to-destination taxi to {name}.</h2>
          <p>{shortDescription}. For a {name} taxi service, cab service or outstation taxi, start with the actual pickup and destination rather than a broad city label. Route pages show the source, destination, listed distance and four available fare options where the route is in the directory. Add the precise address or landmark in the enquiry if it differs from the listed endpoint.</p>
          <p>{detail?.routeStory ?? `For a journey to ${name}, choose the vehicle around your passenger count and luggage.`} The current route pages list Sedan, Ertiga, Kia Carens and Innova Crysta prices. Check the fleet information for the capacities currently shown, and contact the team if your group needs a different vehicle. Describe the actual passenger count and luggage instead of selecting a capacity based only on a search phrase.</p>
          <p>Use the route links below to compare a {name} taxi fare with related source-to-destination routes. A one-way taxi fare applies to the displayed direct route; a round trip, return taxi, airport pickup and drop, or extra stop should be described in the booking notes. The team reviews availability and the complete request before confirming a booking.</p>
          <p>Online taxi booking is straightforward when the enquiry includes pickup, destination, date, time, passengers and a vehicle preference. For a family taxi or group trip, include luggage details as well. The page does not promise travel duration, a same-day return, 24-hour service, or unlisted vehicle availability. Share your requirements for a clear response.</p>
          <nav className="related-route-links" aria-label={`Related taxi fares for ${name}`}>
            <strong>Taxi fare pages for {name}</strong>
            <div>
              {matchingRoutes.slice(0, 6).map((related) => (
                <Link key={routeRateSlug(related)} href={`/${routeRateSlug(related)}`}>
                  {related.source} to {related.destination} taxi fare
                </Link>
              ))}
              <Link href="/gujarat-routes">Browse Gujarat taxi routes</Link>
              <Link href="/book-taxi">Book a taxi to {name}</Link>
            </div>
          </nav>
        </div>
      </section>
    );
  }

  if (path === "/taxi-routes") {
    return (
      <section className="section">
        <div className="container-wide editorial-copy">
          <div className="section-kicker">Compare a route before sending an enquiry</div>
          <h2 className="section-title">Use route rates as a starting point, then describe your actual trip.</h2>
          <p>The route directory brings together listed journeys from Hirasar Airport and selected Gujarat pickup points. Each entry gives a source, destination, distance and vehicle totals for Sedan, Ertiga, Kia Carens and Innova Crysta. This makes it easier to compare the same listed route across vehicle sizes instead of moving between separate pages to find each figure.</p>
          <p>Start by checking that both endpoints match your plan. A city-to-city entry may not describe a pickup from a specific neighbourhood, a hotel, a second passenger stop or a destination outside the central area. Then compare the vehicle totals against passenger count and luggage. A lower listed fare may be suitable for a compact group, while additional seating and luggage space can matter more for a family or a longer trip.</p>
          <p>The distance and price shown belong to the route entry as listed; they do not state a guaranteed travel duration or cover every variation of an itinerary. Use the route page’s enquiry form to share your date, time and vehicle preference. For a return leg, intermediate stop or a different pickup, include the details in the notes so the team can review the complete request.</p>
          <p>Every enquiry is reviewed before a booking is confirmed. If you cannot find the exact endpoint in the directory, use the booking form to describe the actual pickup and destination instead of selecting a route that only looks similar. Clear details give the team a better basis for responding to the journey you intend to make.</p>
        </div>
      </section>
    );
  }

  if (path === "/gujarat-routes") {
    return (
      <section className="section">
        <div className="container-wide editorial-copy">
          <div className="section-kicker">Explore journeys across Gujarat</div>
          <h2 className="section-title">A route list is most useful when it matches your real itinerary.</h2>
          <p>Use this directory to explore the destinations available from Hirasar Airport and other listed starting points. Before opening a route, check both the source and destination. Some journeys have a dedicated fare page with vehicle comparisons; others may be easier to arrange by sending a complete enquiry with your exact pickup address and final stop.</p>
          <p>For planning, write down the details that affect the ride: who is travelling, how many bags are coming, when the group needs to leave and whether there is a return leg. Then compare the Sedan, Ertiga, Kia Carens and Innova Crysta based on the passengers and luggage rather than choosing only by name. The fleet and rate pages give additional context for that decision.</p>
          <p>Gujarat trips can have very different purposes, from a direct airport transfer to a longer intercity journey. The site does not assume that every traveller follows the same schedule or route. If you need to visit more than one place, include the stops and order in your enquiry; a single route listing should not be treated as a quotation for a multi-stop plan.</p>
          <p>When the endpoints are clear, send the date, time, vehicle preference and a contact number. The team reviews the submitted details and availability before confirming a ride. If the directory does not show your exact route, describe it directly in the booking form so the request reflects the journey you are actually planning.</p>
        </div>
      </section>
    );
  }

  if (path === "/fleet") {
    return (
      <section className="section">
        <div className="container-wide editorial-copy">
          <div className="section-kicker">Choose around people and bags</div>
          <h2 className="section-title">The right vehicle is the one that fits the whole group.</h2>
          <p>The fleet page compares Sedan, Ertiga, Kia Carens and Innova Crysta options. Rather than choosing by vehicle name alone, consider how many people will travel and what they will bring. A group with several suitcases may need a different amount of room from the same number of passengers carrying only small bags.</p>
          <p>Use the listed seating and luggage guidance as a starting point, then include any important detail in the enquiry notes. If a traveller needs additional space or the party includes children, mention it so the request can be reviewed with the group in mind. The form records the vehicle preference, but final availability still needs to be confirmed by the team.</p>
          <p>Vehicle choice also affects how the published route rates compare. Review the relevant route page if one is listed, then consider whether the price difference is worthwhile for the space your group needs. A larger option is not automatically necessary for every journey, and the smallest option may not be the most comfortable when bags or passenger needs are different.</p>
          <p>For a new request, share the pickup, destination, date and time along with your preferred vehicle. If you are unsure, say so in the notes and give the passenger and luggage details. That creates a practical starting point for the follow-up without assuming availability or confirming a vehicle before the enquiry has been reviewed.</p>
        </div>
      </section>
    );
  }

  if (path === "/rates") {
    return (
      <section className="section">
        <div className="container-wide editorial-copy">
          <div className="section-kicker">Understand the listed starting rates</div>
          <h2 className="section-title">Compare vehicle rates with the route and group in mind.</h2>
          <p>The rates overview lists Sedan at ₹11 per kilometre, Ertiga at ₹14, Kia Carens at ₹18 and Innova Crysta at ₹22. These figures help compare vehicle classes while planning. The total shown on a route-specific page can reflect its own listed distance and route data, so use the relevant page when your endpoints match an entry.</p>
          <p>Price is only one part of selecting a taxi. The group’s size, luggage and journey type help determine whether the compact Sedan or a roomier Ertiga, Kia Carens or Innova Crysta is more practical. For a short airport transfer, the needs may be different from those of a family travelling farther across Gujarat with several bags.</p>
          <p>If your route includes an extra pickup, a return journey or intermediate stops, the listed starting figure may not describe the full plan. Share the whole itinerary in the enquiry form, including the date and time. The team can then review the request rather than relying on a rate that was published for a different set of endpoints.</p>
          <p>All amounts displayed on this site are intended to support comparison and trip planning. An enquiry is reviewed for route details and vehicle availability before a booking is confirmed. If you need clarification about a route total, contact the team with the source, destination and vehicle you are considering.</p>
        </div>
      </section>
    );
  }

  const vehicleRate = path.startsWith("/rates/")
    ? rateOptions.find((option) => option.slug === path.slice("/rates/".length))
    : undefined;
  if (vehicleRate) {
    return (
      <section className="section">
        <div className="container-wide editorial-copy">
          <div className="section-kicker">A closer look at this vehicle</div>
          <h2 className="section-title">When the {vehicleRate.vehicle} is the practical choice.</h2>
          <p>The listed starting rate for the {vehicleRate.vehicle} is ₹{vehicleRate.rate} per kilometre. Use it to compare this vehicle with the other options on the site, then open the route page for a published route total when your pickup and destination match. The rate is a planning figure, not a guarantee for an itinerary with different endpoints or additional stops.</p>
          <p>Think about the passengers and their luggage before making a choice. The number of seats is useful, but bags take up room too. If your group has a particular space requirement, mention it in the booking notes instead of assuming the vehicle label covers every need. This is especially helpful when the journey is longer or the party is carrying travel luggage.</p>
          <p>In the enquiry form, choose the {vehicleRate.vehicle}, enter the full pickup and destination, and add the travel date and time. If you are comparing two vehicle classes, you can name the alternative in the notes and ask the team to review it. Availability is confirmed only after the request is checked.</p>
          <p>If the route includes a return leg, more than one pickup or a stop along the way, include the details from the start. A vehicle’s starting rate does not describe every trip variation. Clear information lets the team respond to the full journey rather than only the first leg.</p>
        </div>
      </section>
    );
  }

  const staticGuides: Record<string, { title: string; paragraphs: string[] }> = {
    "/": {
      title: "A smoother Gujarat journey starts before the car moves.",
      paragraphs: [
        "A useful taxi booking is not a complicated one. Begin with the places that matter: where the journey starts, where it ends, when you need to travel and how many people are coming. If you are arriving at Hirasar Airport, add the destination beyond the airport as precisely as you can. If the trip begins in Rajkot or another city, name the station, neighbourhood, hotel or landmark that makes the pickup clear.",
        "Then choose the vehicle around the actual group. A compact party with lighter bags may be comfortable in a Sedan; a family or a longer road may call for the additional room of an Ertiga, Kia Carens or Innova Crysta. Passenger capacity and luggage are both part of that decision. The website shows the available classes and published starting rates so you can compare before sending the enquiry.",
        "The booking form is a request for availability, not an automatic confirmation. The team reviews the route, time and vehicle details and follows up about the trip. Add a return leg or an important stop in the notes rather than assuming a one-way quote covers a different itinerary. Clear details help make the next conversation specific to your journey."
      ],
    },
    "/airport-taxi": {
      title: "Give the airport transfer a clear beginning and end.",
      paragraphs: [
        "Airport journeys are easier to coordinate when the enquiry describes both sides of the ride. Include the airport or pickup point, the destination address, travel date and the time you need the car. For an arrival, add any flight or meeting-point context that will help the team discuss the pickup. For a departure, say when you need to leave and where the driver should meet you.",
        "Think about what is travelling with you as well as who is travelling. A small party with light luggage may prefer a Sedan, while a family with several bags may want the additional space of an Ertiga, Kia Carens or Innova Crysta. The form asks for the passenger count and vehicle preference so those details can be reviewed together.",
        "Hirasar Airport taxi service is a starting point for a wider journey across Gujarat, not a promise that every trip has the same timing or fare. The route, vehicle and availability are reviewed for each enquiry. If your airport transfer includes a return, an intermediate stop or a destination outside the listed routes, include it in the notes so the response can address the journey you actually intend to make."
      ],
    },
    "/airport-pickup": {
      title: "Arriving is easier when the pickup details are already clear.",
      paragraphs: [
        "For an airport pickup, share the date, arrival time and final destination in the same enquiry. A city name is a useful start, but a hotel, neighbourhood, office or landmark makes the endpoint clearer. If you have flight information or a preferred meeting point, add it as a note; do not rely on assumptions about where the group will be waiting after landing.",
        "Choose the vehicle for the people and bags who will actually be in it. A Sedan suits a smaller party with lighter luggage; an Ertiga, Kia Carens or Innova Crysta can provide more space when the group or the bags call for it. The passenger selector and vehicle options help the team review the request with the right context.",
        "After you submit, the enquiry is reviewed before a ride is confirmed. Keep your phone available for the follow-up and use the booking reference if you need to ask about the request. If your arrival plan changes, contact the team with the updated date or timing rather than assuming the original details have changed automatically."
      ],
    },
    "/airport-drop": {
      title: "For an airport drop, work backward from the departure.",
      paragraphs: [
        "Start the enquiry with the pickup address and the time you need to leave. If your journey begins at a hotel, station, home or another Gujarat city, use that precise point rather than a broad area. Add your flight or appointment context in the notes when it helps explain the timing you are working around.",
        "Vehicle fit still matters on a one-way airport transfer. Consider the number of passengers and the amount of luggage before choosing between a Sedan, Ertiga, Kia Carens or Innova Crysta. A vehicle that leaves room for both people and bags can make the ride more comfortable, especially when everyone is carrying travel items.",
        "The route and availability are reviewed for each enquiry, so the site does not promise a fixed journey duration. Leave enough personal margin for your airport plans and share the departure time you are aiming for. If the trip includes an extra stop or a pickup for other travellers, describe that in the notes so the response can reflect the full request."
      ],
    },
    "/one-way-taxi": {
      title: "One-way travel is simplest when the endpoint is specific.",
      paragraphs: [
        "A one-way taxi request needs a clear start and finish. Enter the pickup and destination as the places you actually need, then choose the date, time, passenger count and vehicle. If either point is a large city, add a neighbourhood, address or landmark. That helps distinguish a real journey from a broad city-to-city estimate.",
        "The four vehicle options cover different group sizes and luggage needs. A Sedan keeps the choice straightforward for a small party; the Ertiga, Kia Carens and Innova Crysta offer additional seating and room. Review the listed vehicle information before sending the request, especially if the journey is long or the group is carrying several bags.",
        "If the trip includes a stop, a pickup for another passenger or a later return, include that information instead of treating it as a standard one-way ride. The published route figures and vehicle rates help with early comparison, while availability and trip details are confirmed after review. An enquiry is the beginning of that conversation, not a completed booking."
      ],
    },
    "/round-trip-taxi": {
      title: "A return journey deserves to be part of the first enquiry.",
      paragraphs: [
        "When you know the return date or approximate time, include it from the beginning. The outward leg may be easy to describe, but the return can change how the whole day is planned. Use the notes field to mention the second direction, waiting needs or any stop that is part of your itinerary.",
        "Choose a vehicle for the full group and the complete set of bags, not just the first short stretch. A Sedan may suit a smaller party; the Ertiga, Kia Carens and Innova Crysta give families and larger groups other space options. Passenger capacity is a helpful guide, but the amount of luggage also affects what feels comfortable.",
        "The team reviews the timing, route and vehicle details before confirming availability. A round-trip request is not automatically priced or reserved just because the first leg appears in a route list. Share the return details clearly so the follow-up can address both parts of the journey and any changes in your plan."
      ],
    },
    "/local-taxi": {
      title: "Small city journeys still benefit from useful details.",
      paragraphs: [
        "For local travel, a recognisable pickup and destination make the request easier to review. Add a hotel, station, business, neighbourhood or landmark rather than leaving the form at a city name. If the ride has more than one stop, describe the sequence in the notes so the team can understand what you are asking for.",
        "Think about how many people are travelling and what they are carrying. A Sedan may be enough for a compact group; an Ertiga, Kia Carens or Innova Crysta can be considered when the party needs more seating or luggage space. Use the vehicle choices as a practical guide, then share any detail that would affect the fit.",
        "The date and time fields help distinguish an immediate question from a planned ride. Availability is reviewed per enquiry, and sending the form does not mean a car is already reserved. If you are connecting a local ride to an airport pickup or longer Gujarat trip, include that wider plan so the response can stay relevant."
      ],
    },
    "/outstation-taxi": {
      title: "Longer roads are easier to discuss with the whole route in view.",
      paragraphs: [
        "Outstation travel is more than a destination name. Share the exact pickup, final stop, date and time, then mention any planned break, intermediate stop or return leg. A clear route gives the team a better basis for reviewing the vehicle and availability than a broad request for a city transfer.",
        "For a longer journey, compare the vehicle options with the group and luggage in mind. A Sedan is the compact choice for a smaller party; Ertiga, Kia Carens and Innova Crysta provide more space for fuller groups. The right choice depends on the actual passengers and bags, not on a general label such as family or business travel.",
        "Published rates and route guides help with early planning, but they do not describe every variation of a trip. The route, timing and vehicle are reviewed before confirmation. If your plans include a same-day return, several stops or an unusual pickup point, add those specifics to the enquiry so the follow-up can cover the complete journey."
      ],
    },
    "/about": {
      title: "A clear booking conversation is part of the service.",
      paragraphs: [
        "KINGNO1.COM is built around practical travel decisions: choosing a pickup point, describing a destination, selecting a vehicle and sharing a time. The site focuses on Hirasar Airport and journeys across Gujarat, with service pages, route guides and vehicle information intended to make those decisions easier to compare before you contact the team.",
        "The vehicle list includes Sedan, Ertiga, Kia Carens and Innova Crysta. Their seating and luggage descriptions help you think about group size, while the rate pages provide starting figures for planning. Neither a vehicle label nor a starting rate can describe every itinerary, so route and availability details are reviewed for each enquiry.",
        "The booking form keeps the useful information together: trip type, pickup, destination, date, time, passengers, vehicle, customer name and contact numbers, with notes available for extra context. Submitting those details starts a review; it does not itself confirm a ride. The aim is a clear next step, with the specifics of your journey visible before a booking is accepted."
      ],
    },
    "/contact": {
      title: "Choose the contact route that fits your question.",
      paragraphs: [
        "For a new journey, the booking form is the most useful starting point because it gathers the route, date, time, passenger count and vehicle preference together. The team can then review the request with more context than a city name alone. Add a phone number and WhatsApp number where requested so the follow-up has a clear way to reach you.",
        "For a question about an existing enquiry, keep its reference nearby and explain what needs to change. A new travel date, different pickup, extra stop or revised vehicle preference may affect availability, so share the exact update rather than assuming it has been applied. Changes are reviewed against the request and do not become confirmed until the team responds.",
        "You can also call +91 9106983722 or email gogacab@ahmedabadairporttaxi.com. When you contact the team, include the destination and planned date if you know them. That small amount of context makes it easier to direct the conversation to the right journey, whether you are arranging an airport transfer, a local ride or travel farther across Gujarat."
      ],
    },
    "/faq": {
      title: "A few practical answers before you send a request.",
      paragraphs: [
        "The booking form is designed to capture the details that shape a useful response: where the ride starts, where it ends, when you need it, how many people are travelling and which vehicle you prefer. Add an address or landmark when a city name is too broad. Use the notes field for a return leg, additional stop, luggage note or other trip context.",
        "Vehicle selection is a balance of passenger capacity and luggage. Sedan is the compact option; Ertiga, Kia Carens and Innova Crysta provide other seating and space choices. The published rates are starting points for planning, not a guarantee that every route variation has the same total. A route-specific enquiry is still needed for the details of your date and itinerary.",
        "An enquiry is not an automatic reservation. The team reviews timing, route and availability, then follows up with the relevant confirmation details. If you need to change an enquiry, contact the team with its reference and the updated information. For a new or unusual route, send the complete pickup and destination so it can be reviewed clearly."
      ],
    },
    "/book-taxi": {
      title: "A thoughtful enquiry is easier to answer.",
      paragraphs: [
        "The form asks for a few details because each one changes how the request is understood. Trip type describes the kind of ride; pickup and destination identify the route; date and time place it on the calendar; passenger count and vehicle preference help with space. Enter the actual places you have in mind rather than broad labels whenever possible.",
        "Use the phone and WhatsApp fields for numbers where the team can reach you about this enquiry. If they are the same, the form includes a checkbox to copy the mobile number. The notes field is optional and is best used for information that would change the route or vehicle conversation, such as extra luggage, a return plan or a preferred meeting point.",
        "Before submitting, take a moment to review the destination, date and contact details. The form sends an enquiry for availability; it does not automatically reserve a vehicle. After submission, keep the reference shown on screen. If you need to ask a question or request an update, that reference helps the team locate the right enquiry."
      ],
    },
    "/privacy-policy": {
      title: "What the booking form asks you to share.",
      paragraphs: [
        "Service provider role: KINGNO1.COM does not own vehicles or operate rides. It acts as an intermediary connecting customers with independent commercial tour operators.",
        "The booking form collects the information needed to review a taxi enquiry: trip type, pickup, destination, travel date and time, passenger count, vehicle preference, customer name, mobile number, WhatsApp number and any optional notes you choose to add. Do not put passwords, payment card details or unrelated sensitive information in the notes field; the form does not ask for them.",
        "When you submit the form, the enquiry is saved by the website and a notification is sent to the service inbox so the team can review it. The contact details are included to make it possible to follow up about the route. The site does not collect payment details through this enquiry form, and sending it does not itself confirm or charge for a ride.",
        "If you have a question about information you submitted, contact the team at gogacab@ahmedabadairporttaxi.com or +91 9106983722 and include your booking reference when available. This page describes the current enquiry flow in plain language; it does not make promises about a retention period or third-party practices that have not been supplied by the business."
      ],
    },
    "/terms-and-conditions": {
      title: "An enquiry starts the booking conversation; it does not finish it.",
      paragraphs: [
        "Service provider role: KINGNO1.COM does not own vehicles or operate rides. It acts as an intermediary connecting customers with independent commercial tour operators.",
        "The website lets you submit a request for a taxi journey and compare the vehicle and route information currently shown. A request includes details such as pickup, destination, date, time, passengers and vehicle preference. Please review those details before submitting and contact the team if any part of the itinerary changes.",
        "Sending an enquiry is not the same as receiving a booking confirmation. Availability, timing, route details and the vehicle are reviewed before a ride is accepted. Published vehicle rates and route totals are planning information for the journey described on the relevant page; a different pickup, extra stop, return leg or other change may need a separate review.",
        "If the team responds with a proposed arrangement, check that the date, route and vehicle match your plans before treating the trip as confirmed. For a question or correction, use the contact page and quote the booking reference where possible. These notes describe the current website process and do not add cancellation, payment or refund rules that the business has not provided."
      ],
    },
  };

  const content = staticGuides[path];
  if (!content) return null;
  return (
    <section className="section">
      <div className="container-wide editorial-copy">
        <div className="section-kicker">A clearer journey starts with clear details</div>
        <h2 className="section-title">{content.title}</h2>
        {content.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </div>
    </section>
  );
}

function LegacyRouteRatesRedirect() {
  const [location, navigate] = useLocation();

  useEffect(() => {
    const path = location.split('?')[0].replace(/\/$/, '');
    if (path === '/route-rates') {
      navigate('/taxi-routes', { replace: true });
      return;
    }
    const oldSlug = path.slice('/route-rates/'.length);
    const route = routeRates.find((item) => legacyRouteRateSlug(item) === oldSlug);
    navigate(route ? `/${routeRateSlug(route)}` : '/taxi-routes', { replace: true });
  }, [location, navigate]);

  return null;
}

function Router() {
  return (
    <ErrorBoundary>
      <>
      <Switch>
        <Route path={publicPagePaths.home} component={Home} />
        <Route path={publicPagePaths.airportTaxi} component={AirportTaxi} />
        <Route path={publicPagePaths.airportPickup} component={AirportPickupPage} />
        <Route path={publicPagePaths.airportDrop} component={AirportDropPage} />
        <Route path={publicPagePaths.oneWayTaxi} component={OneWayPage} />
        <Route path={publicPagePaths.roundTripTaxi} component={RoundTripPage} />
        <Route path={publicPagePaths.localTaxi} component={LocalTaxiPage} />
        <Route path={publicPagePaths.outstationTaxi} component={OutstationPage} />
        <Route path={publicPagePaths.gujaratRoutes} component={GujaratRoutes} />
        <Route path={publicPagePaths.fleet} component={Fleet} />
        <Route path={publicPagePaths.sedanRates} component={() => <Rates vehicleName="Sedan" />} />
        <Route path={publicPagePaths.ertigaRates} component={() => <Rates vehicleName="Ertiga" />} />
        <Route path={publicPagePaths.kiaCarensRates} component={() => <Rates vehicleName="Kia Carens" />} />
        <Route path={publicPagePaths.innovaCrystaRates} component={() => <Rates vehicleName="Innova Crysta" />} />
        <Route path={publicPagePaths.rates} component={RatesOverview} />
        <Route path={publicPagePaths.taxiRoutes} component={RouteRatesDirectory} />
        <Route path={publicPagePaths.about} component={About} />
        <Route path={publicPagePaths.forDrivers} component={DriverPartnersPage} />
        <Route path={publicPagePaths.contact} component={Contact} />
        <Route path={publicPagePaths.faq} component={FAQ} />
        <Route path={publicPagePaths.bookTaxi} component={() => <BookingPage />} />
        <Route path={publicPagePaths.privacyPolicy} component={() => <LegalPage eyebrow="Privacy" title="Your details, handled carefully." copy="A clear placeholder for the final privacy information that will apply to customer booking enquiries." />} />
        <Route path={publicPagePaths.termsAndConditions} component={() => <LegalPage eyebrow="Terms" title="The details behind each booking." copy="A clear placeholder for the final booking terms and conditions that will apply to the service." />} />
        {destinations.map(([slug]) => <Route key={slug} path={`/${slug}`} component={DestinationRoutePage} />)}
        {uniqueRouteRates.map((route) => <Route key={routeRateSlug(route)} path={`/${routeRateSlug(route)}`} component={RouteRatesPage} />)}
        <Route path="/route-rates/:slug" component={LegacyRouteRatesRedirect} />
        <Route path="/route-rates" component={LegacyRouteRatesRedirect} />
        <Route component={NotFound} />
      </Switch>
      <PageEditorialContent />
      </>
    </ErrorBoundary>
  );
}

function AppContent() {
  const [location] = useLocation();
  const path = location.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';

  if (path === '/admin') {
    return <AdminDashboard />;
  }

  return <Shell><Router /></Shell>;
}

function App({ ssrPath }: { ssrPath?: string } = {}) {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')} ssrPath={ssrPath}><RouteRateAccessProvider><AppContent /></RouteRateAccessProvider></WouterRouter><Toaster /></TooltipProvider></QueryClientProvider>;
}

export default App;