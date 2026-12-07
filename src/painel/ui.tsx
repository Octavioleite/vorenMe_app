import { ArrowsOutCardinal, CaretDown, CircleNotch, UploadSimple, WarningCircle, X } from '@phosphor-icons/react'
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { photoStyle } from '../lib/img'
import type { Style } from '../config/types'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { ApiError, uploadImage } from './api'

/* Forma (mesma linguagem da página inicial): superfícies 20-24px · campos 12px cinza-claro sem borda · botões em pílula · só-ícone em círculo. */
export const input =
  'w-full rounded-[12px] border border-transparent bg-field px-3.5 py-2.5 text-[16px] text-ink placeholder:text-[#8e8e93] sm:text-[15px] outline-none transition-[background-color,box-shadow] focus:bg-white focus:ring-2 focus:ring-accent/40 disabled:opacity-50'
const btn =
  'press inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold disabled:pointer-events-none disabled:opacity-40'
export const primary = `${btn} bg-accent text-accent-fg hover:brightness-110`
export const secondary = `${btn} bg-field text-ink hover:bg-field-hover`
export const iconBtn =
  'press grid size-10 shrink-0 place-items-center rounded-full bg-field text-muted hover:bg-field-hover hover:text-ink'

export const thumb = (src: string, w = 640) =>
  src.startsWith('https://images.unsplash.com/') ? `${src}${src.includes('?') ? '&' : '?'}w=${w}&q=75&auto=format&fit=crop` : src

/** Anima a troca de tela com a View Transitions API (nativa). Sem suporte ou com movimento reduzido: troca direto.
 *  kind="page" usa a animação de troca de página (index.css); sem kind, só o cross-fade padrão. */
export function transition(fn: () => void, kind?: 'page') {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return fn()
  const root = document.documentElement
  if (kind) root.dataset.vt = kind
  document.startViewTransition(() => flushSync(fn)).finished.finally(() => delete root.dataset.vt)
}

/** Tooltip das barras: nas pontas do gráfico ancora na borda, para não sair da tela no celular. */
export const tipAt = (i: number, n: number) => (i < n / 4 ? 'left-0' : i >= (n * 3) / 4 ? 'right-0' : 'left-1/2 -translate-x-1/2')

export const errorText = (e: unknown) =>
  e instanceof ApiError ? (e.errors.length ? e.errors : [e.message]).join(' · ') : 'Algo deu errado. Tente novamente.'

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="grid content-start gap-2">
      <span className="text-[13px] font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="text-[12px] text-muted">{hint}</span>}
    </label>
  )
}

/** Doherty: em vez de "Carregando...", o esqueleto do que vem (a pessoa já vê a forma da tela). */
export function Loading({ rows = 3, className = 'h-16', label = 'Carregando' }: { rows?: number; className?: string; label?: string }) {
  return (
    <div role="status" aria-label={label} className="grid gap-3">
      {Array.from({ length: rows }, (_, i) => <div key={i} className={`skeleton rounded-[20px] ${className}`} style={{ opacity: 1 - i * 0.2 }} />)}
    </div>
  )
}

export function Errors({ text }: { text: string }) {
  if (!text) return null
  return (
    <p key={text} role="alert" className="shake flex items-start gap-2 rounded-[12px] border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-500 dark:text-red-400">
      <WarningCircle size={18} weight="bold" className="mt-px shrink-0" aria-hidden="true" />
      {text}
    </p>
  )
}

/** Marca: o "VM" do favicon (fundo preto, funciona como app icon nos dois temas) + nome em texto. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <img src="/favicon.png" alt="" width={size} height={size} className="rounded-[9px]" />
      <span className="text-[19px] font-semibold tracking-tight text-ink">
        Voren<span className="text-accent">Me</span>
      </span>
    </span>
  )
}

/** Seção recolhível (<details> nativo). `badge` aparece à direita: "Opcional", "2 cupons"...
 *  `highlight`: seção que queremos que a pessoa note (borda e ícone na cor de destaque). */
