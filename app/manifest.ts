import type {MetadataRoute} from "next"
import {headers} from "next/headers"

export default async function manifest():Promise<MetadataRoute.Manifest>{
  const forms=(await headers()).get("host")==="forms.chinaramammadova.com"
  return {
    name:forms?"CM Forms":"Çinarə Məmmədova",short_name:forms?"CM Forms":"CM",
    start_url:forms?"/respond":"/",scope:"/",display:"standalone",lang:"az",
    theme_color:"#fbf1f3",background_color:"#fbf1f3",
    icons:[{src:"/icon",sizes:"512x512",type:"image/png"}],
    shortcuts:forms?[]:[{name:"Görüş",url:"/gorus"},{name:"Şəxsi kabinet",url:"/kabinet"}],
  }
}
