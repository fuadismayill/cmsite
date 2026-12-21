import {notFound} from "next/navigation"
import {Service,Unavailable} from "@/components/site-content"
import {entries} from "@/lib/public-content"

type Props={params:Promise<{id:string}>}

async function lookup({params}:Props){
  const {id}=await params
  const {items,failed}=await entries()
  const item=items.find(i=>i.id===id&&i.kind==="service")
  if(!item&&!failed)notFound()
  return {item,items}
}

export async function generateMetadata(props:Props){
  const {item}=await lookup(props)
  return {title:(item?.title??"CM")+" · Çinarə Məmmədova",description:item?.body.slice(0,155)}
}

export default async function Page(props:Props){
  const {item,items}=await lookup(props)
  if(!item)return <Unavailable/>
  return <Service item={item} items={items}/>
}
