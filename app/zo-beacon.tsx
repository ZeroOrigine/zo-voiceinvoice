'use client';

import { useEffect } from 'react';

// THE SENSE ORGAN (retrofit 2026-08-16): this product predates the template's
// ZoBeacon, so the ecosystem was blind to its usage and every growth decision
// was a guess. page_view goes to the central zo_product_metrics table; the RLS
// policy beacon_anon_page_view_only accepts page_view for registered slugs and
// NOTHING else from this key. Fire-and-forget, fail-silent: a broken beacon
// must never hurt a page.
const ZO_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://opgitcuqwicuiplaptkm.supabase.co';
// The anon key is PUBLIC by design — it ships in every product bundle.
const ZO_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wZ2l0Y3Vxd2ljdWlwbGFwdGttIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM5NzYwNjEsImV4cCI6MjA4OTU1MjA2MX0.jOZbexswKI3w4wMI2WWvRuVKnPUMFtBeZUdG0LerL14';

export default function ZoBeacon() {
  useEffect(() => {
    try {
      const k = 'zo_pv_' + window.location.pathname;
      if (sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, '1');
    } catch {
      /* private mode etc: count it anyway */
    }
    try {
      const slug = window.location.hostname
        .replace(/^www\./, '')
        .split('.')[0]
        .slice(0, 40);
      fetch(ZO_URL + '/rest/v1/zo_product_metrics', {
        method: 'POST',
        headers: {
          apikey: ZO_KEY,
          Authorization: 'Bearer ' + ZO_KEY,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          product_slug: slug,
          event: 'page_view',
          path: window.location.pathname.slice(0, 120),
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* senses fail silent */
    }
  }, []);
  return null;
}
