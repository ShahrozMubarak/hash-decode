// Fixed public labels only. Never announce admin/API routes or arbitrary URL input.
const labels: Record<string,string> = {"/":"Home","/about":"About","/blog":"Articles","/contact":"Contact","/expertise":"Expertise","/portfolio":"Projects","/privacy":"Privacy","/services":"Services","/studio":"Studio","/work":"Work","/portfolio/cadillac-showroom":"Formula One Concept","/portfolio/octo-hive":"Octo Hive"};
export function publicRouteLabel(path: string|null|undefined): string|null {
 if(!path || !path.startsWith("/") || path.startsWith("//"))return null;
 const normalized=path.replace(/\/+$/,"")||"/";
 if(Object.hasOwn(labels,normalized))return labels[normalized];
 if(/^\/portfolio\/[a-z0-9-]+$/i.test(normalized))return "project";
 if(/^\/blog\/[a-z0-9-]+$/i.test(normalized))return "article";
 if(/^\/(?:lab|work)\/[a-z0-9-]+$/i.test(normalized))return "studio concept";
 return null;
}
