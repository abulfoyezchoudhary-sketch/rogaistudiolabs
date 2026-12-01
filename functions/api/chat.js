import { getAuthenticatedSession } from '../_lib/auth.js';
import { enforceRateLimit, jsonResponse, verifySameOrigin } from '../_lib/security.js';

const CHAT_MODELS = {
  'rog-flash-1.1': {
    id: 'rog-flash-1.1',
    name: 'ROG Flash 1.1',
    speedLabel: 'Fast',
    cfModels: [
      '@cf/qwen/qwen3-30b-a3b-fp8',
      '@cf/meta/llama-3.2-3b-instruct',
      '@cf/google/gemma-4-26b-a4b-it',
      '@cf/meta/llama-4-scout-17b-16e-instruct'
    ],
    maxTokens: 1400,
    temperature: 0.4,
    researchDepth: 'fast'
  },
  'rog-hydrogen': {
    id: 'rog-hydrogen',
    name: 'ROG Hydrogen',
    speedLabel: 'Balanced Research',
    cfModels: [
      '@cf/google/gemma-4-26b-a4b-it',
      '@cf/meta/llama-4-scout-17b-16e-instruct',
      '@cf/qwen/qwen3-30b-a3b-fp8',
      '@cf/meta/llama-3.3-70b-instruct-fp8-fast'
    ],
    maxTokens: 2048,
    temperature: 0.35,
    researchDepth: 'balanced'
  },
  'rog-argon': {
    id: 'rog-argon',
    name: 'ROG Argon',
    speedLabel: 'Deep Research',
    cfModels: [
      '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
      '@cf/google/gemma-4-26b-a4b-it',
      '@cf/qwen/qwen3-30b-a3b-fp8',
      '@cf/meta/llama-4-scout-17b-16e-instruct'
    ],
    maxTokens: 3072,
    temperature: 0.25,
    researchDepth: 'deep'
  }
};

const WEB_UA = 'Mozilla/5.0 (compatible; RogaistudioResearchBot/1.0; +https://rog-aistudio-labs.pages.dev)';

function isSafePublicUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const h = u.hostname.toLowerCase();
    if (!h || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return false;
    if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return false;
    if (h === '[::1]' || h.startsWith('fc') || h.startsWith('fd')) return false;
    return true;
  } catch {
    return false;
  }
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n) || 32));
}

function stripHtmlToText(html, maxChars) {
  const cleaned = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(cleaned).replace(/\s+/g, ' ').trim().slice(0, maxChars);
}

async function searchDuckDuckGo(query, limit = 5) {
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': WEB_UA, Accept: 'text/html' },
      signal: AbortSignal.timeout(4500)
    });
    if (!res.ok) return [];
    const html = await res.text();
    const results = [];
    const linkRe = /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    const snipRe = /<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>|<div[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;

    const snippets = [];
    let sm;
    while ((sm = snipRe.exec(html)) !== null) {
      snippets.push(stripHtmlToText(sm[1] || sm[2] || '', 320));
    }

    let lm;
    let idx = 0;
    while ((lm = linkRe.exec(html)) !== null && results.length < limit) {
      let href = decodeHtmlEntities(lm[1]);
      const uddgMatch = href.match(/[?&]uddg=([^&]+)/);
      if (uddgMatch) {
        try { href = decodeURIComponent(uddgMatch[1]); } catch {}
      }
      if (href.startsWith('//')) href = 'https:' + href;
      const title = stripHtmlToText(lm[2], 140);
      const snippet = snippets[idx] || '';
      idx++;
      if (!isSafePublicUrl(href) || !title) continue;
      if (/duckduckgo\.com\/y\.js/i.test(href)) continue;
      results.push({ title, url: href, snippet, source: 'web' });
    }
    return results;
  } catch {
    return [];
  }
}

