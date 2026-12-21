import {Blog} from "@/components/site-content"
import {articles} from "@/lib/public-content"

export const metadata={title:"Bloq · Çinarə Məmmədova"}
export default async function Page(){
  const posts=await articles()
  return <Blog {...posts}/>
}
