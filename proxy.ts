import {NextResponse, type NextRequest} from "next/server"

export function proxy(request: NextRequest) {
  if(request.nextUrl.hostname !== "forms.chinaramammadova.com") return NextResponse.next()
  const url=request.nextUrl.clone()
  url.pathname="/respond"
  return NextResponse.redirect(url)
}
export const config={matcher:["/"]}
