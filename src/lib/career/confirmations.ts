import crypto from "crypto";
import { dbExecute, dbQuery } from "./db";
import { supabaseAdmin } from "./supabase";

export interface OfferConfirmationRecord {
  id: number;
  confirmation_reference: string;
  application_reference: string | null;
  full_name: string;
  email: string;
  phone: string;
  role_title: string | null;
  accommodation_required: "Yes" | "No";
  accepted: boolean;
  confirmed_at: string;
}

const SUPABASE_URL = (
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zvqswffitbsqyhhmmknv.supabase.co"
).replace(/\/$/, "");
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_f2XUx-0-GTl0w-GXH0KCrQ_Sze8B5HO";

function getR2Config() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || "ed3a5cbf8b0f0c0a98daaca79840d0f9";
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  const bucket = process.env.CLOUDFLARE_R2_BUCKET_NAME || "smartcitylab";
  return { accountId, apiToken, bucket };
}

export function generateConfirmationReference(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  const bytes = crypto.randomBytes(5);
  for (let i = 0; i < 5; i++) {
    code += chars.charAt(bytes[i] % chars.length);
  }
  return `MNT-CONF-2026-${code}`;
}

export async function getAllOfferConfirmations(): Promise<OfferConfirmationRecord[]> {
  const map = new Map<string, OfferConfirmationRecord>();

  // 1. Try Cloudflare R2 master index
  const { accountId, apiToken, bucket } = getR2Config();
  if (accountId && apiToken && bucket) {
    try {
      const indexKey = "settings/confirmations_index.json";
      const indexEndpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucket}/objects/${encodeURIComponent(indexKey)}`;
      const res = await fetch(indexEndpoint, {
        method: "GET",
        headers: { Authorization: `Bearer ${apiToken}` },
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as OfferConfirmationRecord[];
        if (Array.isArray(data)) {
          for (const item of data) {
            if (item?.confirmation_reference) {
              map.set(item.confirmation_reference, item);
            }
          }
        }
      }
    } catch (err) {
      console.warn("[Confirmations] R2 fetch notice:", (err as Error).message);
    }
  }

  // 2. Try Supabase REST (non-blocking if table not yet created)
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/offer_confirmations?select=*&order=id.desc`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          "Cache-Control": "no-cache",
        },
        cache: "no-store",
      }
    );
    if (res.ok) {
      const rows = (await res.json()) as OfferConfirmationRecord[];
      if (Array.isArray(rows)) {
        for (const r of rows) {
          if (r?.confirmation_reference && !map.has(r.confirmation_reference)) {
            map.set(r.confirmation_reference, r);
          }
        }
      }
    }
  } catch {}

  // 3. Fallback: local SQLite
  try {
    const localRows = await dbQuery<{
      id: number;
      confirmation_reference: string;
      application_reference: string | null;
      full_name: string;
      email: string;
      phone: string;
      role_title: string | null;
      accommodation_required?: string | null;
      accepted: number;
      confirmed_at: string;
    }>("SELECT * FROM offer_confirmations ORDER BY id DESC");
    for (const r of localRows) {
      if (!map.has(r.confirmation_reference)) {
        map.set(r.confirmation_reference, {
          ...r,
          accommodation_required: r.accommodation_required === "Yes" ? "Yes" : "No",
          accepted: Boolean(r.accepted),
        });
      }
    }
  } catch {}

  const list = Array.from(map.values());
  list.sort((a, b) => new Date(b.confirmed_at || 0).getTime() - new Date(a.confirmed_at || 0).getTime());
  return list;
}

export async function saveOfferConfirmation(
  record: OfferConfirmationRecord
): Promise<void> {
  // 1. Save to local SQLite
  try {
    await dbExecute(
      `INSERT INTO offer_confirmations (
        confirmation_reference, application_reference, full_name, email, phone, role_title, accommodation_required, accepted, confirmed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.confirmation_reference,
        record.application_reference,
        record.full_name,
        record.email,
        record.phone,
        record.role_title,
        record.accommodation_required || "No",
        record.accepted ? 1 : 0,
        record.confirmed_at,
      ]
    );
  } catch (err) {
    console.warn("[Confirmations] SQLite insert warning:", (err as Error).message);
  }

  // 2. Save to Cloudflare R2 (individual object + master index)
  const { accountId, apiToken, bucket } = getR2Config();
  if (accountId && apiToken && bucket) {
    try {
      const key = `confirmations/${record.confirmation_reference}.json`;
      const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucket}/objects/${encodeURIComponent(key)}`;
      const payload = JSON.stringify(record);
      await fetch(endpoint, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload).toString(),
        },
        body: payload,
      });

      const indexKey = "settings/confirmations_index.json";
      const indexEndpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucket}/objects/${encodeURIComponent(indexKey)}`;
      let list: OfferConfirmationRecord[] = [];
      const indexRes = await fetch(indexEndpoint, {
        method: "GET",
        headers: { Authorization: `Bearer ${apiToken}` },
        cache: "no-store",
      });
      if (indexRes.ok) {
        const existing = (await indexRes.json()) as OfferConfirmationRecord[];
        if (Array.isArray(existing)) list = existing;
      }
      list = [
        record,
        ...list.filter((c) => c.confirmation_reference !== record.confirmation_reference),
      ];
      const indexPayload = JSON.stringify(list);
      await fetch(indexEndpoint, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(indexPayload).toString(),
        },
        body: indexPayload,
      });
    } catch (err) {
      console.warn("[Confirmations] R2 save warning:", (err as Error).message);
    }
  }

  // 3. Save to Supabase (if table exists)
  try {
    await supabaseAdmin.from("offer_confirmations").insert([
      {
        confirmation_reference: record.confirmation_reference,
        application_reference: record.application_reference,
        full_name: record.full_name,
        email: record.email,
        phone: record.phone,
        role_title: record.role_title,
        accommodation_required: record.accommodation_required || "No",
        accepted: record.accepted,
        confirmed_at: record.confirmed_at,
      },
    ]);
  } catch {}
}
