'use client';
import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import Assistant, { assistKey } from '../screens/Assistant';
import Author from '../screens/Author';
import Bank from '../screens/Bank';
import Home from '../screens/Home';
import List from '../screens/List';
import MapScreen from '../screens/Map';
import Paper from '../screens/Paper';
import Review from '../screens/Review';
import SetupScreen from '../screens/Setup';
import Usage from '../screens/Usage';
import View, { Published } from '../screens/View';
import { NotFound } from './chrome';
import { Toaster } from './kit';
import { nav, useRoute } from './router';
import { Tour } from './tour';

function Screen() {
  const { name, id } = useRoute(), base = id.split('-')[0], bp = useStore(s => s.blueprints.find(b => b.id === base)), paper = useStore(s => s.papers.find(p => p.id === base));
  // A published blueprint can only be changed through “Edit”, so old step links open the read-only view.
  const locked = !!bp && bp.status !== 'draft' && (!bp.editing || name === 'assist') && ['setup', 'map', 'review', 'assist'].includes(name);
  // Publishing moves on to its own page, so only redirect if the visitor is still on the old step.
  useEffect(() => { if (!locked) return; const at = location.hash, t = setTimeout(() => { if (location.hash === at) nav('view', base); }, 50); return () => clearTimeout(t); }, [locked, base]);
  if (locked) return null;
  switch (name) {
    case 'home': return <Home />;
    case 'blueprints': return <List />;
    case 'assist': return id && !bp ? <NotFound /> : <Assistant key={assistKey(id)} bp={bp} />;
    case 'usage': return <Usage />;
    case 'bank': return <Bank />;
    case 'author': return <Author key={id} start={id.startsWith('new') ? id.slice(4) : undefined} />;
    case 'paper': return paper ? <Paper key={paper.id} paper={paper} open={id.split('-')[1]} /> : <NotFound />;
  }
  if (!bp) return <NotFound />;
  switch (name) {
    case 'setup': return <SetupScreen key={bp.id} bp={bp} />;
    case 'map': return <MapScreen key={bp.id} bp={bp} />;
    case 'review': return <Review bp={bp} />;
    case 'published': return bp.status === 'published' ? <Published bp={bp} /> : <View bp={bp} />;
    case 'view': return <View key={bp.id} bp={bp} />;
    default: return <NotFound />;
  }
}
/** Saved work lives in the browser, so nothing is drawn until the page has loaded there. */
export default function App() {
  const [ready, set] = useState(false); useEffect(() => set(true), []);
  return ready ? <><Screen /><Toaster /><Tour /></> : <div style={{ padding: 40 }} className="subtle">Loading…</div>;
}