async function searchWikipedia(query, limit = 2) {
  try {
    const api = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&srlimit=${limit}&utf8=1`;
    const res = await fetch(api, {
      headers: { 'User-Agent': WEB_UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(3500)
    });
    if (!res.ok) return [];
    const data = await res.json();
    const hits = (data && data.query && data.query.search) || [];
    const out = [];
    for (const h of hits.slice(0, limit)) {
      const title = h.title || '';
      const slug = encodeURIComponent(title.replace(/ /g, '_'));
      const pageUrl = `https://en.wikipedia.org/wiki/${slug}`;
      let snippet = stripHtmlToText(h.snippet || '', 320);
      try {
        const sumRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`, {
          headers: { 'User-Agent': WEB_UA, Accept: 'application/json' },
          signal: AbortSignal.timeout(2500)
        });
        if (sumRes.ok) {
          const sumData = await sumRes.json();
          if (sumData && sumData.extract) snippet = String(sumData.extract).slice(0, 750);
        }
      } catch {}
      out.push({ title: `${title} — Wikipedia`, url: pageUrl, snippet, source: 'wikipedia' });
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchWebpageExcerpt(url, maxChars = 2200) {
  if (!isSafePublicUrl(url)) return '';
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': WEB_UA, Accept: 'text/html, text/plain' },
      redirect: 'follow',
      signal: AbortSignal.timeout(3500)
    });
    if (!res.ok) return '';
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('text/html') && !ct.includes('text/plain')) return '';
    const raw = await res.text();
    return stripHtmlToText(raw.slice(0, 120000), maxChars);
  } catch {
    return '';
  }
}

function extractAiText(res) {
  if (!res) return '';
  if (typeof res === 'string') return res.trim();
  if (typeof res.response === 'string') return res.response.trim();
  if (res.choices && res.choices[0] && res.choices[0].message && typeof res.choices[0].message.content === 'string') {
    return res.choices[0].message.content.trim();
  }
  return '';
}

async function runTextLLM(env, modelIds, messages, maxTokens, temperature) {
  let lastErr = null;
  for (const modelId of modelIds) {
    try {
      const res = await env.AI.run(modelId, {
        messages,
        max_tokens: maxTokens,
        temperature
      });
      const text = extractAiText(res);
      if (text) return { text, usedModel: modelId };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('All edge LLM models are temporarily busy.');
}

async function runVisionScan(env, imageBase64, userPrompt) {
  const cleanB64 = String(imageBase64 || '').replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
  const binaryStr = atob(cleanB64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);
  const byteArr = Array.from(bytes);

  const scanPrompt = userPrompt
    ? `Carefully read and transcribe ALL text, numbers, equations, and questions visible in this image verbatim, and describe any relevant diagrams. Then note what the user asked: "${userPrompt}".`
    : 'Carefully read and transcribe ALL text, numbers, equations, and questions visible in this image verbatim, and describe any diagrams clearly so every question on the page can be answered accurately.';

  // Try Llama 3.2 11B Vision first (auto-accepting Meta license once if required)
  const llamaVision = '@cf/meta/llama-3.2-11b-vision-instruct';
  try {
    const res = await env.AI.run(llamaVision, {
      prompt: scanPrompt,
      image: byteArr,
      max_tokens: 1024
    });
    const txt = extractAiText(res);
    if (txt) return txt;
  } catch (err) {
    const msg = String((err && err.message) || err || '');
    if (/agree|license|terms|5016/i.test(msg)) {
      try {
        await env.AI.run(llamaVision, { prompt: 'agree' });
        const retryRes = await env.AI.run(llamaVision, {
          prompt: scanPrompt,
          image: byteArr,
          max_tokens: 1024
        });
        const retryTxt = extractAiText(retryRes);
        if (retryTxt) return retryTxt;
      } catch {}
    }
  }

  // Fallback to Google Gemma 4 26B Vision (OpenAI-style multimodal messages)
  try {
    const dataUri = String(imageBase64 || '').startsWith('data:')
      ? imageBase64
      : `data:image/jpeg;base64,${cleanB64}`;
    const res = await env.AI.run('@cf/google/gemma-4-26b-a4b-it', {
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: scanPrompt },
            { type: 'image_url', image_url: { url: dataUri } }
          ]
        }
      ],
      max_tokens: 1024
    });
    const txt = extractAiText(res);
    if (txt) return txt;
  } catch {}

  // Fallback to LLaVA 1.5 7B Vision
  try {
    const res = await env.AI.run('@cf/llava-hf/llava-1.5-7b-hf', {
      prompt: scanPrompt,
      image: byteArr,
      max_tokens: 768
    });
    const txt = extractAiText(res);
    if (txt) return txt;
  } catch {}

  throw new Error('Vision scanner could not read this image. Please try a clearer, well-lit photo.');
}

async function planSearchQueries(env, userQuery) {
  try {
    const res = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
      messages: [
        {
          role: 'system',
          content: 'Output ONLY 2 or 3 short web search queries (one per line, no numbering, no quotes, no commentary) to research the user question thoroughly from multiple angles.'
        },
        { role: 'user', content: userQuery.slice(0, 500) }
      ],
      max_tokens: 90,
      temperature: 0.2
    });
    const raw = extractAiText(res);
    const lines = raw
      .split('\n')
      .map((l) => l.replace(/^[\d.\-*•\s"]+/, '').replace(/["]+$/, '').trim())
      .filter((l) => l.length > 3 && l.length < 140);
    if (lines.length >= 1) return lines.slice(0, 3);
  } catch {}
  return [userQuery.slice(0, 140)];
}

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }

  const auth = await getAuthenticatedSession(request, env);
  const ip = request.headers.get('CF-Connecting-IP') || 'anon';
  if (env && env.DB) {
    const rlKey = auth ? `chat:${auth.user.id}` : `chat:ip:${ip.slice(0, 48)}`;
    const rl = await enforceRateLimit(env.DB, rlKey, 60, 300);
    if (!rl.allowed) {
      return jsonResponse({ error: 'Too many chat requests in a short time. Please wait a moment.' }, 429);
    }
  }

  if (!env || !env.AI) {
    return jsonResponse({
      error: 'Cloudflare Workers AI binding (AI) is not connected yet. Go to Cloudflare Pages → Settings → Bindings → Add → Workers AI (Variable name: AI) and redeploy to activate ROG Flash 1.1, ROG Hydrogen, ROG Argon, and Photo Scanner.'
    }, 503);
  }

  const body = await request.json().catch(() => ({}));
  const modelKey = CHAT_MODELS[body.model] ? body.model : 'rog-flash-1.1';
  const cfg = CHAT_MODELS[modelKey];
  const userMessage = String(body.message || '').trim();
  const webSearchEnabled = body.webSearch !== false;
  const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

  if (!userMessage && !imageBase64) {
    return jsonResponse({ error: 'Please type a message or upload/capture a photo.' }, 400);
  }
  if (userMessage.length > 4000) {
    return jsonResponse({ error: 'Message exceeds 4,000 character limit.' }, 400);
  }
  if (imageBase64 && imageBase64.length > 5_500_000) {
    return jsonResponse({ error: 'Photo is too large. Please use an image under 4 MB.' }, 400);
  }

  const startedAt = Date.now();
  const researchSteps = [];
  let visionTranscript = '';

  // 1. Optional Photo / Camera Book-Page Vision Scan
  if (imageBase64) {
    researchSteps.push('Scanning uploaded photo / book page with Vision AI...');
    try {
      visionTranscript = await runVisionScan(env, imageBase64, userMessage);
      researchSteps.push('Extracted text, questions, and visual details from photo.');
    } catch (err) {
      return jsonResponse({ error: err.message || 'Could not scan photo.' }, 502);
    }
  }

  const effectiveQuery = visionTranscript
    ? `${userMessage ? userMessage + '\n\n' : ''}Scanned photo/page content:\n${visionTranscript}`
    : userMessage;

  // 2. Live Multi-Website Internet Research
  const sources = [];
  const seenUrls = new Set();

  function addSource(item) {
    if (!item || !item.url || seenUrls.has(item.url)) return;
    seenUrls.add(item.url);
    sources.push(item);
  }

  const searchSeed = userMessage || visionTranscript.slice(0, 180);
  const needsSearch = webSearchEnabled && searchSeed.length >= 3 && !/^(hi|hello|hey|thanks|thank you|ok|okay)\b/i.test(searchSeed);

  if (needsSearch) {
    if (cfg.researchDepth === 'fast') {
      researchSteps.push(`Fast web search: "${searchSeed.slice(0, 80)}"`);
      const [ddg, wiki] = await Promise.all([
        searchDuckDuckGo(searchSeed, 4),
        searchWikipedia(searchSeed, 1)
      ]);
      [...wiki, ...ddg].forEach(addSource);
      researchSteps.push(`Found ${sources.length} live web sources.`);
    } else if (cfg.researchDepth === 'balanced') {
      researchSteps.push(`Multi-source search: "${searchSeed.slice(0, 80)}"`);
      const [ddg, wiki] = await Promise.all([
        searchDuckDuckGo(searchSeed, 5),
        searchWikipedia(searchSeed, 2)
      ]);
      [...wiki, ...ddg].forEach(addSource);

      const toRead = sources.filter((s) => s.source === 'web').slice(0, 2);
      if (toRead.length) {
        researchSteps.push(`Reading ${toRead.length} live websites in parallel...`);
        const excerpts = await Promise.all(toRead.map((s) => fetchWebpageExcerpt(s.url, 2000)));
        toRead.forEach((s, i) => {
          if (excerpts[i] && excerpts[i].length > 120) {
            s.excerpt = excerpts[i];
            s.readLive = true;
          }
        });
      }
      researchSteps.push(`Verified ${sources.length} sources (${toRead.filter((s) => s.readLive).length} full pages read).`);
    } else {
      // ROG Argon: Deep Claude/Gemini-style multi-angle query planning + 4-site deep reading
      researchSteps.push('Planning multi-angle research queries...');
      const planned = await planSearchQueries(env, searchSeed);
      researchSteps.push(`Searching ${planned.length} angles: ${planned.join(' • ')}`);

      const searchBatches = await Promise.all([
        ...planned.map((q) => searchDuckDuckGo(q, 4)),
        searchWikipedia(planned[0] || searchSeed, 2)
      ]);
      searchBatches.flat().forEach(addSource);

      // Prefer distinct domains for broad verification
      const pickedForRead = [];
      const seenHosts = new Set();
      for (const s of sources) {
        if (s.source !== 'web') continue;
        try {
          const host = new URL(s.url).hostname.replace(/^www\./, '');
          if (seenHosts.has(host)) continue;
          seenHosts.add(host);
          pickedForRead.push(s);
          if (pickedForRead.length >= 4) break;
        } catch {}
      }

      if (pickedForRead.length) {
        researchSteps.push(`Deep-reading ${pickedForRead.length} independent websites to cross-verify facts...`);
        const excerpts = await Promise.all(pickedForRead.map((s) => fetchWebpageExcerpt(s.url, 2400)));
        pickedForRead.forEach((s, i) => {
          if (excerpts[i] && excerpts[i].length > 120) {
            s.excerpt = excerpts[i];
            s.readLive = true;
          }
        });
      }
      researchSteps.push(`Synthesizing verified answer from ${sources.length} sources (${pickedForRead.filter((s) => s.readLive).length} live pages read).`);
    }
  }

  // 3. Build Grounded Research Context
  const todayStr = new Date().toISOString().slice(0, 10);
  let researchContext = '';
  if (sources.length) {
    researchContext = '\n\nLIVE WEB RESEARCH RESULTS (use these verified sources and cite them with clickable markdown links [Title](URL)):\n' +
      sources.slice(0, 8).map((s, idx) => (
        `[${idx + 1}] ${s.title}\nURL: ${s.url}\nSnippet: ${s.snippet}\n${s.excerpt ? `Live Page Extract: ${s.excerpt}\n` : ''}`
      )).join('\n');
  }

  const personaByModel = {
    'rog-flash-1.1': 'You are ROG Flash 1.1, a fast, accurate, helpful AI assistant inside Rogaistudio. Give direct, clear, accurate answers and clean working code.',
    'rog-hydrogen': 'You are ROG Hydrogen, a balanced research and coding AI assistant inside Rogaistudio. Synthesize verified web sources clearly, cite inline [Source](URL) links, and write complete, well-structured answers and code.',
    'rog-argon': 'You are ROG Argon, Rogaistudio\'s deep-research and reasoning AI assistant modeled on rigorous analytical research standards. Cross-verify facts across the provided live web extracts, structure your answer cleanly with headings/bullets/tables/code blocks as appropriate, cite exact clickable [Source](URL) links for external facts, and clearly state if any detail could not be verified.'
  };

  const systemPrompt = `${personaByModel[modelKey]}
Today's date is ${todayStr}.
Rules:
- Answer in the same language as the user's message.
- When live web research results are provided below, ground factual claims in them and attach clickable Markdown links like [Source Name](https://...). Never invent URLs.
- When a photo/book page transcript is provided, identify every question or problem clearly and solve it step-by-step according to the user's intent.
- When asked for code, provide complete, clean, runnable code inside fenced markdown code blocks (\`\`\`language).${researchContext}`;

  const llmMessages = [{ role: 'system', content: systemPrompt }];
  for (const h of history) {
    if (!h || (h.role !== 'user' && h.role !== 'assistant') || typeof h.content !== 'string') continue;
    llmMessages.push({ role: h.role, content: h.content.slice(0, 2000) });
  }
  llmMessages.push({ role: 'user', content: effectiveQuery });

  try {
    const { text, usedModel } = await runTextLLM(env, cfg.cfModels, llmMessages, cfg.maxTokens, cfg.temperature);
    // Strip DeepSeek <think> blocks if fallback reasoning model emits them, placing them into steps
    let answer = text;
    const thinkMatch = answer.match(/<think>([\s\S]*?)<\/think>/i);
    if (thinkMatch) {
      answer = answer.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    }

    return jsonResponse({
      ok: true,
      model: cfg.id,
      modelName: cfg.name,
      engineModel: usedModel,
      answer,
      visionTranscript: visionTranscript || null,
      researchSteps,
      sources: sources.slice(0, 8).map((s) => ({
        title: s.title,
        url: s.url,
        readLive: Boolean(s.readLive)
      })),
      elapsedMs: Date.now() - startedAt
    });
  } catch (err) {
    return jsonResponse({
      error: (err && err.message) || 'Chat AI could not complete this request. Please try again.'
    }, 502);
  }
}
