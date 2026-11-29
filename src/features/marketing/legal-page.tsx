import { PageIntro } from './ui'

/** Página legal com o aviso de PLACEHOLDER bem visível. */
export function LegalPage({
  title,
  placeholder,
  paragraphs,
}: {
  title: string
  placeholder: string
  paragraphs: string[]
}) {
  return (
    <main>
      <PageIntro title={title} intro="" />
      <div className="mx-auto w-full max-w-3xl space-y-5 px-5 pb-10">
        <p
          role="note"
          className="rounded-md border border-dashed border-primary p-4 text-sm font-semibold"
        >
          {placeholder}
        </p>
        {paragraphs.map((p) => (
          <p key={p} className="leading-relaxed">
            {p}
          </p>
        ))}
      </div>
    </main>
  )
}
