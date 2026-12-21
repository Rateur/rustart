import { toast } from '@/components/liquid-glass/glass-toast'
import { message } from '@/i18n'

/** `promise.catch(report)`: an error from the Rust core, shown in the interface's words. */
export const report = (error: unknown) => toast.error(message(error))

/** A toast from one of the interface's `{ title, description }` texts, such as `t.hidden(name)`. */
export const notify = (kind: 'success' | 'info', { title, description }: { title: string; description: string }) => toast[kind](title, { description })
