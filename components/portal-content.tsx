"use client"

import type { ReactNode } from "react"
import { PageTitle } from "./site-content"

export function Screen({ title, description, children }: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className="cm-journal cm-portal">
      <PageTitle description={description}>{title}</PageTitle>
      {children}
    </div>
  )
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="cm-section">
      <h2 className="cm-serif text-3xl sm:text-4xl">{title}</h2>
      <div className="grid min-w-0 content-start gap-5">{children}</div>
    </section>
  )
}

export const fieldStyle = "grid min-w-0 gap-2 text-sm font-medium"
