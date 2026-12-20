// GET /api/youtube
// Tells the website whether the church's YouTube channel is live right now,
// and lists the latest uploads, so the Watch section always stays current.
// No API key needed: it reads the channel's public /live page and RSS feed.

const CHANNEL = 'UC4GcZKwvDHW3sz9p_P--r7w';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

async function getLive() {
  try {
    const res = await fetch(`https://www.youtube.com/channel/${CHANNEL}/live`, {
      headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
    });
    const html = await res.text();
    // When the channel is broadcasting, /live resolves to the stream's watch page.
    const canon = (html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/) || [])[1];
    if (!canon) return { live: false };
    const live = html.includes('"isLive":true') && !html.includes('"isUpcoming":true');
    const upcoming = html.includes('"isUpcoming":true');
    return { live, upcoming, id: canon };
  } catch {
    return { live: false, error: true };
  }
}

async function getLatest() {
  try {
    const xml = await (await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL}`, { headers: { 'User-Agent': UA } })).text();
    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m => m[1]);
    const decode = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    return entries.map(e => ({
      id: (e.match(/<yt:videoId>([^<]+)</) || [])[1],
      title: decode((e.match(/<title>([^<]+)</) || [])[1] || ''),
      published: (e.match(/<published>([^<]+)</) || [])[1],
      short: /<link rel="alternate" href="[^"]*\/shorts\//.test(e),
    })).filter(v => v.id && !v.short).slice(0, 8);
  } catch {
    return [];
  }
}

async function diagnose() {
  const res = await fetch(`https://www.youtube.com/channel/${CHANNEL}/live`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' }, redirect: 'manual',
  });
  const html = res.status < 300 ? await res.text() : '';
  return {
    status: res.status, location: res.headers.get('location'), length: html.length,
    title: (html.match(/<title>([^<]*)</) || [])[1],
    canonical: (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1],
    isLive: html.includes('"isLive":true'), consent: /consent\.youtube|before you continue/i.test(html),
    botCheck: /not a bot|unusual traffic/i.test(html),
  };
}

export default async (req) => {
  if (new URL(req.url).searchParams.has('diag')) {
    return Response.json(await diagnose(), { headers: { 'Cache-Control': 'no-store' } });
  }
  const [live, latest] = await Promise.all([getLive(), getLatest()]);
  return new Response(JSON.stringify({ ...live, latest, checked: new Date().toISOString() }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      // Browsers re-check every minute; Netlify's CDN shares one answer for 60s.
      'Cache-Control': 'public, max-age=60',
      'Netlify-CDN-Cache-Control': 'public, s-maxage=60, stale-while-revalidate=30',
    },
  });
};

export const config = { path: '/api/youtube' };
