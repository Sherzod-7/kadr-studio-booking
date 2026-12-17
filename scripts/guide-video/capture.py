# Saytdan video sahnalari uchun skrinshotlar (1920x1080).
import json, time
from playwright.sync_api import sync_playwright
B='http://localhost:8787/'
OUT=str(__import__('pathlib').Path(__file__).parent / 'shots') + '/'
def settings(pg, season='winter', theme='light', lang='uz'):
    pg.evaluate(f"localStorage.setItem('kadr.settings.v1', JSON.stringify({{lang:'{lang}',theme:'{theme}',season:'{season}',effects:true}}))")
    # Fasl endi tab sessiyasida saqlanadi; intro videosi skrinshotlarga xalaqit bermasin.
    pg.evaluate(f"sessionStorage.setItem('kadr.season.session.v1', '{season}'); sessionStorage.setItem('kadr.intro.seen.v1', '1')")
def login(pg, u, p):
    pg.goto(B); pg.wait_for_selector('#login-name')
    pg.fill('#login-name', u); pg.fill('#login-pass', p); pg.click('button[type=submit]'); pg.wait_for_selector('.site-header')
def go(pg, h, sel, wait=1400):
    pg.goto(B + h); pg.wait_for_selector(sel); pg.wait_for_timeout(wait)
