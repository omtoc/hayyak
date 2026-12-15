import type { GenerateMetadataFunction } from 'expo-router/server';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons';
import { Appear, Press, TypingDots } from '@/components/motion';
import { Button, Chip, CountUp, Logo, T } from '@/components/ui';
import { fontFor } from '@/constants/fonts';
import { G } from '@/constants/theme';
import { CATEGORIES } from '@/data/categories';
import type { CategoryId, Listing, ListingDraft, StatsResponse } from '@/data/types';
import { toast } from '@/lib/toast';

/**
 * Internal admin page (English only, team use). Not linked from the visitor app.
 * Protected by a shared ADMIN_KEY checked on the server.
 */
export const generateMetadata: GenerateMetadataFunction = () => ({ title: 'Team admin · Hayyak', robots: 'noindex' });

const KEY = 'hayyak.admin';

const EMPTY: ListingDraft = {
  kind: 'local', category: 'food', name_en: '', name_ar: '', description_en: '', description_ar: '',
  area_en: '', area_ar: '', offers_en: [], offers_ar: [], price_note_en: '', price_note_ar: '',
  hours_en: '', hours_ar: '', delivers_to_camps: false, delivery_areas_en: '', delivery_areas_ar: '',
  whatsapp: '', phone: '', instagram: '', website: '', maps_url: '', photo_url: '', tags: [], active: true,
  // Listings added here come from the business itself.
  verified: true,
};

type Form = ListingDraft & { id?: string };
type Data = { listings: Listing[]; stats: StatsResponse };

async function adminFetch<R>(key: string, path: string, body?: unknown): Promise<R> {
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', 'x-admin-key': key },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error ?? `HTTP ${res.status}`);
  return json as R;
}

const loadAll = (key: string): Promise<Data> =>
  Promise.all([adminFetch<{ listings: Listing[] }>(key, '/api/admin/listings'), adminFetch<StatsResponse>(key, '/api/admin/stats')]).then(([l, stats]) => ({ listings: l.listings, stats }));