export function Section({ id, icon, title, description, badge, defaultOpen = true, hidden, highlight, children }: {
  id: string; icon: ReactNode; title: string; description?: string; badge?: string; defaultOpen?: boolean; hidden?: boolean; highlight?: boolean; children: ReactNode
}) {
  return (
    <details id={id} open={defaultOpen} hidden={hidden} className={`tile group/s scroll-mt-36 ${highlight ? '!border-accent/40 ring-4 ring-accent/8' : ''}`}>
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-[20px] p-4 outline-none sm:p-5 focus-visible:ring-2 focus-visible:ring-accent sm:px-6 [&::-webkit-details-marker]:hidden">
        <span className={`grid size-9 shrink-0 place-items-center rounded-full ${highlight ? 'bg-accent text-accent-fg' : 'bg-accent/12 text-accent'}`}>{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">{title}</span>
          {description && <span className="block truncate text-[13px] text-muted">{description}</span>}
        </span>
        {badge && <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-medium ${highlight ? 'bg-accent/12 font-semibold text-accent' : 'bg-surface-2 text-muted'}`}>{badge}</span>}
        <CaretDown size={16} weight="bold" aria-hidden="true" className="shrink-0 text-muted transition-transform duration-500 ease-spring group-open/s:rotate-180" />
      </summary>
      <div className="@container border-t border-line px-4 pt-5 pb-6 sm:px-6">{children}</div>
    </details>
  )
}

/** Miniatura de um link de imagem; some se o link estiver vazio ou quebrado. */
export function Thumb({ src, className, fallback }: { src?: string; className: string; fallback: ReactNode }) {
  const [broken, setBroken] = useState('')
  const ok = !!src && /^(https?:\/\/|\/)/.test(src) && broken !== src
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden border border-line bg-surface-2 text-muted ${className}`}>
      {ok ? <img src={thumb(src!, 160)} alt="" className="size-full object-cover" onError={() => setBroken(src!)} /> : fallback}
    </span>
  )
}

/** Lista de etiquetas: digite e aperte Enter (ou vírgula) para adicionar; clique no X para tirar. */
export function Tags({ label, hint, value, onChange, placeholder }: {
  label: string; hint?: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string
}) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const t = draft.trim().replace(/,$/, '')
    if (t && !value.includes(t)) onChange([...value, t])
    setDraft('')
  }
  return (
    <div className="grid content-start gap-2">
      <span className="text-[13px] font-medium text-ink">{label}</span>
      <div className="flex flex-wrap items-center gap-1.5 rounded-[12px] border border-line bg-bg p-1.5 focus-within:border-accent">
        {value.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-full bg-surface-2 py-1 pr-1 pl-3 text-[13px]">
            {t}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Remover ${t}`}
              className="hit grid size-5 place-items-center rounded-full text-muted hover:bg-line-strong hover:text-ink pointer-coarse:size-8">
              <X size={11} weight="bold" />
            </button>
          </span>
        ))}
        <input aria-label={label} value={draft} placeholder={value.length ? 'Adicionar mais...' : placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() }
            else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1))
          }}
          onBlur={add}
          className="min-w-[140px] flex-1 bg-transparent px-2 py-1.5 text-[16px] text-ink sm:text-[15px] outline-none placeholder:text-muted/70" />
      </div>
      <span className="text-[12px] text-muted">{hint ?? 'Digite e aperte Enter para adicionar.'}</span>
    </div>
  )
}

/** Foto: enviar do aparelho (clique ou arrastar) ou colar um link. */
type Frame = { focal?: string; zoom?: number; fit?: 'contain' }

/** Formato em que cada estilo mostra a foto. Espelha o aspect-ratio do .id-card em index.css
    (padrão 4:5; tinta/clinica 1:1; leve 4:3; sereno 10:11; forte 21:9 só no computador; simples é o círculo do SimpleCard). Mudou lá, muda aqui. */
export interface PhotoSpec { aspect: string; ratio: number; shape: string; px: string; note?: string; round?: boolean }
const VERTICAL: PhotoSpec = { aspect: 'aspect-[4/5]', ratio: 4 / 5, shape: 'vertical (4:5)', px: '1080 × 1350 px' }
const SQUARE: PhotoSpec = { aspect: 'aspect-square', ratio: 1, shape: 'quadrada (1:1)', px: '1080 × 1080 px' }
export const PHOTO_SPEC: Record<Style, PhotoSpec> = {
  criador: VERTICAL, atelie: VERTICAL, glam: VERTICAL, sobrio: VERTICAL, oficio: VERTICAL, galeria: VERTICAL, tech: VERTICAL,
  palco: { ...VERTICAL, note: 'Ela fica em duas cores (preto e a cor do cartão): foto com bastante contraste fica melhor.' },
  leve: { aspect: 'aspect-[4/3]', ratio: 4 / 3, shape: 'horizontal (4:3)', px: '1440 × 1080 px', note: 'O nome fica numa faixa na cor do cartão, abaixo da foto.' },
  sereno: { aspect: 'aspect-[10/11]', ratio: 10 / 11, shape: 'quase quadrada (10:11)', px: '1080 × 1188 px', note: 'Aparece em arco, com o nome abaixo da foto.' },
  tinta: SQUARE, clinica: SQUARE,
  forte: { ...VERTICAL, note: 'No computador ela vira uma faixa larga e baixa: deixe o rosto no centro da foto.' },
  simples: { ...SQUARE, round: true, note: 'Aparece pequena e redonda: use um close do rosto.' },
}
/** Imagem do destaque (FeaturedTile): 16:9 no computador, 4:3 no celular. */
export const FEATURED_SPEC: PhotoSpec = { aspect: 'aspect-video', ratio: 16 / 9, shape: 'horizontal (16:9)', px: '1600 × 900 px', note: 'No celular as laterais aparecem um pouco cortadas.' }

/** O tamanho ideal fica visível antes mesmo de enviar a foto. */
export function PhotoHint({ spec, style }: { spec: PhotoSpec; style?: string }) {
  return (
    <p className="mt-1.5 text-[12px] text-muted">
      <strong className="font-semibold text-ink">Tamanho ideal{style && ` no estilo ${style}`}: {spec.px}</strong>, foto {spec.shape}.{spec.note && ` ${spec.note}`}
    </p>
  )
}
const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)))

/** Enquadrar a foto: arrastar move, o controle de tamanho aproxima, "Foto inteira" não corta nada.
    Mesma proporção e o mesmo photoStyle do cartão, então o que se vê aqui é o que vai ao ar. */
export function PhotoFrame({ src, value, onChange, spec, fallback = '50% 50%' }: {
  src: string; value: Frame; onChange: (f: Frame) => void; spec: PhotoSpec; fallback?: string
}) {
  // Proporção da foto enviada: se for muito diferente da do estilo, avisa que ela vai ser cortada.
  const [natural, setNatural] = useState(0)
  const kind = (r: number) => (r > 1.05 ? 'horizontal' : r < 0.95 ? 'vertical' : 'quadrada')
  const off = natural > 0 && Math.abs(Math.log(natural / spec.ratio)) > 0.2
  const [x, y] = (value.focal ?? fallback).split(' ').map(parseFloat)
  const zoom = value.zoom ?? 1
  const whole = value.fit === 'contain'
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null)
  const move = (nx: number, ny: number) => onChange({ ...value, focal: `${clamp(nx)}% ${clamp(ny)}%` })
  // Arrastar a foto para a direita revela a esquerda (focal diminui); na foto inteira ela anda junto com o dedo.
  // ponytail: sensibilidade aproximada pela largura da área, sem medir a imagem; basta para enquadrar.
  const dir = whole ? 1 : -1
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const r = e.currentTarget.getBoundingClientRect()
    move(d.x + (dir * (e.clientX - d.px) * 100) / r.width / zoom, d.y + (dir * (e.clientY - d.py) * 100) / r.height / zoom)
  }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]
    if (!k) return
    e.preventDefault()
    move(x - dir * k[0], y - dir * k[1])
  }
  return (
    <div className="grid gap-3">
      <div role="slider" tabIndex={0} aria-label="Posição da foto. Use as setas para mover." aria-valuetext={`${x}% horizontal, ${y}% vertical`}
        className={`relative w-full max-w-[260px] cursor-grab touch-none overflow-hidden rounded-[14px] bg-surface-2 select-none active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-accent ${spec.aspect} ${spec.round ? '!rounded-full max-w-[200px]' : ''}`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { px: e.clientX, py: e.clientY, x, y } }}
        onPointerMove={onMove} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)} onKeyDown={onKey}>
        <img src={thumb(src, 640)} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full" style={photoStyle(value, fallback)}
          onLoad={(e) => setNatural(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} />
        <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[11px] font-medium text-white">
          <ArrowsOutCardinal size={12} weight="bold" aria-hidden="true" /> Arraste para ajustar
        </span>
      </div>
      {off && !whole && (
        <p className="flex max-w-[360px] items-start gap-1.5 text-[12px] text-amber-700">
          <WarningCircle size={15} weight="bold" className="mt-px shrink-0" aria-hidden="true" />
          Sua foto é {kind(natural)} e aqui ela aparece {spec.shape}, então uma parte fica de fora. Arraste para escolher o que mostrar ou marque "Foto inteira".
        </p>
      )}
      <label className="grid max-w-[260px] gap-1.5 text-[13px] font-medium">
        <span className="flex justify-between">Tamanho <span className="text-muted tabular-nums">{Math.round(zoom * 100)}%</span></span>
        <input type="range" min={1} max={3} step={0.05} value={zoom} disabled={whole} className="accent-accent disabled:opacity-40"
          onChange={(e) => onChange({ ...value, zoom: Number(e.target.value) === 1 ? undefined : Number(e.target.value) })} />
      </label>
      <div className="flex flex-wrap gap-2">
        <label className={`${secondary} cursor-pointer py-2 text-[13px]`}>
          <input type="checkbox" className="accent-accent" checked={whole}
            onChange={(e) => onChange({ ...value, fit: e.target.checked ? 'contain' : undefined, zoom: undefined })} />
          Foto inteira, sem cortar
        </label>
        <button type="button" className={`${secondary} py-2 text-[13px]`} disabled={!value.focal && !value.zoom && !whole}
          onClick={() => onChange({ focal: undefined, zoom: undefined, fit: undefined })}>Centralizar</button>
      </div>
    </div>
  )
}

export function ImagePicker({ value, onChange, onError, thumbClass, fallback, max }: {
  value: string; onChange: (url: string) => void; onError: (msg: string) => void
  thumbClass: string; fallback: ReactNode; max?: number
}) {
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const [link, setLink] = useState(false)
  const send = async (file?: File) => {
    if (!file || busy) return
    setBusy(true)
    try {
      onChange(await uploadImage(file, max))
      onError('')
    } catch (e) {
      onError(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="grid gap-2">
      <div onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files[0]) }}
        className={`flex items-center gap-3 rounded-[12px] border border-dashed p-2 transition-colors ${over ? 'border-accent bg-accent/5' : 'border-line-strong'}`}>
        <Thumb src={value} className={thumbClass} fallback={busy ? <CircleNotch size={18} className="animate-spin" aria-hidden="true" /> : fallback} />
        <div className="min-w-0 flex-1">
          <label className={`${secondary} cursor-pointer py-2 ${busy ? 'pointer-events-none opacity-50' : ''}`}>
            <UploadSimple size={15} weight="bold" aria-hidden="true" /> {busy ? 'Enviando...' : value ? 'Trocar foto' : 'Enviar foto'}
            <input type="file" accept="image/*" className="sr-only" disabled={busy}
              onChange={(e) => { send(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          <p className="mt-1 hidden text-[12px] text-muted sm:block">ou arraste a imagem para cá</p>
        </div>
        <button type="button" onClick={() => setLink((v) => !v)} className="shrink-0 px-2 text-[12px] font-medium text-muted underline-offset-2 hover:text-ink hover:underline">
          {link ? 'Fechar' : 'Usar link'}
        </button>
      </div>
      {link && <input type="url" placeholder="https://" aria-label="Link da imagem" className={input} value={value} onChange={(e) => onChange(e.target.value)} />}
    </div>
  )
}

/** Confirmação em modal (substitui o confirm() nativo). Esc ou clique fora = cancelar. */
/** Copia o link com confirmação passageira. Sem área de transferência (http, navegador antigo): seleciona o
 *  texto do link na tela, para a pessoa copiar com Ctrl/Cmd+C (abrir aba aqui seria bloqueado como pop-up). */
export function useCopyLink(url: string) {
  const [done, setDone] = useState(false)
  const [failed, setFailed] = useState(false)
  const copy = async (e?: { currentTarget: Element }) => {
    const ok = await navigator.clipboard?.writeText(url).then(() => true, () => false)
    if (!ok) {
      const text = e?.currentTarget.closest('[data-copy]')?.querySelector('[data-url]')
      if (text) getSelection()?.selectAllChildren(text)
      setFailed(true)
      setTimeout(() => setFailed(false), 2400)
      return
    }
    setDone(true)
    setTimeout(() => setDone(false), 1600)
  }
  return { done, failed, copy }
}

export function ask({ title, text, confirm = 'Confirmar', cancel = 'Cancelar', danger = false, icon, extra }: {
  title: string; text: string; confirm?: string; cancel?: string; danger?: boolean; icon?: ReactNode; extra?: ReactNode
}): Promise<boolean> {
  return new Promise((resolve) => {
    const host = document.body.appendChild(document.createElement('div'))
    const root = createRoot(host)
    let answer = false
    const mount = (d: HTMLDialogElement | null) => {
      if (!d || d.open) return
      d.addEventListener('close', () => {
        resolve(answer)
        setTimeout(() => { root.unmount(); host.remove() })
      }, { once: true })
      d.showModal()
    }
    const done = (v: boolean) => (e: { currentTarget: Element }) => {
      answer = v
      e.currentTarget.closest('dialog')!.close()
    }
    root.render(
      <dialog ref={mount} className="qr-dialog w-[420px]" aria-labelledby="ask-title" aria-describedby="ask-text"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="tile p-6 sm:p-7">
          <span className={`mb-4 grid size-11 place-items-center rounded-full ${danger ? 'bg-red-500/12 text-red-500' : 'bg-accent/12 text-accent'}`}>
            {icon ?? <WarningCircle size={22} weight="bold" aria-hidden="true" />}
          </span>
          <h2 id="ask-title" className="text-[17px] font-semibold tracking-tight">{title}</h2>
          <p id="ask-text" className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
          {extra}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" autoFocus className={secondary} onClick={done(false)}>{cancel}</button>
            <button type="button" onClick={done(true)}
              className={danger ? `${secondary} border-red-500 bg-red-500 text-white hover:border-red-600 hover:bg-red-600` : primary}>
              {confirm}
            </button>
          </div>
        </div>
      </dialog>,
    )
  })
}
