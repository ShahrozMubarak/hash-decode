import type {Metadata} from 'next';
export function validOrigin(value:unknown){
  try{
    const url=new URL(String(value));
    return url.protocol==='https:' && !url.username && !url.password && url.pathname==='/' && !url.search && !url.hash ? url.origin : '';
  }catch{return '';}
}
export const origin=validOrigin(process.env.SITE_ORIGIN);
/** Keep meaningful titles intact, adding the studio name only when it is absent. */
export function publicTitle(title:string){
 const clean=title.trim().replace(/\s+/g,' ');
 return /\bHash Decode\b/i.test(clean)?clean:clean+' | Hash Decode';
}
export function meta(title:string,description:string,path:string,artwork?:string):Metadata {
 const fullTitle=publicTitle(title);
 const summary=description.trim().replace(/\s+/g,' ');
 // Use known same-origin raster artwork; SVG concepts fall back to the studio's PNG card.
 const socialImage=artwork&&/^\/[a-z0-9/_-]+\.(?:png|jpe?g|webp)$/i.test(artwork)?artwork:undefined;
 const canonical=origin ? new URL(path,origin).href : undefined;
 
 return {
   title:fullTitle,
   description:summary,
   alternates:{canonical},
   openGraph:{
      title:fullTitle,
      description:summary,
     url:canonical,
     siteName:'Hash Decode',
     type:'website',
     ...(origin?{images:[socialImage?{url:origin+socialImage,alt:title}:{url:origin+'/studio-og.png',width:1200,height:630,alt:'Hash Decode software design and engineering studio'}]}:{})
   },
   twitter:{
     card:'summary_large_image',
     title:fullTitle,
     description:summary,
     ...(origin?{images:[origin+(socialImage||'/studio-og.png')]}:{})
   },
   ...(!origin?{robots:{index:false,follow:false}}:{})
 };
}