export default function Admin() {
  const [key, setKey] = useState('');
  const [data, setData] = useState<Data | null>(null);
  const [raw, setRaw] = useState('');
  const [form, setForm] = useState<Form>(EMPTY);
  const [missing, setMissing] = useState<string[]>([]);
  const [busy, setBusy] = useState<'login' | 'draft' | 'save' | 'import' | null>(null);
  const [error, setError] = useState('');

  // The admin is a desk tool: on wide screens it uses the whole window instead of the phone frame (see +html.tsx).
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.dataset.wide = '1';
    return () => {
      delete document.documentElement.dataset.wide;
    };
  }, []);

  // A key saved on this device signs the team member straight back in.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const saved = window.localStorage.getItem(KEY);
    if (!saved) return;
    loadAll(saved)
      .then((d) => {
        setKey(saved);
        setData(d);
      })
      .catch(() => window.localStorage.removeItem(KEY));
  }, []);

  const fail = (e: unknown) => setError(String((e as Error).message ?? e));

  const login = () => {
    setBusy('login');
    setError('');
    loadAll(key)
      .then((d) => {
        setData(d);
        if (Platform.OS === 'web') window.localStorage.setItem(KEY, key);
      })
      .catch(fail)
      .finally(() => setBusy(null));
  };

  const draft = () => {
    setBusy('draft');
    setError('');
    adminFetch<{ draft: Partial<ListingDraft>; missing_info: string[] }>(key, '/api/admin/draft', { text: raw })
      .then((r) => {
        setForm({ ...EMPTY, ...r.draft, id: undefined });
        setMissing(r.missing_info);
        toast('Draft ready. Check every field against what the seller sent.', { icon: 'sparkle' });
      })
      .catch(fail)
      .finally(() => setBusy(null));
  };

  const save = () => {
    setBusy('save');
    setError('');
    const clean: Form = { ...form, whatsapp: form.whatsapp.replace(/\D/g, ''), phone: form.phone?.replace(/\D/g, '') || undefined };
    adminFetch<{ listing: Listing }>(key, '/api/admin/listings', clean)
      .then((r) => {
        toast(`Saved: ${r.listing.name_en}`, { icon: 'check-circle' });
        setForm(EMPTY);
        setRaw('');
        setMissing([]);
        return loadAll(key).then(setData);
      })
      .catch(fail)
      .finally(() => setBusy(null));
  };

  const importResearched = () => {
    setBusy('import');
    setError('');
    adminFetch<{ added: number; total: number }>(key, '/api/admin/import', {})
      .then((r) => {
        toast(r.added ? `Added ${r.added} of ${r.total} researched listings` : 'All researched listings are already in', { icon: 'check-circle' });
        return loadAll(key).then(setData);
      })
      .catch(fail)
      .finally(() => setBusy(null));
  };

  if (!data) {
    return (
      <Shell>
        <View style={styles.login}>
          <T w={700} style={styles.h1}>Team admin</T>
          <T size={15} color={G.muted}>Add and edit seller listings, and see what visitors are doing.</T>
          <Field label="Admin key" value={key} onChange={setKey} secure onSubmit={login} />
          <Button label={busy === 'login' ? 'Opening…' : 'Open admin'} onPress={login} disabled={!key || busy === 'login'} />
          {error ? <ErrorNote text={error} /> : null}
        </View>
      </Shell>
    );
  }

  const { listings, stats } = data;
  const set = <K extends keyof Form>(k: K) => (v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const list = (k: 'offers_en' | 'offers_ar' | 'tags') => ({
    value: form[k].join(', '),
    onChange: (v: string) => set(k)(v.split(',').map((s) => s.trim()).filter(Boolean)),
  });
  const counts: [string, number][] = [
    ['Visitors', stats.visitors],
    ['Searches', stats.searches],
    ['Contacts (WhatsApp + calls)', stats.whatsapp_taps],
    ['To local businesses', stats.local_taps],
  ];

  return (
    <Shell>
      <T w={700} style={styles.h1}>Team admin</T>

      <View style={styles.counts}>
        {counts.map(([label, n], i) => (
          <Appear key={label} i={i} style={styles.count}>
            <CountUp value={n} w={700} style={styles.countNum} />
            <T size={13} color={G.muted}>{label}</T>
          </Appear>
        ))}
      </View>

      <View style={styles.columns}>
        <View style={styles.main}>
          <Card title="1. Paste what the seller sent" hint="Instagram bio, WhatsApp message or menu, in Arabic or English. Only list sellers who agreed to be listed.">
            <TextInput value={raw} onChangeText={setRaw} multiline placeholder="Paste here…" placeholderTextColor={G.soft} style={[styles.input, styles.area, { minHeight: 130 }]} />
            {busy === 'draft' ? (
              <View style={styles.working}><TypingDots color={G.grad[1]} /><T size={14} color={G.muted}>Drafting the listing…</T></View>
            ) : (
              <Button label="Draft listing with AI" icon={<Icon name="sparkle" size={20} color={G.ink} />} onPress={draft} disabled={!raw.trim()} />
            )}
          </Card>

          <Card title={form.id ? `2. Edit and save (${form.name_en || form.id})` : '2. Check and save'}>
            {missing.length > 0 ? (
              <View style={styles.warn}>
                <Icon name="warning-circle" size={18} color={G.dot} />
                <T size={13} style={{ flex: 1 }}>Missing: {missing.join('; ')}</T>
              </View>
            ) : null}
            <View style={styles.row}>
              {CATEGORIES.map((c) => <Chip key={c.id} label={c.en} active={form.category === c.id} onPress={() => set('category')(c.id as CategoryId)} />)}
            </View>
            <View style={styles.row}>
              <Chip label="Local seller" active={form.kind === 'local'} onPress={() => set('kind')('local')} />
              <Chip label="Mainstream (also nearby)" active={form.kind === 'mainstream'} onPress={() => set('kind')('mainstream')} />
            </View>
            <Pair label="Name" en={form.name_en} ar={form.name_ar} onEn={set('name_en')} onAr={set('name_ar')} />
            <Pair label="Description" en={form.description_en} ar={form.description_ar} onEn={set('description_en')} onAr={set('description_ar')} multiline />
            <Pair label="Area" en={form.area_en} ar={form.area_ar} onEn={set('area_en')} onAr={set('area_ar')} />
            <View style={styles.row}>
              <Field label="Offers (EN, comma separated)" {...list('offers_en')} />
              <Field label="Offers (AR, comma separated)" {...list('offers_ar')} rtl />
            </View>
            <Pair label="Prices" en={form.price_note_en ?? ''} ar={form.price_note_ar ?? ''} onEn={set('price_note_en')} onAr={set('price_note_ar')} />
            <Pair label="Hours" en={form.hours_en ?? ''} ar={form.hours_ar ?? ''} onEn={set('hours_en')} onAr={set('hours_ar')} />
            <View style={styles.row}>
              <Toggle label="Delivers to camps" value={form.delivers_to_camps} onChange={set('delivers_to_camps')} />
              <Toggle label="Visible in app" value={form.active} onChange={set('active')} />
              <Toggle label="Confirmed by the business" value={form.verified !== false} onChange={set('verified')} />
            </View>
            <Pair label="Delivery areas" en={form.delivery_areas_en ?? ''} ar={form.delivery_areas_ar ?? ''} onEn={set('delivery_areas_en')} onAr={set('delivery_areas_ar')} />
            <View style={styles.row}>
              <Field label="WhatsApp (digits, e.g. 9715XXXXXXXX)" value={form.whatsapp} onChange={set('whatsapp')} />
              <Field label="Phone for calls (digits, e.g. 97128XXXXXX)" value={form.phone ?? ''} onChange={set('phone')} />
            </View>
            <View style={styles.row}>
              <Field label="Instagram (handle)" value={form.instagram ?? ''} onChange={set('instagram')} />
              <Field label="Website" value={form.website ?? ''} onChange={set('website')} />
            </View>
            <Field label="Google Maps link" value={form.maps_url ?? ''} onChange={set('maps_url')} />
            <Field label="Photo URL (licensed or the business's own, used publicly)" value={form.photo_url ?? ''} onChange={set('photo_url')} />
            <Field label="Photo credit" value={form.photo_credit ?? ''} onChange={set('photo_credit')} />
            <View style={styles.row}>
              <Field label="Business photo from Google Maps (waiting for permission)" value={form.owner_photo_url ?? ''} onChange={set('owner_photo_url')} />
              <Toggle label="Business allowed us to use its photo" value={form.photo_permission === true} onChange={set('photo_permission')} />
            </View>
            <Field label="Search tags (comma separated)" {...list('tags')} />
            {error ? <ErrorNote text={error} /> : null}
            <View style={styles.row}>
              <Button label={busy === 'save' ? 'Saving…' : 'Save listing'} onPress={save} disabled={busy === 'save' || !form.name_en.trim()} style={{ flexGrow: 1 }} />
              {form.id ? <Button label="Cancel edit" variant="light" onPress={() => { setForm(EMPTY); setMissing([]); }} /> : null}
            </View>
          </Card>
        </View>

        <View style={styles.side}>
          <Card title="Researched listings" hint="Real Al Dhafra businesses gathered from public sources (src/data/seed.ts). They show as not yet confirmed until you edit one and switch on Confirmed by the business. Adding them skips any that are already here.">
            <Button label={busy === 'import' ? 'Adding…' : 'Add researched listings'} variant="dark" onPress={importResearched} disabled={busy === 'import'} />
          </Card>
          <Card title={`All listings (${listings.length})`} hint="Tap one to edit it.">
            {listings.map((l) => {
              const s = stats.perListing.find((p) => p.listing_id === l.id);
              return (
                <Press key={l.id} onPress={() => { setForm({ ...EMPTY, ...l }); setMissing([]); setError(''); }} scale={0.98} hover={1.01} style={[styles.item, form.id === l.id && styles.itemOn]}>
                  <View style={[styles.status, { backgroundColor: l.active ? G.green : G.line }]} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <T w={600} size={15} numberOfLines={1}>{l.name_en}</T>
                    <T size={12} color={G.soft} numberOfLines={1}>
                      {l.verified === false ? 'Unconfirmed · ' : ''}{l.kind === 'local' ? l.area_en : `Mainstream · ${l.area_en}`} · {s?.views ?? 0} views · {s?.whatsapp_taps ?? 0} contacts
                    </T>
                  </View>
                  <Icon name="note-pencil" size={18} color={G.muted} />
                </Press>
              );
            })}
          </Card>
        </View>
      </View>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}>
        <View style={styles.bar}>
          <Logo size={30} />
          <View style={styles.tag}><Icon name="lock" size={14} color={G.muted} /><T w={600} size={12} color={G.muted}>Team only</T></View>
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={{ gap: 4 }}>
        <T w={700} size={18} style={{ letterSpacing: -0.3 }}>{title}</T>
        {hint ? <T size={13} color={G.muted}>{hint}</T> : null}
      </View>
      {children}
    </View>
  );
}

