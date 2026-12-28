import { GalleryItem } from '../types/scene';

export type CloudSyncState = 'checking' | 'cloud' | 'local';

// Once the Worker tells us D1 isn't bound yet (503), stop spamming network calls this session.
let d1Unavailable = false;

export async function fetchCloudDesigns(): Promise<{
  state: CloudSyncState;
  items: GalleryItem[];
}> {
  if (d1Unavailable) return { state: 'local', items: [] };
  try {
    const res = await fetch('/api/designs', { cache: 'no-store' });
    if (res.status === 503) {
      d1Unavailable = true;
      return { state: 'local', items: [] };
    }
    if (!res.ok) {
      return { state: 'local', items: [] };
    }
    const data = (await res.json()) as { ok?: boolean; items?: GalleryItem[] };
    if (!data.ok || !Array.isArray(data.items)) {
      return { state: 'local', items: [] };
    }
    return { state: 'cloud', items: data.items };
  } catch {
    return { state: 'local', items: [] };
  }
}

export async function upsertCloudDesign(item: GalleryItem): Promise<boolean> {
  if (d1Unavailable) return false;
  try {
    const res = await fetch(`/api/designs/${encodeURIComponent(item.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    if (res.status === 503) {
      d1Unavailable = true;
      return false;
    }
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteCloudDesign(id: string): Promise<boolean> {
  if (d1Unavailable) return false;
  try {
    const res = await fetch(`/api/designs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.status === 503) {
      d1Unavailable = true;
      return false;
    }
    return res.ok;
  } catch {
    return false;
  }
}
