import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Compass,
  LoaderCircle,
  LogOut,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  getGetAdminSessionQueryKey,
  getListAdminRouteRateOverridesQueryKey,
  getListRouteDistanceOverridesQueryKey,
  useAdminLogin,
  useAdminLogout,
  useGetAdminSession,
  useListAdminRouteRateOverrides,
  useUpdateAdminRouteRateOverride,
} from '@workspace/api-client-react';
import type { AdminSession, RouteRateOverride } from '@workspace/api-client-react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { routeRateSlug, uniqueRouteRates, type RouteRate } from '../route-rates';
import './admin-dashboard.css';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(16, 'Password must be at least 16 characters.').max(256),
});

const routeSchema = z.object({
  kilometres: z.number().int().min(1, 'Distance must be at least 1 km.').max(5000, 'Distance cannot exceed 5,000 km.'),
  sedan: z.number().int().min(1, 'Enter a fare above zero.').max(1_000_000),
  ertiga: z.number().int().min(1, 'Enter a fare above zero.').max(1_000_000),
  kiaCarens: z.number().int().min(1, 'Enter a fare above zero.').max(1_000_000),
  innovaCrysta: z.number().int().min(1, 'Enter a fare above zero.').max(1_000_000),
});

type LoginValues = z.infer<typeof loginSchema>;
type RouteValues = z.infer<typeof routeSchema>;

const vehicleFields = [
  { key: 'sedan', name: 'Sedan' },
  { key: 'ertiga', name: 'Ertiga' },
  { key: 'kiaCarens', name: 'Kia Carens' },
  { key: 'innovaCrysta', name: 'Innova Crysta' },
] as const;

function errorStatus(error: unknown) {
  if (!error || typeof error !== 'object') return undefined;
  const value = error as { status?: number; response?: { status?: number } };
  return value.status ?? value.response?.status;
}

function errorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') return error.message;
  return fallback;
}

function routeValues(route: RouteRate, override?: RouteRateOverride): RouteValues {
  return {
    kilometres: override?.kilometres ?? route.kilometres,
    sedan: override?.rates.sedan ?? route.rates.Sedan,
    ertiga: override?.rates.ertiga ?? route.rates.Ertiga,
    kiaCarens: override?.rates.kiaCarens ?? route.rates['Kia Carens'],
    innovaCrysta: override?.rates.innovaCrysta ?? route.rates['Innova Crysta'],
  };
}

