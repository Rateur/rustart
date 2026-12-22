import { createInputController, type InputController } from '@ui-sdk/react/input'
import { useRef, useState } from 'react'

import { GlassDialog, GlassDialogClose, GlassDialogContent, GlassDialogTitle } from '@/components/liquid-glass/glass-dialog'
import { GlassInput, type GlassInputProps } from '@/components/liquid-glass/glass-input'
import { t } from '@/i18n'
import { onPad } from '@/navigation'

type PadInputProps = Omit<GlassInputProps, 'controller'> & { 'aria-label': string }

/** A text box a controller can fill too: confirmed with one, it opens its keys. */
export function PadInput(props: PadInputProps) {
  const [field] = useState(createInputController)
  const box = useRef<HTMLInputElement>(null)
  const [typing, setTyping] = useState(false)
  return (
    <>
      <GlassInput {...props} ref={box} controller={field} onClick={() => onPad() && setTyping(true)} />
      <GlassDialog open={typing} onOpenChange={setTyping}>
        <GlassDialogContent className="w-[min(40rem,calc(100%-2rem))]! gap-2!" finalFocus={() => box.current}>
          <GlassDialogTitle>{props['aria-label']}</GlassDialogTitle>
          <Keys field={field} secret={props.type === 'password'} />
        </GlassDialogContent>
      </GlassDialog>
    </>
  )
}

const KEY = 'h-11 min-w-0 flex-1 cursor-pointer rounded-[14px] bg-white/10 text-lg font-medium outline-none hover:bg-white/20 aria-pressed:bg-white aria-pressed:text-black'

/** The keys write into the box as they are pressed: closing them, whichever way, keeps the text. */
function Keys({ field, secret }: { field: InputController; secret: boolean }) {
  const [text, setText] = useState(field.getValue)
  const [upper, setUpper] = useState(false)
  const [symbols, setSymbols] = useState(false)
  const write = (next: string) => {
    field.setValue(next)
    setText(next)
  }
  return (
    <>
      <p className="mb-1 h-11 truncate rounded-[14px] bg-black/30 px-4 text-xl leading-11">{secret ? '•'.repeat(text.length) : text}</p>
      {(symbols ? t.keys.symbols : t.keys.letters).map((row) => (
        <div key={row} className="flex gap-1.5">
          {[...(upper ? row.toUpperCase() : row)].map((key) => (
            <button key={key} type="button" className={KEY} onClick={() => write(text + key)}>{key}</button>
          ))}
        </div>
      ))}
      <div className="mt-1 flex gap-1.5">
        <button type="button" className={KEY} aria-pressed={upper} onClick={() => setUpper(!upper)}>{t.keys.upper}</button>
        <button type="button" className={KEY} aria-pressed={symbols} onClick={() => setSymbols(!symbols)}>{t.keys.other}</button>
        <button type="button" className={KEY} onClick={() => write(`${text} `)}>{t.keys.space}</button>
        <button type="button" className={KEY} onClick={() => write([...text].slice(0, -1).join(''))}>{t.keys.erase}</button>
        <GlassDialogClose variant="solid" className="h-11! flex-1 bg-white! text-neutral-900!">{t.done}</GlassDialogClose>
      </div>
    </>
  )
}
