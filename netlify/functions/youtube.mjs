// GET /api/youtube
// Returns the church channel's newest uploads (newest first) from YouTube's
// public RSS feed, so the Watch section always shows the latest service.
// A live broadcast appears in this feed as soon as it starts; the browser then
// asks YouTube's own player whether that newest video is live right now
// (YouTube blocks that check from servers, but not from visitors' browsers).

const CHANNEL = 'UC4GcZKwvDHW3sz9p_P--r7w';

export default async () => {
  let latest = [];
  try {
    const xml = await (await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL}`)).text();
    const decode = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    latest = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m => m[1]).map(e => ({
      id: (e.match(/<yt:videoId>([^<]+)</) || [])[1],
      title: decode((e.match(/<title>([^<]+)</) || [])[1] || ''),
      published: (e.match(/<published>([^<]+)</) || [])[1],
      short: /<link rel="alternate" href="[^"]*\/shorts\//.test(e),
    })).filter(v => v.id && !v.short).slice(0, 8);
  } catch { /* fall through with an empty list; the page keeps its built-in videos */ }
  return new Response(JSON.stringify({ latest, checked: new Date().toISOString() }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
      'Netlify-CDN-Cache-Control': 'public, s-maxage=60, stale-while-revalidate=30',
    },
  });
};

export const config = { path: '/api/youtube' };
