import type { ComponentChildren } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { AUTHOR } from '../config'
import { lang, t, tt, T_, type T, langStore } from '../i18n'
import { href, route, switchLang } from '../router'
import { Icon, Seg, Toasts } from './kit'
import { Prizes } from './prize'
import { Tour } from './tour'

export const NAV: [string, T][] = [
  ['yol', T_('Yo‘l', 'Маршрут')], ['tezaurus', T_('Tezaurus', 'Тезаурус')], ['lab', T_('Laboratoriya', 'Лаборатория')], ['masalalar', T_('Masalalar', 'Задачи')],
  ['diagnostika', T_('Diagnostika', 'Диагностика')], ['ustoz', T_('Ustoz', 'Учителю')], ['metodika', T_('Metodika', 'Методика')]
]
const OWNER: Record<string, string> = { shahar: 'yol', daftar: 'masalalar', xatolar: 'diagnostika', xato: 'diagnostika' }

export const Logo = ({ s = 40 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden="true">
  <circle cx="24" cy="24" r="23" fill="#fff" /><circle cx="24" cy="24" r="21.2" fill="none" stroke="#1a3a9c" stroke-width="1.6" /><circle cx="24" cy="24" r="18.6" fill="none" stroke="#12a0a6" stroke-width="2.6" stroke-dasharray="1.6 4.243" stroke-linecap="round" /><circle cx="24" cy="24" r="15.4" fill="#1a3a9c" />
  <path d="M12 24h24M24 12v24" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".6" /><path d="M14 33.500C17.500 12.500 21 14 24 24S30.500 35.500 34 14.500" fill="none" stroke="#f2ac2a" stroke-width="3.1" stroke-linecap="round" /><circle cx="24" cy="24" r="2.9" fill="#fff" stroke="#cb2840" stroke-width="2" /></svg>

/** Russian or Uzbek; for Uzbek there is a second switch: the new alphabet or the one now in use */
export function LangSwitch() {
  const l = lang()
  return <div class="langs">
    {l !== 'ru' ? <button type="button" class="abc" onClick={() => switchLang(l === 'uz' ? 'uzl' : 'uz')} title={l === 'uz' ? 'Yangi alifbo yoqilgan. Bosilsa, amaldagi alifbo' : 'Amaldagi alifbo yoqilgan. Bosilsa, yangi alifbo'} aria-label={l === 'uz' ? 'Yangi alifbo. Amaldagisiga o‘tish' : 'Amaldagi alifbo. Yangisiga o‘tish'}><span class={l === 'uz' ? 'on' : ''}>ş</span><span class={l === 'uzl' ? 'on' : ''}>sh</span></button> : null}
    <Seg v={l === 'ru' ? 'ru' : 'uz'} set={k => { if ((k === 'ru') !== (l === 'ru')) switchLang(k as 'uz' | 'ru') }} items={[['uz', l === 'uzl' ? 'O‘z' : 'Öz'], ['ru', 'Рус']]} label={tt('Til', 'Язык')} />
  </div>
}

function Header() {
  const r = route.use(), [open, set] = useState(false); const cur = r.path[0] ?? '', act = OWNER[cur] ?? cur, home = !cur
  useEffect(() => { set(false) }, [r]); useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [open])
  const links = NAV.map(([p, n]) => <a key={p} href={href(p)} class={act === p ? 'on' : ''} aria-current={act === p ? 'page' : undefined}>{t(n)}</a>)
  return <header class={'top' + (home ? ' on-blue' : '') + (open ? ' open' : '')}>
    <a class="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus() }}>{tt('Asosiy qismga', 'К содержанию')}</a>
    <div class="wrap">
      <a class="logo" href={href()} aria-label="FuncLab 7–9"><Logo /><span>FuncLab <b>7–9</b></span></a>
      <nav class="nav" aria-label={tt('Bo‘limlar', 'Разделы')}>{links}</nav>
      <LangSwitch />
      <button type="button" class="ibtn burger" aria-expanded={open} aria-label={tt('Menyu', 'Меню')} onClick={() => set(!open)}><Icon n={open ? 'x' : 'menu'} s={26} /></button>
    </div>
    {open ? <nav class="sheet" aria-label={tt('Bo‘limlar', 'Разделы')}>{links}{lang() !== 'ru' ? <div class="sheet-abc"><span>{tt('Alifbo', 'Алфавит')}</span><Seg v={lang()} set={k => switchLang(k)} items={[['uz', 'yangi: ö ğ ş ç'], ['uzl', 'amaldagi: o‘ g‘ sh ch']]} label={tt('Alifbo', 'Алфавит')} /></div> : null}</nav> : null}
  </header>
}
function Footer() {
  const a = [AUTHOR.name, AUTHOR.institution, AUTHOR.specialty].map(x => t(x)).filter(Boolean)
  return <footer class="foot"><Axis /><div class="wrap">
    <div><a class="logo" href={href()}><Logo s={46} /><span>FuncLab <b>7–9</b></span></a><p>{tt('Funksional tafakkur va tezaurusli tahlil', 'Функциональное мышление и тезаурусный анализ')}</p>{a.length ? <p>{a.join(', ')}</p> : null}</div>
    <ul>{NAV.slice(0, 4).map(([p, n]) => <li key={p}><a href={href(p)}>{t(n)}</a></li>)}</ul>
    <ul>{NAV.slice(4).map(([p, n]) => <li key={p}><a href={href(p)}>{t(n)}</a></li>)}<li><a href={href('xatolar')}>{tt('Xatolar xaritasi', 'Карта ошибок')}</a></li></ul>
    <ul><li><a href={href('metodika/manbalar')}>{tt('Manbalar', 'Источники')}</a></li><li><a href={href('daftar')}>{tt('Raqamli daftar', 'Цифровая тетрадь')}</a></li></ul>
    <p class="priv">{tt('Platforma ism so‘ramaydi va hech narsa yubormaydi: natijalar shu qurilmada saqlanadi, ustozga ularni o‘quvchining o‘zi kod bilan beradi.', 'Платформа не спрашивает имён и ничего никуда не отправляет: результаты хранятся на этом устройстве, учителю их передаёт сам ученик в виде кода.')}</p>
  </div></footer>
}
/** the number line: divider of large parts of a page */
export const Axis = () => <svg class="axis" viewBox="0 0 1200 26" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 13H1190" stroke="currentColor" stroke-width="2" /><path d="M1200 13l-15-6.500v13z" fill="currentColor" />{Array.from({ length: 29 }, (_, i) => <path key={i} d={`M${20 + i * 40} ${i % 5 === 2 ? 4 : 8}V${i % 5 === 2 ? 22 : 18}`} stroke="currentColor" stroke-width="2" />)}</svg>

/** the frame of every page; it listens to the language, so the head, the foot and the windows change together with the page */
export function Shell({ children }: { children: ComponentChildren }) { langStore.use(); return <><Header /><main id="main" tabIndex={-1}>{children}</main><Footer /><Tour /><Prizes /><Toasts /></> }
