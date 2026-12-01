import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanHeroIds,
  isAdminEmail,
  isBotUserAgent,
  MAX_HERO_SLIDES,
  normalizeTrackPath,
  parseAdminEmails,
  ulaanbaatarDay,
} from '../lib/admin-rules.ts';

test('admin emails are a case-insensitive, comma or space separated list', () => {
  assert.deepEqual(parseAdminEmails(' A@x.mn, b@y.mn;c@z.mn  junk '), ['a@x.mn', 'b@y.mn', 'c@z.mn']);
  assert(isAdminEmail('B@Y.MN', 'a@x.mn,b@y.mn'));
  assert(!isAdminEmail('b@y.mn.evil', 'a@x.mn,b@y.mn'));
  assert(!isAdminEmail('a@x.mn', undefined));
  assert(!isAdminEmail(undefined, 'a@x.mn'));
  assert(!isAdminEmail('', ''));
});

test('Ulaanbaatar day turns over at 16:00 UTC', () => {
  assert.equal(ulaanbaatarDay(new Date('2026-12-01T15:59:59Z')), '2026-12-01');
  assert.equal(ulaanbaatarDay(new Date('2026-12-01T16:00:00Z')), '2026-12-02');
});

test('tracked paths drop queries and skip admin, API and junk', () => {
  assert.equal(normalizeTrackPath('/movies?genre=drama#top'), '/movies');
  assert.equal(normalizeTrackPath('/movie/%D0%BC%D0%B8%D0%BD%D0%B8%D0%B9-%D0%BD%D2%AF%D0%B4/'), '/movie/миний-нүд');
  assert.equal(normalizeTrackPath('/'), '/');
  assert.equal(normalizeTrackPath('/admin'), null);
  assert.equal(normalizeTrackPath('/admin/x'), null);
  assert.equal(normalizeTrackPath('/administrator'), '/administrator');
  assert.equal(normalizeTrackPath('/api/track'), null);
  assert.equal(normalizeTrackPath('https://evil.example/x'), null);
  assert.equal(normalizeTrackPath('//evil.example'), null);
  assert.equal(normalizeTrackPath('/bad%E0%A4%A'), null);
  assert.equal(normalizeTrackPath(`/${'a'.repeat(200)}`), null);
  assert.equal(normalizeTrackPath(42), null);
});

test('crawlers and empty user agents are not counted', () => {
  assert(isBotUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1)'));
  assert(isBotUserAgent(''));
  assert(isBotUserAgent(null));
  assert(!isBotUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1'));
});

test('hero ids are de-duplicated strings, capped at the slide limit', () => {
  assert.deepEqual(cleanHeroIds(['a', ' b ', 'a', 3, '', null, 'c']), ['a', 'b', 'c']);
  assert.deepEqual(cleanHeroIds('a'), []);
  const many = Array.from({ length: 30 }, (_, i) => `m${i}`);
  assert.equal(cleanHeroIds(many).length, MAX_HERO_SLIDES);
});
