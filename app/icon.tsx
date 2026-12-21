import {ImageResponse} from "next/og"

export const size={width:512,height:512}
export const contentType="image/png"
export default function Icon(){
  return new ImageResponse(<div style={{display:"flex",alignItems:"center",justifyContent:"center",width:"100%",height:"100%",background:"linear-gradient(140deg,#ffe8ef,#c4caff,#adf3f1)",color:"#1f3556",fontSize:184,fontWeight:800}}>CM</div>,size)
}
