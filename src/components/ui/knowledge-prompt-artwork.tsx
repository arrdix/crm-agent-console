import { Bot, CheckCircle2, Database, FileText, Search, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

type KnowledgePromptArtworkProps = {
    variant: 'empty' | 'success'
}

export function KnowledgePromptArtwork({ variant }: KnowledgePromptArtworkProps) {
    const isSuccess = variant === 'success'

    return (
        <div
            aria-hidden="true"
            className={cn(
                'knowledge-artwork relative mx-auto mb-5 h-36 w-full overflow-hidden rounded-lg border p-4',
                isSuccess ? 'border-white/5 bg-secondary-soft' : 'border-white/5 bg-secondary-soft',
            )}
        >
            <span
                className={cn(
                    'knowledge-artwork-orbit absolute left-1/2 top-4 h-24 w-24 -translate-x-1/2 rounded-full border border-dashed',
                    isSuccess ? 'border-[var(--success-border)]' : 'border-[var(--accent-border)]',
                )}
            />
            <span className="knowledge-artwork-spark knowledge-artwork-spark-a absolute left-9 top-8">
                <Sparkles
                    className={cn(
                        'size-4',
                        isSuccess ? 'text-[var(--success)]' : 'text-[var(--accent)]',
                    )}
                />
            </span>
            <span className="knowledge-artwork-spark knowledge-artwork-spark-b absolute right-10 top-12">
                <Sparkles className="size-3.5 text-[var(--purple)]" />
            </span>
            <span className="knowledge-artwork-spark knowledge-artwork-spark-c absolute bottom-8 left-14">
                <Sparkles className="size-3 text-[var(--blue)]" />
            </span>

            <div className="relative mx-auto flex h-full max-w-[250px] items-center justify-center">
                <div className="knowledge-artwork-card knowledge-artwork-card-left absolute left-2 top-11 w-24 rounded-md border border-[var(--border-strong)] bg-[var(--surface-raised)] p-2 shadow-[0_14px_36px_rgba(0,0,0,0.2)]">
                    <div className="mb-2 flex items-center gap-1.5">
                        <span className="flex size-5 items-center justify-center rounded bg-[var(--accent-soft)] text-[var(--accent)]">
                            <FileText className="size-3" />
                        </span>
                        <span className="h-1.5 w-10 rounded-full bg-[var(--border-strong)]" />
                    </div>
                    <span className="mb-1 block h-1 rounded-full bg-[var(--border-strong)]" />
                    <span className="block h-1 w-2/3 rounded-full bg-[var(--border-strong)]" />
                </div>

                <div
                    className={cn(
                        'knowledge-artwork-center relative z-10 flex size-20 items-center justify-center rounded-lg border shadow-[0_18px_48px_rgba(0,0,0,0.28)]',
                        isSuccess
                            ? 'border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success)]'
                            : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]',
                    )}
                >
                    {isSuccess ? (
                        <CheckCircle2
                            className="knowledge-artwork-check size-9"
                            strokeWidth={1.8}
                        />
                    ) : (
                        <Database className="knowledge-artwork-database size-9" strokeWidth={1.8} />
                    )}
                </div>

                <div className="knowledge-artwork-card knowledge-artwork-card-right absolute right-2 top-9 w-24 rounded-md border border-[var(--border-strong)] bg-[var(--surface-raised)] p-2 shadow-[0_14px_36px_rgba(0,0,0,0.2)]">
                    <div className="mb-2 flex items-center gap-1.5">
                        <span
                            className={cn(
                                'flex size-5 items-center justify-center rounded',
                                isSuccess
                                    ? 'bg-[var(--success-soft)] text-[var(--success)]'
                                    : 'bg-[var(--purple-soft)] text-[var(--purple)]',
                            )}
                        >
                            {isSuccess ? <Bot className="size-3" /> : <Search className="size-3" />}
                        </span>
                        <span className="h-1.5 w-9 rounded-full bg-[var(--border-strong)]" />
                    </div>
                    <span
                        className={cn(
                            'mb-1 block h-1 rounded-full',
                            isSuccess ? 'bg-[var(--success-border)]' : 'bg-[var(--accent-border)]',
                        )}
                    />
                    <span className="block h-1 w-1/2 rounded-full bg-[var(--border-strong)]" />
                </div>
            </div>
        </div>
    )
}
