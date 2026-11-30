// チャンネルの動画リストとサムネイルを取得して、data/videos.json と thumbs/ に書き出す。
// 使い方:  YT_API_KEY=xxxx node scripts/fetch-videos.mjs
import { mkdir, writeFile } from 'node:fs/promises';

const HANDLE = '@user-raiju';   // 対象チャンネル
const YEAR = 2026;              // 対象の年（日本時間）
const MIN_SECONDS = 181;          // これより短い動画を除く（ショートを外したいなら 61 や 181 に）

const KEY = process.env.YT_API_KEY;
if (!KEY) { console.error('YT_API_KEY が設定されていません'); process.exit(1); }

const API = 'https://www.googleapis.com/youtube/v3/';
async function api(path, params) {
  const url = API + path + '?' + new URLSearchParams({ ...params, key: KEY });
  const res = await fetch(url);
  if (!res.ok) throw new Error(path + ' ' + res.status + ' ' + (await res.text()).slice(0, 300));
  return res.json();
}
const jstDate = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(0, 10);
const parseDur = (s) => {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s || '');
  return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0;
};
async function download(url, file) {
  try {
    const res = await fetch(url);
    if (!res.ok) return false;
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
    return true;
  } catch { return false; }
}

// 1) チャンネル情報
const ch = await api('channels', { part: 'snippet,contentDetails', forHandle: HANDLE });
if (!ch.items?.length) throw new Error('チャンネルが見つかりません: ' + HANDLE);
const channel = ch.items[0];
const uploads = channel.contentDetails.relatedPlaylists.uploads;

// 2) アップロード動画の一覧（新しい順。対象年より古いページに入ったら止める）
let videos = [];
let pageToken = '';
do {
  const page = await api('playlistItems', { part: 'snippet,contentDetails', playlistId: uploads, maxResults: 50, ...(pageToken && { pageToken }) });
  let anyRecent = false;
  for (const it of page.items) {
    const published = it.contentDetails.videoPublishedAt;
    if (!published) continue; // 非公開・削除済み
    const date = jstDate(published);
    const y = Number(date.slice(0, 4));
    if (y >= YEAR) anyRecent = true;
    if (y === YEAR) videos.push({ id: it.contentDetails.videoId, title: it.snippet.title, date, month: Number(date.slice(5, 7)) });
  }
  pageToken = anyRecent ? page.nextPageToken : '';
} while (pageToken);

// 3) 動画の長さ
for (let i = 0; i < videos.length; i += 50) {
  const batch = videos.slice(i, i + 50);
  const res = await api('videos', { part: 'contentDetails', id: batch.map((v) => v.id).join(','), maxResults: 50 });
  const map = new Map(res.items.map((x) => [x.id, parseDur(x.contentDetails.duration)]));
  batch.forEach((v) => { v.duration = map.get(v.id) || 0; });
}
videos = videos.filter((v) => v.duration >= MIN_SECONDS).sort((a, b) => (a.date < b.date ? 1 : -1));

// 4) サムネイルを自分のサイト内に保存（同じ場所から読むので速く、画像生成でも問題が出ない）
await mkdir('thumbs', { recursive: true });
await mkdir('data', { recursive: true });
for (let i = 0; i < videos.length; i += 8) {
  await Promise.all(videos.slice(i, i + 8).map((v) => download('https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg', 'thumbs/' + v.id + '.jpg')));
}
const iconUrl = channel.snippet.thumbnails?.medium?.url || channel.snippet.thumbnails?.default?.url;
const hasIcon = iconUrl ? await download(iconUrl, 'thumbs/_channel.jpg') : false;

await writeFile('data/videos.json', JSON.stringify({
  channel: { title: channel.snippet.title, handle: HANDLE, icon: hasIcon ? 'thumbs/_channel.jpg' : '' },
  updatedAt: new Date().toISOString(),
  videos
}));
console.log(channel.snippet.title + ': ' + YEAR + '年の動画 ' + videos.length + '本を書き出しました');
