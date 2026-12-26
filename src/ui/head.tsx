import type { ComponentChildren } from 'preact'
import { href } from '../router'
import { Icon } from './kit'

/** The coloured band on top of a working page: the way back, the name, one sentence. `c` gives the colour (groups of the laboratory), `img` a figure on the right */
export const Head = ({ title, sub, back, tag, children, c, img }: { title: ComponentChildren; sub?: ComponentChildren; back?: [string, string]; tag?: string; children?: ComponentChildren; c?: string; img?: string }) => <header class={'hd' + (c ? ' ' + c : '')}><div class="wrap"><div class="hd-t">{back ? <p class="hd-w"><a class="crumb" href={href(back[0])}><Icon n="left" s={18} />{back[1]}</a>{tag ? <span>{tag}</span> : null}</p> : null}<h1>{title}</h1>{sub ? <p class="lead">{sub}</p> : null}{children}</div>{img ? <img src={img} alt="" width="300" height="300" /> : null}</div></header>
