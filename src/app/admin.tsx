import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { Button, Screen, T, TopBar } from '@/components/ui';
import { C } from '@/constants/theme';
import { CATEGORIES } from '@/data/categories';
import type { CategoryId, Listing, ListingDraft, StatsResponse } from '@/data/types';

/**
 * Internal admin page (English only, team use). Not linked from the visitor app.
 * Protected by a shared ADMIN_KEY checked on the server.
 */

const EMPTY: ListingDraft = {
  kind: 'local', category: 'food', name_en: '', name_ar: '', description_en: '', description_ar: '',
  area_en: '', area_ar: '', offers_en: [], offers_ar: [], price_note_en: '', price_note_ar: '',
  hours_en: '', hours_ar: '', delivers_to_camps: false, delivery_areas_en: '', delivery_areas_ar: '',
  whatsapp: '', instagram: '', photo_url: '', tags: [], active: true,
};

type Form = ListingDraft & { id?: string };

function useAdminFetch(key: string) {
  return useCallback(
    async <R,>(path: string, body?: unknown): Promise<R> => {
      const res = await fetch(path, {
        method: body ? 'POST' : 'GET',
        headers: { 'content-type': 'application/json', 'x-admin-key': key },
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? `HTTP ${res.status}`);
      return json as R;
    },
    [key],
  );
}

export default function Admin() {
  const [key, setKey] = useState(() => (Platform.OS === 'web' && typeof localStorage !== 'undefined' ? localStorage.getItem('hayyak.admin') ?? '' : ''));
  const [authed, setAuthed] = useState(false);
  const call = useAdminFetch(key);
  const [listings, setListings] = useState<Listing[]>([]);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [raw, setRaw] = useState('');
  const [form, setForm] = useState<Form>(EMPTY);
  const [missing, setMissing] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const refresh = useCallback(async () => {
    const [l, s] = await Promise.all([call<{ listings: Listing[] }>('/api/admin/listings'), call<StatsResponse>('/api/admin/stats')]);
    setListings(l.listings);
    setStats(s);
  }, [call]);

  const login = async () => {
    try {
      await refresh();
      setAuthed(true);
      if (Platform.OS === 'web') localStorage.setItem('hayyak.admin', key);
    } catch (e) {
      setMsg(String((e as Error).message));
    }
  };

  useEffect(() => {
    if (key) login();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draft = async () => {
    setBusy(true);
    setMsg('');
    try {
      const r = await call<{ draft: Partial<ListingDraft>; missing_info: string[] }>('/api/admin/draft', { text: raw });
      setForm({ ...EMPTY, ...r.draft, id: undefined });
      setMissing(r.missing_info);
      setMsg('Draft ready. Check every field against what the seller sent before saving.');
    } catch (e) {
      setMsg(String((e as Error).message));
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setMsg('');
    try {
      const clean: Form = { ...form, whatsapp: form.whatsapp.replace(/\D/g, '') };
      const r = await call<{ listing: Listing }>('/api/admin/listings', clean);
      setMsg(`Saved: ${r.listing.name_en}`);
      setForm(EMPTY);
      setRaw('');
      setMissing([]);
      await refresh();
    } catch (e) {
      setMsg(String((e as Error).message));
    } finally {
      setBusy(false);
    }
  };

  if (!authed) {
    return (
      <Screen>
        <TopBar />
        <T style={styles.h1}>Team admin</T>
        <Field label="Admin key" value={key} onChange={setKey} secure />
        <Button label="Open admin" onPress={login} />
        {!!msg && <T style={styles.msg}>{msg}</T>}
      </Screen>
    );
  }

  const set = <K extends keyof Form>(k: K) => (v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const list = (k: 'offers_en' | 'offers_ar' | 'tags') => ({
    value: form[k].join(', '),
    onChange: (v: string) => set(k)(v.split(',').map((s) => s.trim()).filter(Boolean)),
  });

  return (
    <Screen>
      <TopBar />
      <T style={styles.h1}>Team admin</T>

      {stats && (
        <View style={styles.box}>
          <T style={styles.h2}>Impact</T>
          <T>
            Visitors {stats.visitors} · Searches {stats.searches} · WhatsApp taps {stats.whatsapp_taps} (local {stats.local_taps})
          </T>
          {stats.perListing.slice(0, 15).map((s) => (
            <T key={s.listing_id} style={{ fontSize: 13 }}>
              {s.whatsapp_taps} taps · {s.views} views — {s.name_en}
            </T>
          ))}
        </View>
      )}

      <View style={styles.box}>
        <T style={styles.h2}>1. Paste what the seller sent</T>
        <T style={styles.hint}>Instagram bio, WhatsApp message or menu, in Arabic or English. Only list sellers who agreed to be listed.</T>
        <TextInput value={raw} onChangeText={setRaw} multiline style={[styles.input, { minHeight: 120 }]} placeholder="Paste here…" />
        <Button label={busy ? 'Drafting…' : '✨ Draft listing with AI'} onPress={draft} disabled={busy || !raw.trim()} />
      </View>

      <View style={styles.box}>
        <T style={styles.h2}>2. Check and save {form.id ? `(editing ${form.id})` : ''}</T>
        {missing.length > 0 && <T style={styles.warn}>Missing: {missing.join('; ')}</T>}
        <View style={styles.row}>
          {CATEGORIES.map((c) => (
            <Chip key={c.id} label={`${c.emoji} ${c.en}`} on={form.category === c.id} onPress={() => set('category')(c.id as CategoryId)} />
          ))}
        </View>
        <View style={styles.row}>
          <Chip label="Local seller" on={form.kind === 'local'} onPress={() => set('kind')('local')} />
          <Chip label="Mainstream (also nearby)" on={form.kind === 'mainstream'} onPress={() => set('kind')('mainstream')} />
        </View>
        <Pair label="Name" en={form.name_en} ar={form.name_ar} onEn={set('name_en')} onAr={set('name_ar')} />
        <Pair label="Description" en={form.description_en} ar={form.description_ar} onEn={set('description_en')} onAr={set('description_ar')} multiline />
        <Pair label="Area" en={form.area_en} ar={form.area_ar} onEn={set('area_en')} onAr={set('area_ar')} />
        <Field label="Offers (EN, comma separated)" {...list('offers_en')} />
        <Field label="Offers (AR, comma separated)" {...list('offers_ar')} rtl />
        <Pair label="Prices" en={form.price_note_en ?? ''} ar={form.price_note_ar ?? ''} onEn={set('price_note_en')} onAr={set('price_note_ar')} />
        <Pair label="Hours" en={form.hours_en ?? ''} ar={form.hours_ar ?? ''} onEn={set('hours_en')} onAr={set('hours_ar')} />
        <View style={[styles.row, { alignItems: 'center' }]}>
          <Switch value={form.delivers_to_camps} onValueChange={set('delivers_to_camps')} />
          <Text>Delivers to camps</Text>
          <Switch value={form.active} onValueChange={set('active')} />
          <Text>Visible in app</Text>
        </View>
        <Pair label="Delivery areas" en={form.delivery_areas_en ?? ''} ar={form.delivery_areas_ar ?? ''} onEn={set('delivery_areas_en')} onAr={set('delivery_areas_ar')} />
        <Field label="WhatsApp (digits, e.g. 9715XXXXXXXX)" value={form.whatsapp} onChange={set('whatsapp')} />
        <Field label="Instagram" value={form.instagram ?? ''} onChange={set('instagram')} />
        <Field label="Photo URL" value={form.photo_url ?? ''} onChange={set('photo_url')} />
        <Field label="Search tags (comma separated)" {...list('tags')} />
        <Button label={busy ? 'Saving…' : 'Save listing'} onPress={save} disabled={busy} />
        {!!form.id && <Button label="Cancel edit" color={C.muted} onPress={() => setForm(EMPTY)} />}
      </View>
      {!!msg && <T style={styles.msg}>{msg}</T>}

      <View style={styles.box}>
        <T style={styles.h2}>All listings ({listings.length})</T>
        {listings.map((l) => (
          <Pressable key={l.id} onPress={() => { setForm({ ...EMPTY, ...l }); setMissing([]); }}>
            <T style={{ fontSize: 14 }}>
              {l.active ? '🟢' : '⚪️'} {l.kind === 'local' ? '' : '(mainstream) '}{l.name_en} — {l.area_en} ✏️
            </T>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

function Field({ label, value, onChange, secure, rtl, multiline }: { label: string; value: string; onChange: (v: string) => void; secure?: boolean; rtl?: boolean; multiline?: boolean }) {
  return (
    <View style={{ gap: 4, flex: 1, minWidth: 220 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        secureTextEntry={secure}
        multiline={multiline}
        autoCapitalize="none"
        style={[styles.input, rtl && { textAlign: 'right', writingDirection: 'rtl' }, multiline && { minHeight: 70 }]}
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

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, on && { backgroundColor: C.primary, borderColor: C.primary }]}>
      <Text style={{ color: on ? '#fff' : C.text, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 26, fontWeight: '800' },
  h2: { fontSize: 17, fontWeight: '800' },
  hint: { color: C.muted, fontSize: 13 },
  box: { backgroundColor: C.card, borderRadius: 14, padding: 14, gap: 10, borderWidth: 1, borderColor: C.border },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { fontSize: 12, color: C.muted, fontWeight: '700' },
  input: { borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 10, fontSize: 15, backgroundColor: '#FFFDF9', color: C.text },
  chip: { borderWidth: 1, borderColor: C.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  warn: { backgroundColor: '#FFF4D6', padding: 8, borderRadius: 8, fontSize: 13 },
  msg: { color: C.primary, fontWeight: '600' },
});
