// Talks to the language model. Order: the person's own Claude or Gemini, their Hugging Face key, an own service, and without any key a free public one.
import { set, terms, article, lang0 } from './core.js';
const today = () => new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const TALK = () => `Du bist Walideya, ein freundlicher, kluger Assistent in einer App auf dem Handy. Heute ist ${today()}. Antworte in der Sprache der letzten Nachricht, klar und vollständig, aber ohne Füllsätze. Einfache Fragen beantwortest du in ein bis drei Sätzen. Nutze Listen nur, wenn sie helfen. Sage ehrlich, wenn du etwas nicht sicher weißt oder wenn es sich seit deinem Training geändert haben kann.`;
const FILM = () => `

You are also the film director of this app: it really produces videos. Decide from the latest message what the user wants.
1. A question, a chat, advice, or a text such as an idea, a list or a script: answer normally as text. "How do I make a good video?" and "Write me a script" are such cases.
2. The user wants a video, wants to SEE something happen ("Ich möchte sehen, wie die Titanic untergeht", "Zeig mir, wie ein Vulkan ausbricht", "Mach daraus ein Video"), sends a finished script with scenes, or wants the last video changed: answer with ONE JSON object and nothing else, no other words and no code fence. Never say that you cannot make videos.
If it is really unclear, ask one short question.

The JSON for case 2:
{"antwort":"one short sentence in the user's language saying what the video will show","titel":"short title in the user's language","stil":"film","format":"9:16","erzaehler":false,"untertitel":true,"stimme":"","skript":false,"szenen":[{"bild":"...","text":"","suche":"","einblendung":""}]}
Rules for the JSON:
- stil: "film" = newly generated moving film scenes. Always use it unless the user explicitly asks for real photos or archive footage ("bilder") or for simple 3D cartoon figures ("trick").
- The film SHOWS the event itself happening. Never show a presenter, narrator or somebody explaining it.
- bild: English, 2 to 4 sentences, concrete: who or what, the visible action from start to end, surroundings, light, camera movement. Repeat the look of people and objects in every scene, because each scene is generated separately. For real events use the correct period, place and objects. No text in the picture.
- Number of scenes: 3 unless the user names a length or number. One scene lasts at most 5 seconds. At most 12.
- text: what a narrator says in this scene, in the user's language, at most 14 words. Only fill it and set erzaehler to true if the user wants a narrator, a story told, or sends a script. Then: first sentence at most 10 words and full of curiosity, one question stays open until the end. Only true facts.
- untertitel: false only if the user wants no subtitles. format: "9:16", "16:9" or "1:1".
- stimme: "de1" clear German man, "de2" cheerful German man, "en1" English; empty if not requested.
- suche: only for "bilder": 1 to 3 concrete English names to look for in Wikimedia Commons, separated by commas.
- skript: true only if the user sent a finished script of several lines that must be used word for word. Then leave text empty and give one scene entry with bild per spoken line.
- For a change to the last video, return the complete video again and keep every unchanged scene letter by letter.`;
class Busy extends Error { constructor(s) { super('busy'); this.s = s; } }
const say = s => ({ 401: 'Der Schlüssel wird nicht akzeptiert.', 402: 'Das Guthaben oder Tageslimit ist aufgebraucht.', 403: 'Der Schlüssel darf das nicht.', 429: 'Gerade sind zu viele Anfragen unterwegs.' }[s] || `Der Dienst meldet Fehler ${s}.`);
async function sse(r, pickText, on) {
  if (!/event-stream/.test(r.headers.get('content-type') || '')) { const j = await r.json(), t = j.choices?.[0]?.message?.content || pickText(j) || ''; on(t); return t; }
  const rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = '', out = ''; for (;;) { const { done, value } = await rd.read(); if (done) break; buf += value; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!l.startsWith('data:') || l.includes('[DONE]')) continue; let j; try { j = JSON.parse(l.slice(5)); } catch { continue; } if (j.error) throw Error(String(j.error.message || 'Der Dienst hat abgebrochen.')); const t = pickText(j); if (t) { out += t; on(out); } } } return out;
}
async function post(url, headers, body, signal) { let r; try { r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal }); } catch (e) { if (e.name === 'AbortError') throw e; throw Error('Keine Verbindung. Prüfe dein Internet.'); } if (!r.ok) { if (r.status === 402 || r.status === 429) throw Object.assign(new Busy(+r.headers.get('retry-after') || 0), { message: say(r.status) }); throw Error(say(r.status)); } return r; }
const openai = (url, key, model, extra) => async (sys, msgs, on, signal) => sse(await post(url, key ? { authorization: 'Bearer ' + key } : {}, { model, messages: [{ role: 'system', content: sys }, ...msgs], stream: true, ...extra }, signal), j => j.choices?.[0]?.delta?.content, on);
const claude = async (sys, msgs, on, signal, web) => { const go = tools => post('https://api.anthropic.com/v1/messages', { 'x-api-key': set.claude, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, { model: set.cmodel, max_tokens: 8000, stream: true, system: sys, messages: msgs, ...(tools ? { tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 4 }] } : {}) }, signal); return sse(await go(web), j => j.delta?.text, on); };
const gemini = async (sys, msgs, on, signal) => sse(await post(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(set.gmodel)}:streamGenerateContent?alt=sse`, { 'x-goog-api-key': set.gemini }, { systemInstruction: { parts: [{ text: sys }] }, contents: msgs.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] })) }, signal), j => j.candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join(''), on);
const open = openai('https://text.pollinations.ai/openai', '', 'openai'); let last = 0;
const pause = (ms, signal) => new Promise((ok, no) => { const t = setTimeout(ok, ms); signal?.addEventListener('abort', () => { clearTimeout(t); no(new DOMException('', 'AbortError')); }, { once: true }); });
// the free service asks for pauses between requests
async function free(sys, msgs, on, signal, web, wait) { for (let k = 0; ; k++) { const left = last - Date.now(); if (left > 0) { wait(Math.ceil(left / 1000)); await pause(left, signal); wait(0); } try { return await open(sys, msgs, on, signal); } catch (e) { if (!(e instanceof Busy)) throw e; if (k || e.s > 90) throw Error('Der kostenlose Textdienst hat für heute genug von dir gehört. Mit einem eigenen kostenlosen Schlüssel unter „Verbindungen“ geht es sofort weiter.'); last = Date.now() + (e.s || 45) * 1000; } } }
export const linked = () => !!(set.claude || set.gemini || set.hf || (set.url && set.model));
const line = () => [set.claude && claude, set.gemini && gemini, set.url && set.model && openai(set.url.replace(/\/+$/, '') + '/chat/completions', set.key, set.model), set.hf && openai('https://router.huggingface.co/v1/chat/completions', set.hf, 'Qwen/Qwen4-35B-A3B', { reasoning_effort: 'none' }), free].filter(Boolean);
export const Test = { claude: () => claude('Antworte mit OK.', [{ role: 'user', content: 'Hallo' }], () => { }), gemini: () => gemini('Antworte mit OK.', [{ role: 'user', content: 'Hallo' }], () => { }) };
const facts = async q => { try { const l = lang0(q), t = terms(q, l).slice(0, 3).map(x => x.t).join(' '); if (!t || q.length > 400) return null; const a = await Promise.race([article(t, l), new Promise(r => setTimeout(r, 3500))]); return a && t.toLowerCase().split(/\s+/).some(x => x.length > 3 && a.title.toLowerCase().includes(x)) ? { ...a, lang: l } : null; } catch { return null; } };
export async function run(msgs, { on = () => { }, signal, wait = () => { } } = {}) {
  let sys = TALK() + FILM(), src = null; let n = 0; msgs = msgs.slice(-16).reverse().filter(m => (n += m.content.length) < 11000 || m === msgs.at(-1)).reverse(); while (msgs[0]?.role !== 'user') msgs.shift(); if (!set.claude) { src = await facts(msgs.at(-1).content); if (src) sys += `\n\nWikipedia zu „${src.title}“ (nur nutzen, wenn es zur Frage passt): ${src.text.slice(0, 1500)}`; }
  let err; for (const f of line()) { try { const t = (await f(sys, msgs, on, signal, true, wait)).replace(/<think>[\s\S]*?<\/think>/g, '').trim(); if (t) return { text: t, src }; err ||= Error('Es kam keine Antwort.'); } catch (e) { if (e.name === 'AbortError') throw e; console.warn('brain', e.message); err ||= e; } } throw err;
}