function AdminLogin({ configurationUnavailable }: { configurationUnavailable: boolean }) {
  const queryClient = useQueryClient();
  const login = useAdminLogin();
  const [submitError, setSubmitError] = useState('');
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = (values: LoginValues) => {
    setSubmitError('');
    login.mutate({ data: values }, {
      onSuccess: async (_session: AdminSession) => {
        await queryClient.invalidateQueries({ queryKey: getGetAdminSessionQueryKey() });
      },
      onError: (error) => {
        const status = errorStatus(error);
        setSubmitError(status === 503
          ? 'Admin sign-in is not configured on this deployment. Please contact the site operator.'
          : status === 401
            ? 'Those credentials were not accepted. Check them and try again.'
            : errorMessage(error, 'Sign-in could not be completed. Please try again.'));
      },
    });
  };

  return (
    <div className="admin-desk">
      <div className="admin-login-layout">
        <section className="admin-login-story" aria-label="KINGNO1 route desk">
          <div className="admin-brand-lockup">
            <span className="admin-brand-mark">KN1</span>
            <span><span className="admin-brand-name">KINGNO1.COM</span><span className="admin-brand-caption">GUJARAT JOURNEYS</span></span>
          </div>
          <div className="admin-story-copy">
            <span className="admin-eyebrow">Private operator access</span>
            <h1>Every route,<br />priced with <em>care.</em></h1>
            <p>Keep Gujarat distances and fares accurate here, before they reach the traveler’s screen.</p>
          </div>
          <div className="admin-story-foot"><span>Route pricing control desk</span><span>Rajkot · Gujarat</span></div>
        </section>
        <main className="admin-login-panel">
          <div className="admin-login-card">
            <span className="admin-eyebrow">Operator sign-in</span>
            <h2>Welcome back.</h2>
            <p className="admin-login-intro">Sign in to review the current route catalogue and make fare updates.</p>
            {configurationUnavailable && (
              <div className="admin-setup-alert" role="status" data-testid="status-admin-configuration">
                <AlertCircle size={18} />
                <span>Admin credentials are not configured for this deployment. The operator must set them before this desk can be accessed.</span>
              </div>
            )}
            <Form {...form}>
              <form className="admin-login-fields" onSubmit={form.handleSubmit(onSubmit)} data-testid="form-admin-login">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem className="admin-field">
                      <FormLabel className="admin-field-label">Email address</FormLabel>
                      <FormControl>
                         <Input {...field} type="email" autoComplete="username" placeholder="bhaveshpunadia56@gmail.com" data-testid="input-admin-email" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem className="admin-field">
                      <FormLabel className="admin-field-label">Password</FormLabel>
                      <FormControl>
                        <Input {...field} type="password" autoComplete="current-password" placeholder="Enter your password" data-testid="input-admin-password" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {submitError && <div className="admin-form-error" role="alert" data-testid="status-admin-login-error">{submitError}</div>}
                <button className="admin-primary-button admin-login-submit" type="submit" disabled={login.isPending} data-testid="button-admin-login">
                  {login.isPending ? <><LoaderCircle size={16} className="animate-spin" /> Signing in…</> : <>Sign in to route desk <ArrowRight size={16} /></>}
                </button>
              </form>
            </Form>
            <div className="admin-login-security">
              <ShieldCheck size={17} />
              <span>Private access for the route operator. Your session is protected and expires automatically.</span>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function RouteRateEditor({
  route,
  override,
  onSaved,
}: {
  route: RouteRate;
  override?: RouteRateOverride;
  onSaved: (updated: RouteRateOverride) => void;
}) {
  const saveMutation = useUpdateAdminRouteRateOverride();
  const form = useForm<RouteValues>({
    resolver: zodResolver(routeSchema),
    defaultValues: routeValues(route, override),
  });
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState('');
  const slug = routeRateSlug(route);

  const submit = (values: RouteValues) => {
    setSaveError('');
    setSavedAt(null);
    saveMutation.mutate({
      routeSlug: slug,
      data: {
        kilometres: values.kilometres,
        rates: {
          sedan: values.sedan,
          ertiga: values.ertiga,
          kiaCarens: values.kiaCarens,
          innovaCrysta: values.innovaCrysta,
        },
      },
    }, {
      onSuccess: (updated) => {
        onSaved(updated);
        form.reset(routeValues(route, updated));
        setSavedAt(updated.updatedAt);
      },
      onError: (error) => setSaveError(errorMessage(error, 'This route could not be saved. Please try again.')),
    });
  };

  return (
    <section className="admin-editor-card" aria-labelledby="admin-route-title">
      <header className="admin-editor-head">
        <div className="admin-editor-heading">
          <span className="admin-editor-route">Route record</span>
          <h2 id="admin-route-title" data-testid={`text-route-title-${slug}`}>{route.source} <span aria-hidden="true">→</span> {route.destination}</h2>
          <p>Update distance and vehicle fares. Route endpoints remain fixed.</p>
        </div>
        <code className="admin-slug" title={slug} data-testid={`text-route-slug-${slug}`}>{slug}</code>
      </header>
      <div className="admin-editor-body">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} data-testid={`form-route-rates-${slug}`}>
            <div className="admin-distance-group">
              <FormField control={form.control} name="kilometres" render={({ field }) => (
                <FormItem className="admin-field">
                  <FormLabel className="admin-field-label">Journey distance</FormLabel>
                  <div className="admin-distance-input-wrap">
                    <FormControl>
                      <Input {...field} type="number" min="1" max="5000" step="1" inputMode="numeric" onChange={(event) => field.onChange(event.target.value === '' ? Number.NaN : Number(event.target.value))} data-testid={`input-route-distance-${slug}`} />
                    </FormControl>
                    <span className="admin-distance-unit">KM</span>
                  </div>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <div className="admin-section-label"><span>Fare by vehicle</span></div>
            <div className="admin-rate-grid">
              {vehicleFields.map(({ key, name }) => (
                <FormField key={key} control={form.control} name={key} render={({ field }) => (
                  <FormItem className="admin-rate-field">
                    <FormLabel htmlFor={`fare-${key}-${slug}`}>{name}</FormLabel>
                    <div className="admin-currency-input">
                      <span aria-hidden="true">₹</span>
                      <FormControl>
                        <Input
                          {...field}
                          id={`fare-${key}-${slug}`}
                          type="number"
                          min="1"
                          max="1000000"
                          step="1"
                          inputMode="numeric"
                          onChange={(event) => field.onChange(event.target.value === '' ? Number.NaN : Number(event.target.value))}
                          data-testid={`input-route-fare-${key}-${slug}`}
                          aria-label={`${name} fare in rupees`}
                        />
                      </FormControl>
                    </div>
                    <FormMessage />
                  </FormItem>
                )} />
              ))}
            </div>
            <div className="admin-editor-footer">
              <div className={`admin-save-note${savedAt ? ' is-saved' : ''}${saveError ? ' is-error' : ''}`} role={saveError ? 'alert' : 'status'} data-testid={`status-route-save-${slug}`}>
                {saveError ? <><AlertCircle size={14} /> {saveError}</> : savedAt ? <><Check size={14} /> Saved successfully</> : <><MapPin size={14} /> Changes apply to this route only</>}
              </div>
              <button className="admin-primary-button admin-save-button" type="submit" disabled={saveMutation.isPending || !form.formState.isDirty} data-testid={`button-save-route-${slug}`}>
                {saveMutation.isPending ? <><LoaderCircle size={15} className="animate-spin" /> Saving…</> : <>Save route <ArrowRight size={15} /></>}
              </button>
            </div>
            {savedAt && <div className="admin-updated-meta" data-testid={`text-route-updated-${slug}`}>Last updated {new Date(savedAt).toLocaleString()}</div>}
          </form>
        </Form>
      </div>
    </section>
  );
}

function Dashboard({
  session,
  overrides,
  overridesLoading,
  overridesError,
  refetchOverrides,
}: {
  session: AdminSession;
  overrides?: RouteRateOverride[];
  overridesLoading: boolean;
  overridesError: boolean;
  refetchOverrides: () => void;
}) {
  const queryClient = useQueryClient();
  const logout = useAdminLogout();
  const [search, setSearch] = useState('');
  const [selectedSlug, setSelectedSlug] = useState(() => routeRateSlug(uniqueRouteRates[0]));
  const overrideMap = useMemo(() => new Map((overrides ?? []).map((item) => [item.routeSlug, item])), [overrides]);
  const filteredRoutes = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return uniqueRouteRates.filter((route) => !term || `${route.source} ${route.destination} ${routeRateSlug(route)}`.toLocaleLowerCase().includes(term));
  }, [search]);
  const selectedRoute = uniqueRouteRates.find((route) => routeRateSlug(route) === selectedSlug) ?? uniqueRouteRates[0];

  const signOut = () => logout.mutate(undefined, {
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: getGetAdminSessionQueryKey() });
    },
  });

  return (
    <div className="admin-desk admin-workspace">
      <header className="admin-topbar">
        <div className="admin-brand-lockup">
          <span className="admin-brand-mark">KN1</span>
          <span><span className="admin-brand-name">KINGNO1.COM</span><span className="admin-brand-caption">ROUTE PRICING DESK</span></span>
        </div>
        <div className="admin-topbar-right">
          <div className="admin-operator" data-testid="text-admin-operator">
            <span className="admin-operator-avatar" aria-hidden="true">{session.email.slice(0, 2).toUpperCase()}</span>
            <span>{session.email}</span>
          </div>
          <button type="button" className="admin-signout" onClick={signOut} disabled={logout.isPending} data-testid="button-admin-logout" aria-label="Sign out">
            {logout.isPending ? <LoaderCircle size={15} className="animate-spin" /> : <LogOut size={15} />}<span>Sign out</span>
          </button>
        </div>
      </header>
      <main className="admin-main">
        <div className="admin-page-heading">
          <div>
            <span className="admin-eyebrow">Private control desk</span>
            <h1>Route pricing</h1>
            <p>Keep distances and fares current across the Gujarat journey catalogue.</p>
          </div>
          <div className="admin-heading-meta"><span className="admin-live-dot" /> <span data-testid="text-route-catalog-status">{uniqueRouteRates.length} routes in catalogue</span></div>
        </div>

        <div className="admin-dash-grid">
          <aside className="admin-route-browser" aria-label="Existing routes">
            <div className="admin-browser-head">
              <div className="admin-browser-title">
                <strong>Existing routes</strong>
                <span className="admin-count-pill" data-testid="text-visible-route-count">{filteredRoutes.length} / {uniqueRouteRates.length}</span>
              </div>
              <div className="admin-search-wrap">
                <Search size={15} aria-hidden="true" />
                <input
                  className="admin-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search city or route"
                  aria-label="Search existing routes"
                  data-testid="input-search-routes"
                />
              </div>
            </div>
            {overridesLoading ? (
              <div className="admin-route-list" aria-label="Loading route data" data-testid="status-route-list-loading">
                {Array.from({ length: 8 }, (_, index) => <div key={index} className="admin-skeleton admin-loading-row" />)}
              </div>
            ) : overridesError ? (
                <div className="admin-no-routes" role="status" data-testid="status-route-list-warning">Saved values could not be loaded. Defaults may be outdated; retry before editing.</div>
            ) : filteredRoutes.length ? (
              <div className="admin-route-list" role="list" data-testid="list-existing-routes">
                {filteredRoutes.map((route, index) => {
                  const slug = routeRateSlug(route);
                  const displayedDistance = overrideMap.get(slug)?.kilometres ?? route.kilometres;
                  return (
                    <button
                      type="button"
                      className="admin-route-option"
                      key={slug}
                      role="listitem"
                      aria-current={selectedSlug === slug}
                      onClick={() => setSelectedSlug(slug)}
                      data-testid={`button-select-route-${slug}`}
                    >
                      <span className="admin-route-index">{String(index + 1).padStart(2, '0')}</span>
                      <span><span className="admin-route-place">{route.destination}</span><span className="admin-route-source">from {route.source}</span></span>
                      <span className="admin-route-distance">{displayedDistance} km</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="admin-no-routes" data-testid="status-no-route-results">No existing routes match “{search}”. Try another city or clear the search.</div>
            )}
          </aside>

          <div>
            {overridesLoading ? (
              <section className="admin-editor-card admin-loading-editor" aria-label="Loading selected route" data-testid="status-route-editor-loading">
                <div className="admin-skeleton" /><div className="admin-skeleton" /><div className="admin-skeleton" /><div className="admin-skeleton" />
              </section>
            ) : overridesError ? (
              <div className="admin-data-error" role="alert" data-testid="status-route-data-error">
                Saved route values could not be loaded. Catalogue defaults may be outdated, so editing is disabled until the data loads.
                <br />
                <button type="button" onClick={refetchOverrides} data-testid="button-retry-route-data"><RefreshCw size={13} /> Retry loading</button>
              </div>
            ) : selectedRoute ? (
              <RouteRateEditor key={selectedSlug} route={selectedRoute} override={overrideMap.get(selectedSlug)} onSaved={(_updated) => {
                void queryClient.invalidateQueries({ queryKey: getListAdminRouteRateOverridesQueryKey() });
                void queryClient.invalidateQueries({ queryKey: getListRouteDistanceOverridesQueryKey() });
              }} />
            ) : (
              <div className="admin-empty-routes" data-testid="status-empty-route-catalog"><Compass size={22} /><strong>No route records</strong><span>There are no existing routes in the catalogue to edit.</span></div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AdminDashboard() {
  const queryClient = useQueryClient();
  const session = useGetAdminSession({
    query: {
      queryKey: getGetAdminSessionQueryKey(),
      retry: false,
    },
  });
  const authenticated = Boolean(session.data) && !session.isError;
  const overridesQuery = useListAdminRouteRateOverrides({
    query: {
      queryKey: getListAdminRouteRateOverridesQueryKey(),
      enabled: authenticated,
      retry: false,
    },
  });
  useEffect(() => {
    if (errorStatus(overridesQuery.error) === 401) {
      void queryClient.invalidateQueries({ queryKey: getGetAdminSessionQueryKey() });
    }
  }, [overridesQuery.error, queryClient]);

  if (session.isLoading) {
    return (
      <div className="admin-desk" data-testid="status-admin-session-loading">
        <div className="admin-expired-state">
          <div className="admin-skeleton" style={{ width: 42, height: 42, margin: '0 auto 18px', borderRadius: '50%' }} />
          <div className="admin-skeleton" style={{ width: 200, height: 23, margin: '0 auto 12px' }} />
          <div className="admin-skeleton" style={{ width: 275, height: 12, margin: '0 auto' }} />
        </div>
      </div>
    );
  }

  if (authenticated && session.data) {
    return (
      <Dashboard
        session={session.data}
        overrides={overridesQuery.data}
        overridesLoading={overridesQuery.isLoading}
        overridesError={overridesQuery.isError}
        refetchOverrides={() => { void overridesQuery.refetch(); }}
      />
    );
  }

  const status = errorStatus(session.error);
  if (status === 503) return <AdminLogin configurationUnavailable />;
  if (status === 401 || !session.isError) return <AdminLogin configurationUnavailable={false} />;

  return (
    <div className="admin-desk">
      <div className="admin-expired-state" role="alert" data-testid="status-admin-session-error">
        <AlertCircle size={23} />
        <h2>Route desk unavailable</h2>
        <p>{errorMessage(session.error, 'The sign-in service could not be reached. Please retry.')}</p>
        <button type="button" className="admin-primary-button" onClick={() => void session.refetch()} data-testid="button-retry-admin-session">
          <RefreshCw size={15} /> Retry connection
        </button>
      </div>
    </div>
  );
}
