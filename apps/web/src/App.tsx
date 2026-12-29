import { FormEvent, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';

type Profile = {
  id: string;
  display_name: string;
  username: string | null;
  headline: string | null;
  bio: string | null;
  city: string | null;
  country: string;
  account_type: string;
  is_public: boolean;
};
type Job = {
  id: string; title: string; description: string; category: string;
  location: string | null; work_mode: string; employment_type: string;
  budget_min: number | null; budget_max: number | null; currency: string;
  created_at: string;
};
type Service = {
  id: string; title: string; description: string; category: string;
  location: string | null; starting_price: number | null; currency: string;
};

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat('en-KE', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
const shortDate = (date: string) =>
  new Intl.DateTimeFormat('en-KE', { day: 'numeric', month: 'short' }).format(new Date(date));

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [activeTab, setActiveTab] = useState<'discover' | 'jobs' | 'services' | 'profile'>('discover');
  const [feedLoading, setFeedLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) {
      setProfile(null);
      setJobs([]);
      setServices([]);
      return;
    }
    let active = true;
    supabase.from('marik_connect_profiles').select('*').eq('id', session.user.id).maybeSingle()
      .then(async ({ data, error }) => {
        if (!active) return;
        if (error) {
          setMessage(error.message);
          return;
        }
        if (data) {
          setProfile(data as Profile);
          return;
        }
        const { data: created, error: createError } = await supabase
          .from('marik_connect_profiles')
          .insert({
            id: session.user.id,
            display_name: session.user.email?.split('@')[0] ?? 'New creative',
            country: 'Kenya',
            account_type: 'creative',
            is_public: true,
          })
          .select().single();
        if (createError) setMessage(createError.message);
        else setProfile(created as Profile);
      });
    return () => { active = false; };
  }, [session]);

  useEffect(() => {
    if (!session?.user) return;
    let active = true;
    setFeedLoading(true);
    Promise.all([
      supabase.from('marik_connect_job_posts')
        .select('id,title,description,category,location,work_mode,employment_type,budget_min,budget_max,currency,created_at')
        .eq('status', 'open').order('created_at', { ascending: false }).limit(12),
      supabase.from('marik_connect_service_listings')
        .select('id,title,description,category,location,starting_price,currency')
        .eq('status', 'active').order('created_at', { ascending: false }).limit(8),
    ]).then(([jobResult, serviceResult]) => {
      if (!active) return;
      if (jobResult.error) setMessage(jobResult.error.message);
      else setJobs((jobResult.data ?? []) as Job[]);
      if (serviceResult.error) setMessage(serviceResult.error.message);
      else setServices((serviceResult.data ?? []) as Service[]);
      setFeedLoading(false);
    });
    return () => { active = false; };
  }, [session]);

  async function handleAuth(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return setMessage(error.message);
      if (data.session) {
        const { error: profileError } = await supabase.from('marik_connect_profiles').upsert({
          id: data.user!.id, display_name: email.split('@')[0],
          country: 'Kenya', account_type: 'creative', is_public: true,
        });
        if (profileError) setMessage(profileError.message);
      } else setMessage('Account created. Confirm your email if prompted, then sign in.');
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage(error.message);
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session?.user || !profile) return;
    const form = new FormData(event.currentTarget);
    const update = {
      id: session.user.id,
      display_name: String(form.get('display_name') || ''),
      username: String(form.get('username') || '').trim() || null,
      headline: String(form.get('headline') || '').trim() || null,
      bio: String(form.get('bio') || '').trim() || null,
      city: String(form.get('city') || '').trim() || null,
      country: String(form.get('country') || 'Kenya'),
      account_type: profile.account_type,
      is_public: form.get('is_public') === 'on',
    };
    const { data, error } = await supabase.from('marik_connect_profiles').upsert(update).select().single();
    setMessage(error ? error.message : 'Your profile has been saved.');
    if (data) setProfile(data as Profile);
  }

  if (loading) return <main className="page loading-page"><p>Loading Marik Connect…</p></main>;

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={() => setActiveTab('discover')}>
          <span className="brand-mark">M</span><span>MARIK <b>CONNECT</b></span>
        </a>
        {session && <div className="topbar-right">
          <span className="signed-in">{profile?.display_name ?? session.user.email}</span>
          <button className="button button-quiet" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>}
      </header>

      {!session ? (
        <div className="auth-layout">
          <section className="hero">
            <p className="eyebrow">A CREATIVE MARKETPLACE BY MARIK PRODUCTIONS</p>
            <h1>Where creative talent meets <em>opportunity.</em></h1>
            <p className="intro">Build your profile, showcase your work and connect with people creating the next big thing.</p>
            <div className="hero-points"><span>Find creative work</span><span>Meet collaborators</span><span>Showcase your talent</span></div>
          </section>
          <section className="auth-card">
            <div className="tabs">
              <button className={mode === 'signin' ? 'tab active' : 'tab'} onClick={() => setMode('signin')}>Sign in</button>
              <button className={mode === 'signup' ? 'tab active' : 'tab'} onClick={() => setMode('signup')}>Create account</button>
            </div>
            <h2>{mode === 'signin' ? 'Welcome back.' : 'Join the creative community.'}</h2>
            <p className="muted">Your next opportunity starts here.</p>
            <form onSubmit={handleAuth}>
              <label>Email address<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
              <label>Password<input type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
              <button className="button button-primary" type="submit">{mode === 'signup' ? 'Create your account' : 'Sign in to Marik Connect'}</button>
            </form>
            {message && <p className="message">{message}</p>}
          </section>
        </div>
      ) : (
        <>
          <section className="welcome-strip">
            <div><p className="eyebrow">YOUR CREATIVE SPACE</p><h1>Good to have you here, <em>{profile?.display_name?.split(' ')[0] ?? 'Creative'}.</em></h1>
              <p>Discover opportunities, connect with talent and put your work out there.</p></div>
            <span className="welcome-symbol">M.</span>
          </section>

          <nav className="dashboard-nav" aria-label="Main navigation">
            <button className={activeTab === 'discover' ? 'nav-item selected' : 'nav-item'} onClick={() => { setActiveTab('discover'); setMessage(''); }}>Discover</button>
            <button className={activeTab === 'jobs' ? 'nav-item selected' : 'nav-item'} onClick={() => { setActiveTab('jobs'); setMessage(''); }}>Find work <span>{jobs.length}</span></button>
            <button className={activeTab === 'services' ? 'nav-item selected' : 'nav-item'} onClick={() => { setActiveTab('services'); setMessage(''); }}>Services <span>{services.length}</span></button>
            <button className={activeTab === 'profile' ? 'nav-item selected' : 'nav-item'} onClick={() => { setActiveTab('profile'); setMessage(''); }}>My profile</button>
          </nav>

          {activeTab === 'profile' ? (
            <section className="content-panel profile-panel">
              <div className="section-heading"><div><p className="eyebrow">YOUR CREATIVE PROFILE</p><h2>Make your profile stand out.</h2></div></div>
              {profile ? <form className="profile-form" onSubmit={saveProfile}>
                <label>Display name<input name="display_name" defaultValue={profile.display_name} required /></label>
                <label>Username<input name="username" defaultValue={profile.username ?? ''} placeholder="yourname" /></label>
                <label>Professional headline<input name="headline" defaultValue={profile.headline ?? ''} placeholder="Director, editor, photographer…" /></label>
                <label className="full-field">Short bio<textarea name="bio" defaultValue={profile.bio ?? ''} rows={4} /></label>
                <label>City<input name="city" defaultValue={profile.city ?? ''} placeholder="Nairobi" /></label>
                <label>Country<input name="country" defaultValue={profile.country} /></label>
                <label className="check full-field"><input name="is_public" type="checkbox" defaultChecked={profile.is_public} /> Make my profile public</label>
                <div className="full-field"><button className="button button-primary" type="submit">Save changes</button></div>
              </form> : <p className="muted">Loading your profile…</p>}
            </section>
          ) : (
            <div className="dashboard-content">
              {activeTab === 'discover' && <section className="discover-intro">
                <div><p className="eyebrow">THE MARKETPLACE</p><h2>Make your next move.</h2><p className="muted">Explore fresh opportunities and creative services from the community.</p></div>
                <div className="discover-actions"><button className="button button-primary" onClick={() => setActiveTab('jobs')}>Explore jobs</button><button className="button button-outline" onClick={() => setActiveTab('services')}>Browse services</button></div>
              </section>}

              {(activeTab === 'discover' || activeTab === 'jobs') && <section className="feed-section">
                <div className="section-heading"><div><p className="eyebrow">OPPORTUNITIES</p><h2>{activeTab === 'jobs' ? 'Find your next project.' : 'Recently posted jobs'}</h2></div><button className="text-link" onClick={() => setActiveTab('jobs')}>View all jobs <span>↗</span></button></div>
                {feedLoading ? <p className="muted">Finding opportunities…</p> : jobs.length ? <div className="listing-grid">
                  {jobs.slice(0, activeTab === 'jobs' ? 12 : 3).map(job => <article className="listing-card" key={job.id}>
                    <div className="card-topline"><span className="category-tag">{job.category}</span><span className="date-label">{shortDate(job.created_at)}</span></div>
                    <h3>{job.title}</h3><p className="listing-description">{job.description}</p>
                    <div className="listing-meta"><span>⌖ {job.location || job.work_mode.replace('_', ' ')}</span><span>{job.employment_type.replace('_', ' ')}</span></div>
                    <div className="card-bottom"><strong>{job.budget_min !== null || job.budget_max !== null ? [job.budget_min !== null ? money(job.budget_min, job.currency) : null, job.budget_max !== null ? money(job.budget_max, job.currency) : null].filter(Boolean).join(' – ') : 'Budget not specified'}</strong><button className="small-action" onClick={() => setMessage('Job applications are coming in the next marketplace update.')}>View opportunity ↗</button></div>
                  </article>)}
                </div> : <div className="empty-state"><span className="empty-icon">✳</span><h3>No jobs posted yet</h3><p>New creative opportunities will appear here as clients publish them.</p></div>}
              </section>}

              {(activeTab === 'discover' || activeTab === 'services') && <section className="feed-section">
                <div className="section-heading"><div><p className="eyebrow">CREATIVE SERVICES</p><h2>{activeTab === 'services' ? 'Explore services.' : 'What the community offers'}</h2></div><button className="text-link" onClick={() => setActiveTab('services')}>View all services <span>↗</span></button></div>
                {feedLoading ? <p className="muted">Loading services…</p> : services.length ? <div className="listing-grid">
                  {services.slice(0, activeTab === 'services' ? 8 : 3).map(service => <article className="listing-card service-card" key={service.id}>
                    <div className="card-topline"><span className="category-tag">{service.category}</span><span className="service-dot">AVAILABLE</span></div>
                    <h3>{service.title}</h3><p className="listing-description">{service.description}</p>
                    <div className="listing-meta"><span>⌖ {service.location || 'Location flexible'}</span></div>
                    <div className="card-bottom"><strong>{service.starting_price !== null ? 'From ' + money(service.starting_price, service.currency) : 'Ask for a quote'}</strong><button className="small-action" onClick={() => setMessage('Service enquiries will be available in the next marketplace update.')}>View service ↗</button></div>
                  </article>)}
                </div> : <div className="empty-state"><span className="empty-icon">✳</span><h3>No services listed yet</h3><p>Creative professionals can publish their services here soon.</p></div>}
              </section>}
              <section className="join-banner"><div><p className="eyebrow">BUILD YOUR PRESENCE</p><h2>Your work deserves to be seen.</h2><p>Add your experience and creative portfolio to your profile.</p></div><button className="button button-primary" onClick={() => setActiveTab('profile')}>Edit my profile</button></section>
            </div>
          )}
          {message && <p className="dashboard-message">{message}</p>}
        </>
      )}
      <footer>© {new Date().getFullYear()} Marik Connect · Creating Stories That Inspire</footer>
    </main>
  );
}
