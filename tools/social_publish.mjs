#!/usr/bin/env node
/* Solus official-API social publisher — dry-run by default, owner-gated.
 *
 * Reads assets/launch/launch-kit.json (single source for channel copy, UTM
 * links, and carousel assets). It NEVER reads tokens from files or arguments;
 * credentials come only from environment variables when --publish is used:
 *
 *   X (API v2, OAuth 1.0a user context):
 *     X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_TOKEN_SECRET
 *   LinkedIn (/rest/posts):
 *     LINKEDIN_ACCESS_TOKEN, LINKEDIN_AUTHOR_URN  (optional LINKEDIN_VERSION)
 *   Instagram Graph API (Business/Creator account, JPEG carousel):
 *     INSTAGRAM_USER_ID, META_ACCESS_TOKEN  (optional META_GRAPH_VERSION)
 *
 * Usage:
 *   node tools/social_publish.mjs --list
 *   node tools/social_publish.mjs --slot day0-linkedin               # dry-run
 *   node tools/social_publish.mjs --channel x                        # dry-run
 *   node tools/social_publish.mjs --slot day0-linkedin --publish --confirm "PUBLISH day0-linkedin"
 *   node tools/social_publish.mjs --from-schedule                    # gated daily check
 *
 * No post is made without --publish AND the exact --confirm token AND the
 * provider's environment secrets. The GitHub workflow adds an environment
 * approval gate ("social") and keeps all secrets in environment variables.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEFAULT_KIT_PATH = path.join(ROOT, 'assets', 'launch', 'launch-kit.json');
const MAX_TEXT = 3000;
const X_LIMIT = 280;

const REQUIRED_ENV = {
  x: ['X_API_KEY', 'X_API_SECRET', 'X_ACCESS_TOKEN', 'X_ACCESS_TOKEN_SECRET'],
  linkedin: ['LINKEDIN_ACCESS_TOKEN', 'LINKEDIN_AUTHOR_URN'],
  instagram: ['INSTAGRAM_USER_ID', 'META_ACCESS_TOKEN'],
};

export function loadLaunchKit(kitPath = DEFAULT_KIT_PATH) {
  const raw = fs.readFileSync(kitPath, 'utf8');
  const kit = JSON.parse(raw);
  validateKit(kit);
  return kit;
}

export function validateKit(kit) {
  if (!kit || kit.schema !== 'solus.launch_kit/1') throw new Error('Unsupported or missing launch kit schema.');
  if (!/^https:\/\//.test(kit.liveUrl || '')) throw new Error('Launch kit liveUrl must be HTTPS.');
  if (!kit.creator) throw new Error('Launch kit missing creator.');
  if (!Array.isArray(kit.channels) || !kit.channels.length) throw new Error('Launch kit has no channels.');
  const slots = new Set();
  for (const c of kit.channels) {
    if (!c.id || !c.slot || !c.name || !c.provider) throw new Error('Channel missing id/slot/name/provider.');
    if (slots.has(c.slot)) throw new Error(`Duplicate launch slot: ${c.slot}`);
    slots.add(c.slot);
    if (!['x', 'linkedin', 'instagram', 'manual'].includes(c.provider)) throw new Error(`Unknown provider for ${c.id}: ${c.provider}`);
    if (c.provider === 'x') {
      if (!Array.isArray(c.tweets) || !c.tweets.length) throw new Error('X channel needs tweets[].');
      for (const [i, tweet] of c.tweets.entries()) {
        const weight = xWeightedLength(tweet);
        if (weight > X_LIMIT) throw new Error(`X tweet ${i + 1} is ${weight} weighted characters (limit ${X_LIMIT}).`);
      }
    } else if (c.provider !== 'manual') {
      if (!c.text || !c.text.trim()) throw new Error(`${c.id} channel needs text.`);
      if (c.provider === 'linkedin' && c.text.length > MAX_TEXT) throw new Error(`LinkedIn text is ${c.text.length} characters (limit ${MAX_TEXT}).`);
      if (c.provider === 'instagram') {
        if (c.text.length > 2200) throw new Error(`Instagram caption is ${c.text.length} characters (limit 2200).`);
        const assets = c.assets || [];
        if (assets.length < 1 || assets.length > 10) throw new Error('Instagram needs 1–10 carousel assets.');
        if (assets.some((p) => !/\.(jpe?g)$/i.test(p))) throw new Error('Instagram Graph API image assets must be JPEG.');
      }
    }
  }
  return true;
}

export function xWeightedLength(text) {
  const urls = /https?:\/\/\S+/g;
  let count = 0;
  let last = 0;
  for (const m of String(text).matchAll(urls)) {
    count += [...String(text).slice(last, m.index)].length + 23;
    last = m.index + m[0].length;
  }
  count += [...String(text).slice(last)].length;
  return count;
}

export function resolveChannel(kit, { slot, channel } = {}) {
  if (slot) {
    const hit = kit.channels.find((c) => c.slot === slot);
    if (!hit) throw new Error(`Unknown slot "${slot}". Use --list to see slots.`);
    return hit;
  }
  if (channel) {
    const hit = kit.channels.find((c) => c.id === channel);
    if (!hit) throw new Error(`Unknown channel "${channel}". Use --list to see channels.`);
    return hit;
  }
  throw new Error('Specify --slot <slot> or --channel <channel>. Use --list to see choices.');
}

function pct(value) {
  return encodeURIComponent(String(value)).replace(/[!'()*]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);
}

export function oauth1Header({ url, method = 'POST', env, nonce, timestamp }) {
  const params = {
    oauth_consumer_key: env.X_API_KEY,
    oauth_nonce: nonce || crypto.randomBytes(16).toString('hex'),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: String(timestamp ?? Math.floor(Date.now() / 1000)),
    oauth_token: env.X_ACCESS_TOKEN,
    oauth_version: '1.0',
  };
  const normalized = Object.keys(params).sort().map((k) => `${pct(k)}=${pct(params[k])}`).join('&');
  const base = `${method.toUpperCase()}&${pct(url)}&${pct(normalized)}`;
  const signingKey = `${pct(env.X_API_SECRET || '')}&${pct(env.X_ACCESS_TOKEN_SECRET || '')}`;
  const signature = crypto.createHmac('sha1', signingKey).update(base).digest('base64');
  const signed = { ...params, oauth_signature: signature };
  return 'OAuth ' + Object.keys(signed).sort().map((k) => `${pct(k)}="${pct(signed[k])}"`).join(', ');
}

function missingSecrets(provider, env) {
  return (REQUIRED_ENV[provider] || []).filter((name) => !env?.[name]);
}

function assetUrl(kit, assetPath) {
  return new URL(assetPath, kit.liveUrl).href;
}

function assertAsset(kit, assetPath) {
  const abs = path.resolve(ROOT, assetPath);
  if (!abs.startsWith(ROOT + path.sep) || !fs.existsSync(abs)) throw new Error(`Launch asset missing on disk: ${assetPath}`);
  if (!/^https:\/\//.test(kit.liveUrl) || !/\.(jpe?g|png|svg)$/i.test(assetPath)) throw new Error(`Invalid public asset path: ${assetPath}`);
  return { path: assetPath, url: assetUrl(kit, assetPath), bytes: fs.statSync(abs).size };
}

/* Build a sanitized request plan. No secret values are read or embedded here. */
export function buildPlan(kit, channel) {
  const base = { channel: channel.id, slot: channel.slot, provider: channel.provider, name: channel.name, suggestedFor: channel.suggestedFor || null };
  if (channel.provider === 'manual') {
    return {
      ...base,
      manual: true,
      requirements: [],
      steps: [],
      summary: `Manual-only channel (${channel.name}). Copy the ready-to-post text from #/share in the live site; no API call exists.`,
      copy: Array.isArray(channel.tweets) ? channel.tweets.join('\n\n') : channel.text,
      link: channel.link,
    };
  }
  if (channel.provider === 'x') {
    const steps = channel.tweets.map((tweet, i) => ({
      method: 'POST',
      url: 'https://api.x.com/2/tweets',
      headers: { 'Content-Type': 'application/json', Authorization: 'OAuth 1.0a (X_API_* / X_ACCESS_TOKEN* env)' },
      body: i === 0 ? { text: tweet } : { text: tweet, reply: { in_reply_to_tweet_id: '<previous tweet id>' } },
      note: `Thread post ${i + 1}/${channel.tweets.length} (${xWeightedLength(tweet)} weighted chars)`,
    }));
    return { ...base, requirements: REQUIRED_ENV.x, steps, summary: `X API v2 thread with ${channel.tweets.length} posts.` };
  }
  if (channel.provider === 'linkedin') {
    return {
      ...base,
      requirements: [...REQUIRED_ENV.linkedin, 'LINKEDIN_VERSION (optional, default 202601)'],
      steps: [{
        method: 'POST',
        url: 'https://api.linkedin.com/rest/posts',
        headers: {
          Authorization: 'Bearer (LINKEDIN_ACCESS_TOKEN env)',
          'Content-Type': 'application/json',
          'LinkedIn-Version': 'env.LINKEDIN_VERSION or 202601',
          'X-Restli-Protocol-Version': '2.0.0',
        },
        body: {
          author: '<LINKEDIN_AUTHOR_URN env, e.g. urn:li:person:...>',
          commentary: channel.text,
          visibility: 'PUBLIC',
          distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
          lifecycleState: 'PUBLISHED',
          isReshareDisabledByAuthor: false,
        },
        note: `LinkedIn post (${channel.text.length} chars)`,
      }],
      summary: 'LinkedIn versioned /rest/posts call.',
    };
  }
  if (channel.provider === 'instagram') {
    const assets = (channel.assets || channel.carousel?.map((x) => x.asset) || []).map((p) => assertAsset(kit, p));
    const version = 'env.META_GRAPH_VERSION or v21.0';
    const user = '<INSTAGRAM_USER_ID env>';
    const isCarousel = assets.length > 1;
    const steps = [];
    if (isCarousel) {
      for (const asset of assets) {
        steps.push({
          method: 'POST',
          url: `https://graph.facebook.com/${version}/${user}/media`,
          headers: { Authorization: 'Bearer (META_ACCESS_TOKEN env)', 'Content-Type': 'application/x-www-form-urlencoded' },
          body: { image_url: asset.url, is_carousel_item: 'true' },
          note: `Create carousel item container (${asset.path})`,
        });
      }
      steps.push({
        method: 'POST',
        url: `https://graph.facebook.com/${version}/${user}/media`,
        headers: { Authorization: 'Bearer (META_ACCESS_TOKEN env)', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: { media_type: 'CAROUSEL', children: '<comma-separated item container ids>', caption: channel.text },
        note: `Create carousel container with ${assets.length} images`,
      });
    } else {
      steps.push({
        method: 'POST',
        url: `https://graph.facebook.com/${version}/${user}/media`,
        headers: { Authorization: 'Bearer (META_ACCESS_TOKEN env)', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: { image_url: assets[0].url, caption: channel.text },
        note: `Create single-image container (${assets[0].path})`,
      });
    }
    steps.push({
      method: 'POST',
      url: `https://graph.facebook.com/${version}/${user}/media_publish`,
      headers: { Authorization: 'Bearer (META_ACCESS_TOKEN env)', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: { creation_id: isCarousel ? '<carousel container id>' : '<image container id>' },
      note: 'Publish the container',
    });
    return { ...base, requirements: [...REQUIRED_ENV.instagram, 'META_GRAPH_VERSION (optional, default v21.0)'], steps, summary: `Instagram Graph API ${isCarousel ? `${assets.length}-image carousel` : 'single-image post'}; requires public JPEG URLs.` };
  }
  throw new Error(`Unsupported provider: ${channel.provider}`);
}

export function describePlan(plan) {
  const lines = [];
  lines.push(`Channel: ${plan.name} [${plan.channel}] · slot ${plan.slot} · provider ${plan.provider}`);
  if (plan.suggestedFor) lines.push(`Suggested time: ${plan.suggestedFor}`);
  lines.push(plan.summary);
  if (plan.manual) {
    lines.push('Action: manual copy-paste only. No network request is possible.');
    if (plan.link) lines.push(`Tracked link: ${plan.link}`);
    return lines.join('\n');
  }
  lines.push(`Required env: ${plan.requirements.join(', ') || '(none)'}`);
  plan.steps.forEach((step, i) => {
    lines.push(`\nStep ${i + 1}/${plan.steps.length} — ${step.note}`);
    lines.push(`${step.method} ${step.url}`);
    for (const [k, v] of Object.entries(step.headers || {})) lines.push(`  ${k}: ${v}`);
    const body = typeof step.body === 'string' ? step.body : JSON.stringify(step.body, null, 2);
    lines.push(`  Body: ${body.replace(/\n/g, '\n  ')}`);
  });
  return lines.join('\n');
}

async function readResponse(res) {
  const text = await res.text();
  try { return { text, json: JSON.parse(text) }; } catch { return { text, json: null }; }
}

async function requestJson(fetchImpl, url, options) {
  const res = await fetchImpl(url, options);
  const parsed = await readResponse(res);
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status} from ${new URL(url).host}: ${String(parsed.text || '').slice(0, 300)}`);
    err.status = res.status;
    err.body = parsed.json || parsed.text;
    throw err;
  }
  return { res, ...parsed };
}

function setFormBody(params) {
  return new URLSearchParams(params).toString();
}

/* Execute a plan. Requires an explicit confirm token and real env secrets. */
export async function publishChannel(kit, channel, { env = process.env, fetchImpl = globalThis.fetch, confirm = '', now = new Date(), nonce, timestamp } = {}) {
  const expected = `PUBLISH ${channel.slot}`;
  if (confirm !== expected) throw new Error(`Publish gate refused: pass --publish --confirm "${expected}".`);
  if (channel.provider === 'manual') throw new Error(`Channel ${channel.id} is manual-only; no API publish exists.`);
  const missing = missingSecrets(channel.provider, env);
  if (missing.length) throw new Error(`Missing required environment secrets for ${channel.provider}: ${missing.join(', ')}`);
  if (typeof fetchImpl !== 'function') throw new Error('No fetch implementation available.');

  if (channel.provider === 'x') {
    const ids = [];
    let replyTo = null;
    for (const tweet of channel.tweets) {
      const url = 'https://api.x.com/2/tweets';
      const payload = replyTo ? { text: tweet, reply: { in_reply_to_tweet_id: replyTo } } : { text: tweet };
      const auth = oauth1Header({ url, method: 'POST', env, nonce, timestamp });
      const out = await requestJson(fetchImpl, url, {
        method: 'POST',
        headers: { Authorization: auth, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const id = out.json?.data?.id;
      if (!id) throw new Error(`X response did not include data.id after ${ids.length} posted tweet(s).`);
      ids.push(String(id));
      replyTo = String(id);
    }
    return { ok: true, provider: 'x', ids, count: ids.length };
  }

  if (channel.provider === 'linkedin') {
    const author = String(env.LINKEDIN_AUTHOR_URN || '');
    if (!/^urn:li:(person|organization):/.test(author)) throw new Error('LINKEDIN_AUTHOR_URN must start with urn:li:person: or urn:li:organization:.');
    const version = String(env.LINKEDIN_VERSION || '202601');
    const url = 'https://api.linkedin.com/rest/posts';
    const out = await requestJson(fetchImpl, url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.LINKEDIN_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        'LinkedIn-Version': version,
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify({
        author,
        commentary: channel.text,
        visibility: 'PUBLIC',
        distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
        lifecycleState: 'PUBLISHED',
        isReshareDisabledByAuthor: false,
      }),
    });
    return { ok: true, provider: 'linkedin', id: out.res.headers.get('x-restli-id') || null, status: out.res.status };
  }

  if (channel.provider === 'instagram') {
    const assets = (channel.assets || []).map((p) => assertAsset(kit, p));
    const version = String(env.META_GRAPH_VERSION || 'v21.0');
    const baseUrl = `https://graph.facebook.com/${version}/${encodeURIComponent(env.INSTAGRAM_USER_ID)}`;
    const headers = { Authorization: `Bearer ${env.META_ACCESS_TOKEN}`, 'Content-Type': 'application/x-www-form-urlencoded' };
    const postForm = async (url, params) => {
      const out = await requestJson(fetchImpl, url, { method: 'POST', headers, body: setFormBody(params) });
      const id = out.json?.id;
      if (!id) throw new Error(`Instagram response did not include an id (${url}).`);
      return String(id);
    };
    const isCarousel = assets.length > 1;
    let creationId;
    if (isCarousel) {
      const children = [];
      for (const asset of assets) {
        children.push(await postForm(`${baseUrl}/media`, { image_url: asset.url, is_carousel_item: 'true' }));
      }
      creationId = await postForm(`${baseUrl}/media`, { media_type: 'CAROUSEL', children: children.join(','), caption: channel.text });
    } else {
      creationId = await postForm(`${baseUrl}/media`, { image_url: assets[0].url, caption: channel.text });
    }
    const publishedId = await postForm(`${baseUrl}/media_publish`, { creation_id: creationId });
    return { ok: true, provider: 'instagram', id: publishedId, creationId, count: assets.length };
  }

  throw new Error(`Unsupported provider: ${channel.provider}`);
}

function localDateUtc(date) {
  return date.toISOString().slice(0, 10);
}

export function scheduleDecision(kit, env, now = new Date()) {
  const enabled = String(env.SOLUS_SOCIAL_SCHEDULER_ENABLED || '').toLowerCase() === 'true';
  const slot = String(env.SOLUS_SOCIAL_SLOT || '').trim();
  const confirm = String(env.SOLUS_SOCIAL_CONFIRM || '').trim();
  if (!enabled) return { publish: false, reason: 'SOLUS_SOCIAL_SCHEDULER_ENABLED is not "true" (scheduler disabled; dry-run only).', slot };
  if (!slot) return { publish: false, reason: 'SOLUS_SOCIAL_SLOT is not set (no slot selected; dry-run only).', slot };
  const channel = kit.channels.find((c) => c.slot === slot);
  if (!channel) return { publish: false, reason: `Unknown SOLUS_SOCIAL_SLOT "${slot}".`, slot };
  if (channel.provider === 'manual') {
    return { publish: false, reason: `Slot ${slot} is manual-only (${channel.name}); the scheduler never posts manual channels.`, slot, channel };
  }
  if (!channel.suggestedFor) return { publish: false, reason: `Slot ${slot} has no suggestedFor timestamp.`, slot, channel };
  if (localDateUtc(new Date(channel.suggestedFor)) !== localDateUtc(now)) {
    return { publish: false, reason: `Slot ${slot} is not due today (${localDateUtc(now)} UTC); suggested ${channel.suggestedFor}.`, slot, channel };
  }
  if (confirm !== `PUBLISH ${slot}`) {
    return { publish: false, reason: `SOLUS_SOCIAL_CONFIRM must exactly equal "PUBLISH ${slot}".`, slot, channel };
  }
  return { publish: true, reason: 'Scheduler enabled, slot due today, and confirmation matches.', slot, channel };
}

function parseArgs(argv) {
  const args = { publish: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--publish') args.publish = true;
    else if (a === '--list') args.list = true;
    else if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--from-schedule') args.fromSchedule = true;
    else if (a === '--slot') args.slot = argv[++i];
    else if (a === '--channel') args.channel = argv[++i];
    else if (a === '--confirm') args.confirm = argv[++i];
    else if (a === '--kit') args.kit = argv[++i];
    else throw new Error(`Unknown argument: ${a}`);
  }
  return args;
}

function usage() {
  return [
    'Solus launch publisher (dry-run by default)',
    '  node tools/social_publish.mjs --list',
    '  node tools/social_publish.mjs --slot <slot> [--publish --confirm "PUBLISH <slot>"]',
    '  node tools/social_publish.mjs --channel <id> [--publish --confirm "PUBLISH <slot>"]',
    '  node tools/social_publish.mjs --from-schedule',
    '',
    'Secrets are read only from environment variables. Never pass tokens as arguments.',
  ].join('\n');
}

export async function runCli(argv = process.argv.slice(2), { env = process.env, fetchImpl = globalThis.fetch, now = new Date(), out = console.log } = {}) {
  const args = parseArgs(argv);
  if (args.help) { out(usage()); return { ok: true, help: true }; }
  const kit = loadLaunchKit(args.kit ? path.resolve(args.kit) : DEFAULT_KIT_PATH);
  if (args.list) {
    for (const c of kit.channels) out(`${c.slot.padEnd(18)} ${c.provider.padEnd(10)} ${c.suggestedFor || '-'}  ${c.name}`);
    return { ok: true, list: true };
  }

  let channel;
  let publish = !!args.publish;
  let confirm = args.confirm || '';
  let scheduleReason = null;
  if (args.fromSchedule) {
    const decision = scheduleDecision(kit, env, now);
    scheduleReason = decision.reason;
    channel = decision.channel || (decision.slot ? kit.channels.find((c) => c.slot === decision.slot) : null);
    if (!channel) {
      out(`Scheduled run: ${decision.reason}`);
      out('DRY RUN — no network request was made.');
      return { ok: true, dryRun: true, scheduled: true, reason: decision.reason };
    }
    publish = decision.publish;
    confirm = env.SOLUS_SOCIAL_CONFIRM || '';
    out(`Scheduled run: ${decision.reason}`);
  } else {
    channel = resolveChannel(kit, args);
  }

  const plan = buildPlan(kit, channel);
  out(describePlan(plan));
  const missing = plan.requirements.filter((r) => !r.includes('(optional') && !env?.[r]);
  if (missing.length) out(`\nMissing env secrets (required only to publish): ${missing.join(', ')}`);

  if (!publish) {
    out('\nDRY RUN — no network request was made. Add --publish --confirm "PUBLISH ' + channel.slot + '" after setting secrets and owner approval.');
    return { ok: true, dryRun: true, plan, channel };
  }
  if (plan.manual) throw new Error(`Channel ${channel.id} is manual-only; no API publish exists.`);
  if (scheduleReason) out(`Publish gate: ${scheduleReason}`);
  const result = await publishChannel(kit, channel, { env, fetchImpl, confirm, now });
  out(`\nPublished: ${JSON.stringify(result)}`);
  return { ok: true, dryRun: false, result, channel };
}

const invokedDirectly = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invokedDirectly) {
  runCli().catch((err) => {
    console.error(`ERROR: ${err?.message || err}`);
    process.exit(1);
  });
}
