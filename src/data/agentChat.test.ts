import { describe, expect, it } from 'vitest';
import { classify, detectLang, normalize, replyTo } from './agentChat';

describe('Kadr AI chat', () => {
  it('normalizes Uzbek/Russian spellings to one form', () => {
    expect(normalize('Ассалому алайкум!')).toBe(normalize('Assalomu alaykum'));
    expect(normalize('Qalesaaan?')).toBe('kalesan');
    expect(normalize('bo‘sh')).toBe(normalize("bo'sh"));
  });

  it.each([
    ['Salom', 'greet'],
    ['Assalomu aleykum', 'greet'],
    ['Ассалому алайкум', 'greet'],
    ['qalesan', 'greet'],
    ['Привет', 'greet'],
    ['hello', 'greet'],
    ['narxlar qancha', 'price'],
    ['eng arzon studiya', 'cheap'],
    ['podkast uchun studiya kerak', 'recommend'],
    ["to'y uchun joy kerak", 'recommend'],
    ["Ertaga Neon Box bo'shmi", 'free'],
    ['qanday bron qilaman', 'book'],
    ['bronni bekor qilish', 'cancel'],
    ['pulimni qaytarasizmi', 'refund'],
    ["naqd pulga to'lasa bo'ladimi", 'pay'],
    ['chegirma bormi', 'discount'],
    ['soat nechigacha ishlaysizlar', 'hours'],
    ["10 kishi sig'adimi", 'capacity'],
    ['Kadr Sahna jihozlari', 'equipment'],
    ['parkovka bormi', 'parking'],
    ['operator bilan gaplashsam', 'contact'],
    ['rahmat', 'thanks'],
    ['xayr', 'bye'],
    ['sen kimsan', 'who'],
    ['sergelida studiya bormi', 'where'],
    ['tungi rejim', 'settings'],
    ["3 soatdan ko'p bron qilsa bo'ladimi", 'duration'],
    ['Tom terasa', 'studio'],
    ['asdfgh', 'unknown'],
  ])('%s → %s', (msg, intent) => {
    expect(classify(msg).intent).toBe(intent);
  });

  it('keeps the greeting together with a real question', () => {
    const c = classify('Assalomu alaykum, Chilonzorda studiya bormi?');
    expect(c.intent).toBe('where');
    expect(c.greeting).toBe(true);
    expect(c.ents.district).toBe('chilonzor');
  });

  it('detects the language of the message', () => {
    expect(detectLang('Сколько стоит студия?', 'uz')).toBe('ru');
    expect(detectLang('How much is Neon Box?', 'uz')).toBe('en');
    expect(detectLang('Neon box qancha turadi', 'en')).toBe('uz');
  });

  it('answers greetings with an offer to help', async () => {
    expect((await replyTo('Salom', 'uz')).text).toBe('Salom! Sizga qanday yordam bera olaman?');
    expect((await replyTo('Assalomu alaykum', 'uz')).text).toBe('Va alaykum assalom! Sizga qanday yordam bera olaman?');
    expect((await replyTo('qalesan', 'uz')).text).toContain('Sizga qanday yordam bera olaman?');
    expect((await replyTo('Привет', 'uz')).text).toBe('Здравствуйте! Чем могу помочь?');
  });

  it('builds data-driven answers', async () => {
    const price = await replyTo('Neon box qancha turadi', 'uz');
    expect(price.text).toContain('Neon Box');
    expect(price.links?.[0].href).toBe('#/studiya/neon-box');
    const where = await replyTo('Sergelida studiya bormi?', 'uz');
    expect(where.text).toContain('Katta Pavilyon');
    const none = await replyTo('Bektemirda studiya bormi?', 'uz');
    expect(none.text).toContain('hozircha studiya yo‘q');
  });
});
