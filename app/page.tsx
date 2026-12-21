import {Home} from "@/components/site-content"
import {entries,articles} from "@/lib/public-content"

export default async function Page(){
  const [content,posts]=await Promise.all([entries(),articles(3)])
  return <Home items={content.items} failed={content.failed} posts={posts.items}/>
}
