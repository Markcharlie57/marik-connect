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

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);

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
        // Email-confirmation flows may not return a session at sign-up.
        // Create the profile on the first authenticated session instead.
        const { data: created, error: createError } = await supabase
          .from('marik_connect_profiles')
          .insert({
            id: session.user.id,
            display_name: session.user.email?.split('@')[0] ?? 'New creative',
            country: 'Kenya',
            account_type: 'creative',
            is_public: true,
          })
          .select()
          .single();
        if (createError) setMessage(createError.message);
        else setProfile(created as Profile);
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
          id: data.user!.id,
          display_name: email.split('@')[0],
          country: 'Kenya',
          account_type: 'creative',
          is_public: true,
        });
        if (profileError) setMessage(profileError.message);
      } else {
        setMessage('Check your email to confirm your account, then sign in.');
      }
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
    setMessage(error ? error.message : 'Profile saved.');
    if (data) setProfile(data as Profile);
  }

  if (loading) return <main className="page"><p>Loading Marik Connect…</p></main>;

  return (
    <main className="page">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">M</span><span>MARIK <b>CONNECT</b></span></div>
        {session && <button className="button button-quiet" onClick={() => supabase.auth.signOut()}>Sign out</button>}
      </header>

      <section className="hero">
        <p className="eyebrow">A CREATIVE MARKETPLACE BY MARIK PRODUCTIONS</p>
        <h1>Where creative talent meets <em>opportunity.</em></h1>
        <p className="intro">Build your profile, showcase your work and connect with people creating the next big thing.</p>
      </section>

      {!session ? (
        <section className="auth-card">
          <div className="tabs">
            <button className={mode === 'signup' ? 'tab active' : 'tab'} onClick={() => setMode('signup')}>Create account</button>
            <button className={mode === 'signin' ? 'tab active' : 'tab'} onClick={() => setMode('signin')}>Sign in</button>
          </div>
          <form onSubmit={handleAuth}>
            <label>Email address<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
            <label>Password<input type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
            <button className="button button-primary" type="submit">{mode === 'signup' ? 'Create your account' : 'Sign in'}</button>
          </form>
          {message && <p className="message">{message}</p>}
        </section>
      ) : (
        <section className="auth-card">
          <p className="eyebrow">YOUR CREATIVE PROFILE</p>
          <h2>Welcome to Marik Connect.</h2>
          {profile ? (
            <form onSubmit={saveProfile}>
              <label>Display name<input name="display_name" defaultValue={profile.display_name} required /></label>
              <label>Username<input name="username" defaultValue={profile.username ?? ''} placeholder="yourname" /></label>
              <label>Professional headline<input name="headline" defaultValue={profile.headline ?? ''} placeholder="Director, editor, photographer…" /></label>
              <label>Short bio<textarea name="bio" defaultValue={profile.bio ?? ''} rows={4} /></label>
              <label>City<input name="city" defaultValue={profile.city ?? ''} placeholder="Nairobi" /></label>
              <label>Country<input name="country" defaultValue={profile.country} /></label>
              <label className="check"><input name="is_public" type="checkbox" defaultChecked={profile.is_public} /> Make my profile public</label>
              <button className="button button-primary" type="submit">Save profile</button>
            </form>
          ) : (
            <p className="muted">Your profile is being prepared. If this is a new account, check your email confirmation and sign in again.</p>
          )}
          {message && <p className="message">{message}</p>}
        </section>
      )}
      <footer>© {new Date().getFullYear()} Marik Connect · Creating Stories That Inspire</footer>
    </main>
  );
}
