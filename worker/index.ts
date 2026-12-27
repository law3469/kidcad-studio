// Cloudflare Worker entry point for KidCAD Studio:
// - Serves static Vite dist/ assets via ASSETS binding
// - Exposes /api/designs CRUD backed by Cloudflare D1 (binding: DB)
// - Gracefully returns 503 if DB binding is not attached yet so frontend uses localStorage cache.

interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
  DB?: {
    prepare: (query: string) => {
      bind: (...args: unknown[]) => {
        all: <T = unknown>() => Promise<{ results: T[] }>;
        first: <T = unknown>() => Promise<T | null>;
        run: () => Promise<{ success: boolean }>;
      };
      all: <T = unknown>() => Promise<{ results: T[] }>;
      run: () => Promise<{ success: boolean }>;
    };
  };
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

async function ensureSchema(db: NonNullable<Env['DB']>) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS designs (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        thumbnail TEXT DEFAULT '',
        bed_id TEXT NOT NULL DEFAULT 'toybox_luna',
        nozzle_limit INTEGER NOT NULL DEFAULT 1,
        color_mode TEXT NOT NULL DEFAULT 'parts',
        objects_json TEXT NOT NULL,
        sketch_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      )`
    )
    .run();
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/designs')) {
      if (!env.DB) {
        return json({ ok: false, error: 'd1_not_configured' }, 503);
      }

      try {
        await ensureSchema(env.DB);

        // GET /api/designs — list all designs
        if (request.method === 'GET' && url.pathname === '/api/designs') {
          const res = await env.DB.prepare(
            `SELECT id, title, thumbnail, bed_id, nozzle_limit, color_mode, objects_json, sketch_json, updated_at, created_at
             FROM designs
             ORDER BY updated_at DESC
             LIMIT 100`
          ).all<Record<string, unknown>>();

          const items = (res.results ?? []).map((row) => ({
            id: String(row.id),
            title: String(row.title),
            thumbnail: String(row.thumbnail ?? ''),
            bedId: String(row.bed_id ?? 'toybox_luna'),
            nozzleLimit: Number(row.nozzle_limit ?? 1),
            colorMode: String(row.color_mode ?? 'parts'),
            objects: JSON.parse(String(row.objects_json ?? '[]')),
            sketch: JSON.parse(String(row.sketch_json ?? '{}')),
            savedAt: Number(row.updated_at ?? Date.now()),
          }));

          return json({ ok: true, items });
        }

        // PUT /api/designs/:id — upsert design
        if (request.method === 'PUT' && url.pathname.startsWith('/api/designs/')) {
          const id = decodeURIComponent(url.pathname.slice('/api/designs/'.length));
          if (!id) return json({ ok: false, error: 'missing_id' }, 400);
          const body = (await request.json()) as {
            title?: string;
            thumbnail?: string;
            bedId?: string;
            nozzleLimit?: number;
            colorMode?: string;
            objects?: unknown[];
            sketch?: unknown;
            savedAt?: number;
          };
          const now = Number(body.savedAt ?? Date.now());
          await env.DB.prepare(
            `INSERT INTO designs (id, title, thumbnail, bed_id, nozzle_limit, color_mode, objects_json, sketch_json, updated_at, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9)
             ON CONFLICT(id) DO UPDATE SET
               title = excluded.title,
               thumbnail = CASE WHEN excluded.thumbnail != '' THEN excluded.thumbnail ELSE designs.thumbnail END,
               bed_id = excluded.bed_id,
               nozzle_limit = excluded.nozzle_limit,
               color_mode = excluded.color_mode,
               objects_json = excluded.objects_json,
               sketch_json = excluded.sketch_json,
               updated_at = excluded.updated_at`
          )
            .bind(
              id,
              (body.title ?? 'Untitled Design').slice(0, 60),
              String(body.thumbnail ?? '').slice(0, 180000),
              body.bedId ?? 'toybox_luna',
              Number(body.nozzleLimit ?? 1),
              body.colorMode ?? 'parts',
              JSON.stringify(body.objects ?? []),
              JSON.stringify(body.sketch ?? {}),
              now
            )
            .run();

          return json({ ok: true, id, savedAt: now });
        }

        // DELETE /api/designs/:id
        if (request.method === 'DELETE' && url.pathname.startsWith('/api/designs/')) {
          const id = decodeURIComponent(url.pathname.slice('/api/designs/'.length));
          if (!id) return json({ ok: false, error: 'missing_id' }, 400);
          await env.DB.prepare('DELETE FROM designs WHERE id = ?1').bind(id).run();
          return json({ ok: true, id });
        }

        return json({ ok: false, error: 'method_not_allowed' }, 405);
      } catch (err) {
        return json({ ok: false, error: String(err) }, 500);
      }
    }

    // Serve Vite SPA static assets
    return env.ASSETS.fetch(request);
  },
};
