import katex from 'katex'
import { Fragment, memo } from 'react'

const render = (tex: string, display = false) => katex.renderToString(tex, { throwOnError: false, displayMode: display, strict: false })

export const Tex = memo(({ children, display }: { children: string; display?: boolean }) => (
  <span className="tex" dangerouslySetInnerHTML={{ __html: render(children, display) }} />
))

const inline = (text: string) =>
  text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((s, i) =>
    s.startsWith('`') ? <Tex key={i}>{s.slice(1, -1)}</Tex>
    : s.startsWith('**') ? <strong key={i}>{s.slice(2, -2)}</strong>
    : <Fragment key={i}>{s}</Fragment>)

/** Content markup: `latex`, **bold**, blank line for a new paragraph. A paragraph that is only one formula is set on its own line. */
export const Inline = memo(({ children }: { children: string }) => <>{inline(children)}</>)
export const Rich = memo(({ children }: { children: string }) => (
  <div className="rich">
    {children.split('\n\n').map((p, i) => {
      const solo = /^`([^`]+)`$/.exec(p.trim())
      return solo ? <div key={i} className="formula"><Tex>{solo[1]!}</Tex></div> : <p key={i}>{p.split('\n').map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l)}</Fragment>)}</p>
    })}
  </div>
))
