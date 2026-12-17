import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderPublicPage, renderPublicDemo, renderDotWord } from '../src/public-page.js';
import { landingImages } from '../src/landing-images.js';

test('public page explains real center and family workflows in both languages', () => {
  for (const language of ['ru','kk']) {
    const html=renderPublicPage({language,continueHref:'/center'});
    assert.ok(html.includes('id="public-title"'));
    assert.ok(html.includes('href="/center"'));
    assert.ok(html.includes('id="families"'));
    assert.ok(html.includes('data-public-demo'));
    assert.ok(html.includes(language==='ru'?'Демонстрация':'Демонстрация'));
    assert.ok(!html.includes('120 упражнений'));
    assert.ok(html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').length<=3100,'public copy stays concise instead of rebuilding the prose-heavy page');
  }
  assert.ok(!renderPublicPage({continueHref:'javascript:alert(1)'}).includes('javascript:'));
});
test('public demo marks examples and escapes the locally typed family note', () => {
  const html=renderPublicDemo({language:'ru',view:'family',present:true,note:'<script>test</script>'});
  assert.ok(html.includes('&lt;script&gt;test&lt;/script&gt;'));
  assert.ok(!html.includes('<script>test'));
  assert.ok(html.includes('role="tablist"'));
  assert.ok(html.includes('aria-selected="true"'));
});

test('demo stages expose one current action and safely preserve note content', () => {
  for (const language of ['ru','kk']) {
    const attendance=renderPublicDemo({language});
    assert.ok(attendance.includes('data-demo-step="note"'));
    assert.ok(attendance.includes('data-demo-attendance'));
    assert.ok(!attendance.includes('data-demo-note'));
    const note=renderPublicDemo({language,step:'note',present:true,note:'<img src=x onerror=alert(1)>'});
    assert.ok(note.includes('data-demo-note'));
    assert.ok(!note.includes('data-demo-attendance'));
    assert.ok(note.includes('&lt;img src=x onerror=alert(1)&gt;'));
    const result=renderPublicDemo({language,step:'result',present:true});
    assert.ok(result.includes('aria-valuenow="1"'));
    assert.ok(!result.includes('data-demo-note'));
    assert.ok(!result.includes('data-demo-attendance'));
    assert.ok(renderPublicDemo({language,step:'unknown'}).includes('data-demo-attendance'));
  }
});
test('dot phrase renders every letter of both approved taglines', () => {
  for (const [language, phrase] of [['kk', 'БІРГЕ ДАМИМЫЗ'], ['ru', 'РАЗВИВАЕМСЯ ВМЕСТЕ']]) {
    const svg = renderDotWord(language);
    assert.ok(svg.includes('aria-label="' + phrase + '"'));
    assert.ok(svg.includes('<title>' + phrase + '</title>'));
    const occupiedLetters = new Set([...svg.matchAll(/cx="([0-9.]+)"/g)].map(match => Math.floor((Number(match[1]) - 3) / 24)));
    for (const [index, letter] of [...phrase].entries()) assert.equal(occupiedLetters.has(index), letter !== ' ', 'Missing glyph: ' + letter);
  }
});
test('marketing images use existing file assets instead of inline payloads', () => {
  assert.equal(Object.values(landingImages).every(value=>value.startsWith('/public/images/')&&value.endsWith('.webp')),true);
});

test('landing preserves all six existing photographs with readable alternatives', () => {
  for (const language of ['ru', 'kk']) {
    const html = renderPublicPage({ language });
    const images = [...html.matchAll(/<img\b[^>]*>/g)].map(match => match[0]);
    for (const src of Object.values(landingImages)) assert.ok(images.some(image => image.includes('src="' + src + '"')), 'Missing photograph: ' + src);
    assert.ok(images.every(image => /alt="[^"]+"/.test(image)));
    assert.ok(images.some(image => image.includes(landingImages.hero) && image.includes('fetchpriority="high"') && !image.includes('loading="lazy"')));
  }
});
