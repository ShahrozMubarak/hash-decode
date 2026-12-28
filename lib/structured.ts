import {capabilities} from './landing-content';
export function studioSchema(origin:string,area:string){
 // The root layout owns the single Organization entity and verified founder credits.
 const organization={'@id':origin+'/#organization'};
 return {'@context':'https://schema.org','@graph':[
  {'@type':'WebSite','@id':origin+'/#website',name:'Hash Decode',url:origin,publisher:{'@id':organization['@id']}},
  {'@type':'ProfessionalService','@id':origin+'/#services',name:'Hash Decode',url:origin+'/services',image:origin+'/studio-og.png',parentOrganization:{'@id':organization['@id']},...(area?{areaServed:area}:{}),hasOfferCatalog:{'@type':'OfferCatalog',name:'Software design and engineering services',itemListElement:capabilities.map(([,name,description])=>({'@type':'Offer',itemOffered:{'@type':'Service',name,description}}))}}
 ]};
}
export const safeJson=(data:unknown)=>JSON.stringify(data).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
