import { Link } from 'wouter';
import type { RouteRate } from './route-rates';
import { routeRateSlug } from './route-rates';

type RouteEditorialGuideProps = {
  route: RouteRate;
  relatedRoutes: RouteRate[];
};

export function RouteEditorialGuide({ route, relatedRoutes }: RouteEditorialGuideProps) {
  const related = relatedRoutes.slice(0, 2);
  const source = route.source.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  const destination = route.destination.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());

  return (
    <section className="section" data-testid="route-editorial-guide">
      <div className="container-wide editorial-copy">
        <div className="section-kicker">{source} to {destination} taxi booking</div>
        <h2 className="section-title">{source} to {destination} taxi fare and cab service.</h2>

        <h3>Plan the listed route</h3>
        <p>
          Planning a {source} to {destination} taxi begins with the exact pickup and drop. The route table lists {route.kilometres} km one way. Use that distance to identify the journey, not predict arrival time; this page does not estimate travel duration. For a taxi from {source} to {destination}, enter the actual address if it differs from the listed endpoint. A changed pickup or added stop may need separate review, so confirm both endpoints before choosing a vehicle.
        </p>

        <h3>How the pre-booked service works</h3>
        <p>
          This {source} to {destination} taxi service page helps compare a taxi service or cab service for the listed point-to-point journey. KINGNO1 is a pre-booked travel service facilitator: the website receives trip details and connects enquiries with independent commercial tour operators; it does not own vehicles or operate rides. The team reviews date, time, pickup, destination and vehicle preference before confirming availability. An online enquiry starts that review; it is not a confirmed reservation or a promise that a vehicle is available.
        </p>

        <h3>Choose a vehicle for the group</h3>
        <p>
          For a {source} to {destination} one way taxi or one way cab, compare passenger count and luggage before choosing. Sedan supports up to four passengers; Ertiga and Kia Carens up to six; Innova Crysta up to seven. Capacity describes seats, so include bags or bulky items in the enquiry. The <Link href="/fleet">fleet guide</Link> explains the vehicle categories. A clear preference helps the team review the right {source} to {destination} cab booking.
        </p>

        <h3>Compare the route fare carefully</h3>
        <p>
          Searches for a {source} to {destination} taxi fare, cab fare, taxi price, cab price, taxi charges, cab charges, taxi rate or cab rate seek a cost comparison. The listed route total applies to the displayed endpoints and chosen vehicle. A per-kilometre figure is a different reference; see the <Link href="/rates/sedan">Sedan rate guide</Link> for that distinction. Extra stops, a changed pickup, waiting or a return journey may change the request, so ask for review rather than assuming those details are part of a one-way fare.
        </p>

        <h3>Start an online booking enquiry</h3>
        <p>
          This page supports online taxi booking and online cab booking for the listed route. Select the fare-access button, enter a mobile number, then review the vehicle totals and route booking form. To book taxi online or book cab online, add travel date and time, passenger count, vehicle preference, name and contact numbers. Check both endpoints before submitting. The team reviews the enquiry; submission alone does not confirm a ride. Keep the reference if you need to contact the team later.
        </p>

        <h3>One-way, return and round-trip plans</h3>
        <p>
          The listed distance and fare describe a one-way trip from {source} to {destination}. A round trip taxi or round trip cab may include a return on another date, a different pickup time or an added stop, so do not assume it matches the one-way total. For a return taxi from {destination} to {source}, check whether a reverse route is listed and confirm the full itinerary. Read the <Link href="/one-way-taxi">one-way taxi guidance</Link> or <Link href="/round-trip-taxi">round-trip booking guide</Link> when plans include a return.
        </p>

        <h3>Intercity and outstation travel</h3>
        <p>
          Longer journeys may be described as an intercity taxi, intercity cab, outstation taxi or outstation cab. The listed route covers only the endpoints shown, not every nearby address. If you need a private taxi or private cab, include that preference in the enquiry. People searching for car rental or car hire should confirm they want a pre-booked taxi with a driver; this page does not list self-drive rates. For multiple legs, send the full itinerary rather than selecting a route that only partly matches.
        </p>

        <h3>Compare related routes</h3>
        <p>
          If your pickup or destination differs, compare a route with matching endpoints. {related.length > 0 && <>For example, see <Link href={`/${routeRateSlug(related[0])}`}>{related[0].source.replace(/\b[a-z]/g, (letter) => letter.toUpperCase())} to {related[0].destination.replace(/\b[a-z]/g, (letter) => letter.toUpperCase())} taxi</Link>{related.length > 1 && <> or <Link href={`/${routeRateSlug(related[1])}`}>{related[1].source.replace(/\b[a-z]/g, (letter) => letter.toUpperCase())} to {related[1].destination.replace(/\b[a-z]/g, (letter) => letter.toUpperCase())} cab</Link></>} for separate listed routes.</>} You can also <Link href="/taxi-routes">browse the Gujarat taxi route directory</Link>, review the <Link href="/fleet">fleet guide</Link>, or <Link href="/contact">contact KINGNO1</Link> about an enquiry. Each route has its own distance and fare details, so use the page matching the journey planned.
        </p>
      </div>
    </section>
  );
}
