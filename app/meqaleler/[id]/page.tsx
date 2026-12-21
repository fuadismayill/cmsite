import {notFound} from "next/navigation"
import {Post,Unavailable} from "@/components/site-content"
import {articles} from "@/lib/public-content"

type Props={params:Promise<{id:string}>}

async function lookup({params}:Props){
  const {id}=await params
  const {items,failed}=await articles()
  const item=items.find(i=>i.id===id)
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
  return <Post item={item} items={items}/>
}
