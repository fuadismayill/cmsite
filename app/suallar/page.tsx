import {Section} from "@/components/site-content"
import {entries} from "@/lib/public-content"

export const metadata={title:"Tez-tez verilən suallar · Çinarə Məmmədova"}

export default async function Page(){
  const content=await entries()
  return <Section slug="suallar" {...content}/>
}
