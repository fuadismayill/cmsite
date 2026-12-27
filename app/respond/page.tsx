import {PageTitle} from "@/components/site-content"
import {Surveys} from "@/components/surveys"
import {FormsReleaseNotes} from "@/components/forms-release-notes"

export const metadata={title:"CM Forms",robots:{index:false,follow:false}}
export default function Respond(){
  return <main className="cm-portal mx-auto min-h-dvh max-w-2xl px-5 py-8">
    <PageTitle>CM Forms</PageTitle>
    <Surveys/>
    <FormsReleaseNotes/>
  </main>
}
