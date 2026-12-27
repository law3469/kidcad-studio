import { GalleryItem } from '../types/scene';

export type CloudSyncState = 'checking' | 'cloud' | 'local';

export async function fetchCloudDesigns(): Promise<{
  state: CloudSyncState;
  items: GalleryItem[];
}> {
  try {
    const res = await fetch('/api/designs', { cache: 'no-store' });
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
  try {
    const res = await fetch(`/api/designs/${encodeURIComponent(item.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteCloudDesign(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/designs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return res.ok;
  } catch {
    return false;
  }
}
