/* Solus launch publisher tests — no network access; fetch is always mocked.
 * Run: node --test tests/test_social.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadLaunchKit,
  validateKit,
  xWeightedLength,
  resolveChannel,
  oauth1Header,
  buildPlan,
  publishChannel,
  scheduleDecision,
  runCli,
} from '../tools/social_publish.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const kit = loadLaunchKit();

function channel(id) {
  const hit = kit.channels.find((c) => c.id === id);
  assert.ok(hit, `missing channel ${id}`);
  return hit;
}

function mockFetch(responses) {
  const calls = [];
  const impl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    const next = responses.shift();
    if (!next) throw new Error(`Unexpected fetch call: ${url}`);
    const body = next.text ?? JSON.stringify(next.json ?? {});
    return {
      ok: (next.status ?? 200) >= 200 && (next.status ?? 200) < 300,
      status: next.status ?? 200,
      headers: new Headers(next.headers ?? {}),
      text: async () => body,
    };
  };
  impl.calls = calls;
  return impl;
}

const throwingFetch = (url) => { throw new Error(`fetch must not be called in dry-run: ${url}`); };

test('launch kit loads, validates, and names the sole creator on the live HTTPS URL', () => {
  assert.equal(kit.schema, 'solus.launch_kit/1');
  assert.equal(kit.creator, 'Samuel Adeniyi');
  assert.equal(kit.creatorRole, 'Sole creator');
  assert.equal(kit.liveUrl, 'https://adeniyisamire.github.io/Solus/');
  assert.equal(kit.channels.length, 6);
  assert.deepEqual(kit.channels.map((c) => c.id).sort(), ['github', 'instagram', 'linkedin', 'school', 'shorts', 'x']);
  assert.equal(validateKit(kit), true);
});

test('launch copy is sole-creator, benefit-led, internally bounded, and links are tracked', () => {
  const text = JSON.stringify(kit);
  assert.doesNotMatch(text, /\b(Ethan|Kristie|Birchenall|Bennett)\b/i);
  assert.doesNotMatch(text, /\b(we|our|us|team)\b/i);
  assert.doesNotMatch(text, /100%\s*accurate|stronger than|hack(ing|ed)? government|face of the world/i);
  assert.match(text, /Created by Samuel Adeniyi/);
  assert.match(text, /BUILT, NOT VALIDATED/);
  assert.match(text, /No U\.S\. government, DOE, ORISE, or school endorsement is implied/);
  // Promotional copy leads with strengths; detailed limits stay on the site and in kit.caveat.
  const promo = kit.channels.map((c) => [c.text || '', ...(c.tweets || []), ...((c.script || []).map((b) => b.voice))].join(' ')).join(' ');
  assert.doesNotMatch(promo, /cannot|can’t|can't|not validated|BUILT, NOT VALIDATED|do not upload|prototype|synthetic logs only|small n=80|80-image|never proof|not proof|wrong sometimes|limitations?\b/i);
  assert.match(promo, /on-device/i);
  assert.match(promo, /Trust Card/i);
  assert.match(promo, /offline/i);
  assert.match(promo, /Created by Samuel Adeniyi/);
  assert.match(kit.caveat, /BUILT, NOT VALIDATED/);
  for (const c of kit.channels) {
    assert.ok(c.link.startsWith('https://adeniyisamire.github.io/Solus/?utm_source='), `${c.id} link`);
    assert.ok(c.link.includes('utm_medium=') && c.link.includes('utm_campaign=beta_launch'), `${c.id} UTM params`);
    for (const asset of c.assets || []) assert.ok(fs.existsSync(path.join(ROOT, asset)), `missing ${asset}`);
  }
  const x = channel('x');
  for (const tweet of x.tweets) {
    assert.ok(xWeightedLength(tweet) <= 280, `tweet too long: ${xWeightedLength(tweet)}`);
    assert.ok(xWeightedLength(tweet) > 0);
  }
  assert.equal(xWeightedLength('Try https://adeniyisamire.github.io/Solus/ now'), 31, 'links count as 23 chars');
  assert.ok(channel('linkedin').text.length <= 3000);
  assert.ok(channel('instagram').text.length <= 2200);
  assert.equal(channel('instagram').assets.length, 6);
  assert.ok(channel('instagram').assets.every((a) => /\.jpe?g$/i.test(a) && fs.existsSync(path.join(ROOT, a))));
  assert.equal(channel('school').provider, 'manual');
  assert.equal(channel('shorts').provider, 'manual');
  assert.equal(channel('github').provider, 'manual');
  assert.equal(x.provider, 'x');
});

test('dry-run is the default and never touches fetch or requires secrets', async () => {
  for (const c of kit.channels) {
    const lines = [];
    const result = await runCli(['--slot', c.slot], { env: {}, fetchImpl: throwingFetch, out: (line) => lines.push(String(line)) });
    assert.equal(result.ok, true);
    assert.equal(result.dryRun, true);
    assert.equal(result.channel.id, c.id);
    const output = lines.join('\n');
    assert.match(output, /DRY RUN — no network request was made/);
    if (c.provider === 'manual') assert.match(output, /manual copy-paste only/i);
    else assert.match(output, /Required env:/);
  }
  const listLines = [];
  const listed = await runCli(['--list'], { fetchImpl: throwingFetch, out: (line) => listLines.push(String(line)) });
  assert.equal(listed.list, true);
  assert.equal(listLines.length, 6);
});

test('publish is refused without --publish, an exact confirmation, and provider secrets', async () => {
  const linkedin = channel('linkedin');
  await assert.rejects(() => publishChannel(kit, linkedin, { env: {}, confirm: 'PUBLISH day0-linkedin', fetchImpl: throwingFetch }), /Missing required environment secrets/);
  await assert.rejects(
    () => publishChannel(kit, linkedin, { env: { LINKEDIN_ACCESS_TOKEN: 'x', LINKEDIN_AUTHOR_URN: 'urn:li:person:1' }, confirm: 'publish day0-linkedin', fetchImpl: throwingFetch }),
    /Publish gate refused/,
  );
  const env = { LINKEDIN_ACCESS_TOKEN: 'li-secret-token', LINKEDIN_AUTHOR_URN: 'urn:li:person:abc' };
  const silent = [];
  const notPublished = await runCli(['--slot', 'day0-linkedin'], { env, fetchImpl: throwingFetch, out: (l) => silent.push(String(l)) });
  assert.equal(notPublished.dryRun, true);
  await assert.rejects(
    () => runCli(['--slot', 'day0-linkedin', '--publish', '--confirm', 'wrong'], { env, fetchImpl: throwingFetch, out: () => {} }),
    /Publish gate refused/,
  );
  await assert.rejects(
    () => runCli(['--slot', 'day0-school', '--publish', '--confirm', 'PUBLISH day0-school'], { env: {}, fetchImpl: throwingFetch, out: () => {} }),
    /manual-only/,
  );
  assert.equal(resolveChannel(kit, { channel: 'x' }).id, 'x');
  assert.throws(() => resolveChannel(kit, { slot: 'nope' }), /Unknown slot/);
});

test('OAuth 1.0a header is deterministic, signed, and does not expose raw secrets', () => {
  const env = { X_API_KEY: 'consumer-key', X_API_SECRET: 'consumer-secret-value', X_ACCESS_TOKEN: 'access-token', X_ACCESS_TOKEN_SECRET: 'access-secret-value' };
  const a = oauth1Header({ url: 'https://api.x.com/2/tweets', method: 'POST', env, nonce: 'fixednonce', timestamp: 1700000000 });
  const b = oauth1Header({ url: 'https://api.x.com/2/tweets', method: 'POST', env, nonce: 'fixednonce', timestamp: 1700000000 });
  assert.equal(a, b);
  assert.match(a, /^OAuth /);
  for (const key of ['oauth_consumer_key', 'oauth_nonce', 'oauth_signature', 'oauth_signature_method', 'oauth_timestamp', 'oauth_token', 'oauth_version']) {
    assert.ok(a.includes(`${key}=`), `missing ${key}`);
  }
  assert.ok(a.includes('oauth_signature_method="HMAC-SHA1"'));
  assert.ok(a.includes('oauth_consumer_key="consumer-key"'));
  assert.ok(!a.includes('consumer-secret-value') && !a.includes('access-secret-value'), 'secrets must not appear in header');
});

test('LinkedIn publish posts to /rest/posts with bearer token and version headers', async () => {
  const linkedin = channel('linkedin');
  const env = { LINKEDIN_ACCESS_TOKEN: 'li-token-abc123', LINKEDIN_AUTHOR_URN: 'urn:li:person:abc123', LINKEDIN_VERSION: '202601' };
  const fetchImpl = mockFetch([{ status: 201, json: {}, headers: { 'x-restli-id': 'urn:li:share:999' } }]);
  const result = await publishChannel(kit, linkedin, { env, confirm: 'PUBLISH day0-linkedin', fetchImpl });
  assert.deepEqual(result, { ok: true, provider: 'linkedin', id: 'urn:li:share:999', status: 201 });
  assert.equal(fetchImpl.calls.length, 1);
  const { url, options } = fetchImpl.calls[0];
  assert.equal(url, 'https://api.linkedin.com/rest/posts');
  assert.equal(options.method, 'POST');
  assert.equal(options.headers.Authorization, 'Bearer li-token-abc123');
  assert.equal(options.headers['LinkedIn-Version'], '202601');
  assert.equal(options.headers['X-Restli-Protocol-Version'], '2.0.0');
  const body = JSON.parse(options.body);
  assert.equal(body.author, 'urn:li:person:abc123');
  assert.equal(body.commentary, linkedin.text);
  assert.equal(body.visibility, 'PUBLIC');
  assert.equal(body.lifecycleState, 'PUBLISHED');
  assert.equal(body.distribution.feedDistribution, 'MAIN_FEED');
  await assert.rejects(() => publishChannel(kit, linkedin, { env: { ...env, LINKEDIN_AUTHOR_URN: 'not-a-urn' }, confirm: 'PUBLISH day0-linkedin', fetchImpl: throwingFetch }), /LINKEDIN_AUTHOR_URN must start/);
});

test('X publish chains thread replies and never prints tokens', async () => {
  const x = channel('x');
  const env = { X_API_KEY: 'x-key', X_API_SECRET: 'x-consumer-secret-999', X_ACCESS_TOKEN: 'x-access', X_ACCESS_TOKEN_SECRET: 'x-access-secret-999' };
  const fetchImpl = mockFetch(x.tweets.map((_, i) => ({ status: 201, json: { data: { id: String(1000 + i) } } })));
  const lines = [];
  const result = await runCli(['--slot', 'day0-x', '--publish', '--confirm', 'PUBLISH day0-x'], { env, fetchImpl, out: (l) => lines.push(String(l)) });
  assert.equal(result.dryRun, false);
  assert.deepEqual(result.result, { ok: true, provider: 'x', ids: ['1000', '1001', '1002', '1003'], count: 4 });
  assert.equal(fetchImpl.calls.length, 4);
  fetchImpl.calls.forEach((call, i) => {
    assert.equal(call.url, 'https://api.x.com/2/tweets');
    assert.equal(call.options.method, 'POST');
    assert.match(call.options.headers.Authorization, /^OAuth /);
    assert.ok(call.options.headers.Authorization.includes('oauth_signature='));
    const body = JSON.parse(call.options.body);
    assert.equal(body.text, x.tweets[i]);
    if (i === 0) assert.equal(body.reply, undefined);
    else assert.equal(body.reply.in_reply_to_tweet_id, String(1000 + i - 1));
  });
  const output = lines.join('\n');
  for (const secret of ['x-consumer-secret-999', 'x-access-secret-999']) assert.ok(!output.includes(secret), 'token leaked to output');
});

test('Instagram publish creates six carousel item containers, a carousel container, and publishes it', async () => {
  const ig = channel('instagram');
  const env = { INSTAGRAM_USER_ID: '17890000000000001', META_ACCESS_TOKEN: 'meta-token-secret-777' };
  const fetchImpl = mockFetch([
    ...ig.assets.map((_, i) => ({ json: { id: `child-${i}` } })),
    { json: { id: 'carousel-container-1' } },
    { json: { id: 'published-post-9' } },
  ]);
  const lines = [];
  const result = await runCli(['--slot', 'day1-instagram', '--publish', '--confirm', 'PUBLISH day1-instagram'], { env, fetchImpl, out: (l) => lines.push(String(l)) });
  assert.equal(result.dryRun, false);
  assert.deepEqual(result.result, { ok: true, provider: 'instagram', id: 'published-post-9', creationId: 'carousel-container-1', count: 6 });
  assert.equal(fetchImpl.calls.length, 8);
  const base = 'https://graph.facebook.com/v21.0/17890000000000001';
  fetchImpl.calls.forEach((call) => {
    assert.ok(call.url.startsWith(base), call.url);
    assert.equal(call.options.headers.Authorization, 'Bearer meta-token-secret-777');
    assert.equal(call.options.headers['Content-Type'], 'application/x-www-form-urlencoded');
  });
  for (let i = 0; i < 6; i++) {
    assert.equal(fetchImpl.calls[i].url, `${base}/media`);
    const form = new URLSearchParams(fetchImpl.calls[i].options.body);
    assert.equal(form.get('is_carousel_item'), 'true');
    assert.equal(form.get('image_url'), `https://adeniyisamire.github.io/Solus/${ig.assets[i]}`);
  }
  const carouselForm = new URLSearchParams(fetchImpl.calls[6].options.body);
  assert.equal(fetchImpl.calls[6].url, `${base}/media`);
  assert.equal(carouselForm.get('media_type'), 'CAROUSEL');
  assert.equal(carouselForm.get('children'), 'child-0,child-1,child-2,child-3,child-4,child-5');
  assert.equal(carouselForm.get('caption'), ig.text);
  const publishForm = new URLSearchParams(fetchImpl.calls[7].options.body);
  assert.equal(fetchImpl.calls[7].url, `${base}/media_publish`);
  assert.equal(publishForm.get('creation_id'), 'carousel-container-1');
  const output = lines.join('\n');
  assert.ok(!output.includes('meta-token-secret-777'), 'token leaked to output');
});

test('schedule decision requires enabled flag, due UTC date, exact confirmation, and non-manual provider', async () => {
  const linkedin = channel('linkedin');
  const due = new Date('2026-12-24T15:00:00Z');
  const base = { SOLUS_SOCIAL_SCHEDULER_ENABLED: 'true', SOLUS_SOCIAL_SLOT: 'day0-linkedin', SOLUS_SOCIAL_CONFIRM: 'PUBLISH day0-linkedin' };
  assert.equal(scheduleDecision(kit, {}, due).publish, false);
  assert.equal(scheduleDecision(kit, { ...base, SOLUS_SOCIAL_SCHEDULER_ENABLED: 'false' }, due).publish, false);
  assert.equal(scheduleDecision(kit, { ...base, SOLUS_SOCIAL_SLOT: '' }, due).publish, false);
  assert.equal(scheduleDecision(kit, { ...base, SOLUS_SOCIAL_SLOT: 'nope' }, due).publish, false);
  assert.equal(scheduleDecision(kit, base, new Date('2026-12-23T15:00:00Z')).publish, false);
  assert.equal(scheduleDecision(kit, { ...base, SOLUS_SOCIAL_CONFIRM: 'PUBLISH day0-x' }, due).publish, false);
  assert.equal(scheduleDecision(kit, { ...base, SOLUS_SOCIAL_SLOT: 'day0-school', SOLUS_SOCIAL_CONFIRM: 'PUBLISH day0-school' }, new Date('2026-12-23T23:50:00Z')).publish, false, 'manual slots never auto-publish');
  const ok = scheduleDecision(kit, base, due);
  assert.equal(ok.publish, true);
  assert.equal(ok.channel.id, linkedin.id);

  const disabledLines = [];
  const disabled = await runCli(['--from-schedule'], { env: {}, fetchImpl: throwingFetch, now: due, out: (l) => disabledLines.push(String(l)) });
  assert.equal(disabled.dryRun, true);
  assert.equal(disabled.scheduled, true);
  assert.equal(disabled.channel, undefined);
  assert.match(disabledLines.join('\n'), /Scheduler disabled|not "true"/);

  const fetchImpl = mockFetch([{ status: 201, json: {}, headers: { 'x-restli-id': 'urn:li:share:42' } }]);
  const lines = [];
  const env = { ...base, LINKEDIN_ACCESS_TOKEN: 'sched-token-xyz', LINKEDIN_AUTHOR_URN: 'urn:li:person:abc' };
  const ran = await runCli(['--from-schedule'], { env, fetchImpl, now: due, out: (l) => lines.push(String(l)) });
  assert.equal(ran.dryRun, false);
  assert.equal(fetchImpl.calls.length, 1);
  assert.equal(ran.result.id, 'urn:li:share:42');
  assert.ok(!lines.join('\n').includes('sched-token-xyz'));
});

test('validateKit rejects malformed kits, oversized X posts, duplicate slots, and invalid Instagram assets', () => {
  assert.throws(() => validateKit({}), /Unsupported or missing/);
  const dup = structuredClone(kit);
  dup.channels.push({ ...dup.channels[0] });
  assert.throws(() => validateKit(dup), /Duplicate launch slot/);
  const longX = structuredClone(kit);
  longX.channels.find((c) => c.provider === 'x').tweets[0] = 'x'.repeat(281);
  assert.throws(() => validateKit(longX), /weighted characters/);
  const pngIg = structuredClone(kit);
  pngIg.channels.find((c) => c.provider === 'instagram').assets[0] = 'assets/launch/social-card-1200x630.png';
  assert.throws(() => validateKit(pngIg), /must be JPEG/);
  const badPlan = buildPlan(kit, channel('school'));
  assert.equal(badPlan.manual, true);
  assert.equal(badPlan.steps.length, 0);
});
