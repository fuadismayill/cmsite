import {Surveys} from "@/components/surveys"

export const metadata={title:"CM Forms",robots:{index:false,follow:false}}
export default function Respond(){
  return <main className="mx-auto grid min-h-dvh max-w-2xl content-start gap-6 px-4 py-12">
    <h1 className="text-3xl font-semibold tracking-tight">CM Forms</h1>
    <Surveys/>
  </main>
}