def shot(pg, name): pg.screenshot(path=OUT + name + '.png')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    c = b.new_context(viewport={'width':1280,'height':720}, device_scale_factor=1.5, locale='uz-UZ', timezone_id='Asia/Tashkent')
    pg = c.new_page(); pg.route(lambda u: 'openstreetmap' in u, lambda r: r.abort())
    pg.goto(B); settings(pg, 'winter'); pg.reload(); pg.wait_for_selector('#login-name'); pg.wait_for_timeout(1500)
    pg.fill('#login-name','mehmon'); pg.fill('#login-pass','mehmon123'); pg.wait_for_timeout(300)
    shot(pg,'v1-login')
    pg.click('button[type=submit]'); pg.wait_for_selector('.hero'); pg.wait_for_timeout(1500)
    # reset demo state
    go(pg,'#/bronlarim','.demo-box'); pg.click('button:has-text("Demo holatini tiklash")')
    if pg.is_visible('text=Bepul tarifga qaytish'): pass
    go(pg,'#/','.hero',1500)
    pg.click('button[aria-label="Sozlamalar"]'); pg.wait_for_selector('dialog[open]'); pg.wait_for_timeout(900); shot(pg,'v1-settings')
    pg.click('.season-opt--autumn'); pg.keyboard.press('Escape'); pg.wait_for_timeout(2600); shot(pg,'v1-season')
    pg.click('button[aria-label="Sozlamalar"]'); pg.click('.season-opt--winter'); pg.keyboard.press('Escape'); pg.wait_for_timeout(1500)
    shot(pg,'v2-catalog')
    pg.evaluate("window.scrollTo(0, document.querySelector('.grid').getBoundingClientRect().top + scrollY - 90)"); pg.wait_for_timeout(1500); shot(pg,'v2-cards')
    go(pg,'#/studiya/yorug-loft','#bron',1800); shot(pg,'v2-studio')
    # v3
    pg.click('.date-chip:has-text("Ertaga")'); pg.wait_for_timeout(500)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('.studio__aside').scrollIntoView({block:'start'}); window.scrollBy(0,-80)"); pg.wait_for_timeout(600); shot(pg,'v3-slots')
    pg.click('.slot:has-text("14:00")'); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('.summary').scrollIntoView({block:'center'})"); pg.wait_for_timeout(700); shot(pg,'v3-summary')
    pg.click('.seg__item:has-text("2 soat")'); pg.click('#bron button:has-text("Bron qilish")'); pg.wait_for_selector('.result--conflict'); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('.result--conflict').scrollIntoView({block:'center'})"); pg.wait_for_timeout(900); shot(pg,'v3-conflict')
    # v4
    pg.click('.suggestion >> nth=0'); pg.click('#bron button:has-text("Bron qilish")'); pg.wait_for_selector('dialog[open] .co-form'); pg.wait_for_timeout(500)
    pg.fill('#co-firstName','Sherzod'); pg.fill('#co-lastName','Karimov'); pg.type('#co-phone','901234567'); pg.wait_for_timeout(400); shot(pg,'v4-form')
    pg.click('dialog[open] button[type=submit]'); pg.wait_for_selector('.pay-methods'); pg.wait_for_timeout(500)
    pg.locator('input[autocomplete=cc-number]').type('8600123412345678'); pg.locator('input[autocomplete=cc-exp]').type('1228'); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('.card-visual').scrollIntoView({block:'center'})"); pg.wait_for_timeout(500); shot(pg,'v4-card')
    pg.click('.pay-method--click'); pg.wait_for_timeout(400); pg.click('button:has-text("SMS kod yuborish")'); pg.locator('#click-code').type('123456'); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('#click-code').scrollIntoView({block:'center'})"); pg.wait_for_timeout(400); shot(pg,'v4-click')
    pg.click('.pay-method--gpay'); pg.click('.gpay-btn'); pg.wait_for_selector('.gpay-sheet'); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('.gpay-sheet').scrollIntoView({block:'center'})"); pg.wait_for_timeout(500); shot(pg,'v4-gpay')
    pg.click('.pay-method--card'); pg.locator('input[autocomplete=cc-number]').type('8600123412345678'); pg.locator('input[autocomplete=cc-exp]').type('1228')
    pg.click('.pay-btn'); pg.wait_for_selector('.receipt', timeout=10000); pg.wait_for_timeout(2200); shot(pg,'v5-receipt')
    pg.evaluate("document.querySelector('.receipt__qr').scrollIntoView({block:'center'})"); pg.wait_for_timeout(800); shot(pg,'v5-qr')
    go(pg,'#/bronlarim','.booking-item',1600); shot(pg,'v5-bookings')
    # v6
    go(pg,'#/obunalar','#license-code',1600)
    pg.evaluate("window.scrollTo(0, document.querySelector('.plan-grid').getBoundingClientRect().top + scrollY - 100)"); pg.wait_for_timeout(900); shot(pg,'v6-plans')
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(400); pg.type('#license-code','KADR-PRO-A1B2-C3D4'); pg.wait_for_timeout(500); shot(pg,'v6-license')  # namuna kod: haqiqiy kodni videoga qo'ymang
    pg.click('.license__form button[type=submit]'); pg.wait_for_timeout(700); shot(pg,'v6-activated')
    pg.click('button:has-text("Bepul tarifga qaytish")'); pg.wait_for_timeout(400)
    go(pg,'#/bronlarim','.demo-box'); pg.click('button:has-text("Demo holatini tiklash")')
    c.close()
    # v7 (Pro)
    c = b.new_context(viewport={'width':1280,'height':720}, device_scale_factor=1.5, locale='uz-UZ', timezone_id='Asia/Tashkent')
    pg = c.new_page(); pg.route(lambda u: 'openstreetmap' in u, lambda r: r.abort())
    pg.goto(B); settings(pg,'spring'); login(pg,'sherzod','Kadr2026!')
    go(pg,'#/ai-agent','.preset-btn',1800); shot(pg,'v7-presets')
    pg.click('.preset-btn >> nth=1'); pg.wait_for_selector('.msg__bubble--typing'); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('.chat').scrollIntoView({block:'end'})"); pg.wait_for_timeout(300); shot(pg,'v7-typing')
    pg.wait_for_selector('.msg__links', timeout=15000); pg.wait_for_timeout(600)
    pg.evaluate("document.querySelector('.chat').scrollIntoView({block:'end'})"); pg.wait_for_timeout(300); shot(pg,'v7-answer')
    b.close()
print('ok')
