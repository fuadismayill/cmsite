import "server-only"
import {cache} from "react"
import {connection} from "next/server"
import {database} from "@/lib/portal"

export type Entry={
  id:string
  kind:string
  title:string
  title_en:string
  body:string
  body_en:string
  price:number|null
  link:string|null
}
export type Article=Pick<Entry,"id"|"title"|"title_en"|"body"|"body_en">&{
  category:string
  category_en:string
  published_at:string
}

export const entries=cache(async()=>{
  await connection()
  const {data,error}=await database().from("site_entries")
    .select("id,kind,title,title_en,body,body_en,price,link")
    .eq("published",true).order("position").order("id").abortSignal(AbortSignal.timeout(6000))
  return {items:(data??[]) as Entry[],failed:Boolean(error)}
})

export const articles=cache(async(limit=1000)=>{
  await connection()
  const {data,error}=await database().from("portal_articles")
    .select("id,title,body,title_en,body_en,category,category_en,published_at")
    .eq("published",true).order("published_at",{ascending:false}).limit(limit).abortSignal(AbortSignal.timeout(6000))
  return {items:(data??[]) as Article[],failed:Boolean(error)}
})