function ErrorNote({ text }: { text: string }) {
  return (
    <View style={styles.warn}>
      <Icon name="warning-circle" size={18} color={G.dot} />
      <T size={13} style={{ flex: 1 }}>{text}</T>
    </View>
  );
}

function Field({ label, value, onChange, secure, rtl, multiline, onSubmit }: { label: string; value: string; onChange: (v: string) => void; secure?: boolean; rtl?: boolean; multiline?: boolean; onSubmit?: () => void }) {
  return (
    <View style={styles.field}>
      <T w={600} size={12} color={G.muted}>{label}</T>
      <TextInput
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        secureTextEntry={secure}
        multiline={multiline}
        autoCapitalize="none"
        accessibilityLabel={label}
        style={[styles.input, { fontFamily: fontFor(400, !!rtl) }, rtl && { textAlign: 'right', writingDirection: 'rtl' }, multiline && styles.area]}
      />
    </View>
  );
}

function Pair(p: { label: string; en: string; ar: string; onEn: (v: string) => void; onAr: (v: string) => void; multiline?: boolean }) {
  return (
    <View style={styles.row}>
      <Field label={`${p.label} (EN)`} value={p.en} onChange={p.onEn} multiline={p.multiline} />
      <Field label={`${p.label} (AR)`} value={p.ar} onChange={p.onAr} rtl multiline={p.multiline} />
    </View>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.toggle}>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: G.grad[1], false: G.line }} thumbColor={G.card} accessibilityLabel={label} />
      <T w={500} size={14}>{label}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: G.bg },
  page: { width: '100%', maxWidth: 1120, alignSelf: 'center', padding: 16, paddingBottom: 60, gap: 16 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: G.card, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  h1: { fontSize: 34, lineHeight: 40, letterSpacing: -1 },
  login: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: 14, backgroundColor: G.card, borderRadius: 32, padding: 24, marginTop: 24 },
  counts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  count: { flexGrow: 1, flexBasis: 150, backgroundColor: G.card, borderRadius: 24, padding: 16, gap: 2 },
  countNum: { fontSize: 32, lineHeight: 38, letterSpacing: -1 },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  main: { flexGrow: 3, flexBasis: 480, minWidth: 0, gap: 16 },
  side: { flexGrow: 2, flexBasis: 320, minWidth: 0 },
  card: { backgroundColor: G.card, borderRadius: 28, padding: 18, gap: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' },
  field: { gap: 6, flexGrow: 1, flexBasis: 220, minWidth: 0 },
  input: { backgroundColor: G.bg, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, lineHeight: 21, color: G.ink, fontFamily: fontFor(400, false), outlineStyle: 'none' } as object,
  area: { minHeight: 78, textAlignVertical: 'top' },
  working: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  warn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FBEBDD', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 10, flexGrow: 1, flexBasis: 200 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: G.bg, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12 },
  itemOn: { backgroundColor: '#F6E3D3' },
  status: { width: 9, height: 9, borderRadius: 5 },
});
