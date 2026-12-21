import { GlassInput } from '@/components/liquid-glass/glass-input'
import { toast } from '@/components/liquid-glass/glass-toast'
import { t } from '@/i18n'

/** A password box, named for screen readers by the same words it shows. Read it from its form by `name`. */
export function PasswordField({ name, label, className = 'w-full', autoFocus }: { name: string; label: string; className?: string; autoFocus?: boolean }) {
  return <GlassInput name={name} type="password" required autoFocus={autoFocus} aria-label={label} placeholder={label} clearable={false} className={className} />
}

/** Whether the form's `confirm` box holds something else than its `name` one; if so, says it. */
export function passwordsDiffer(form: FormData, name: string) {
  if (form.get(name) === form.get('confirm')) return false
  toast.error(t.passwordsDiffer)
  return true
}
