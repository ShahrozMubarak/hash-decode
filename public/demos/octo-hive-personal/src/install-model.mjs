// Eligibility is separate from the user gesture that alone can call a real install prompt.
export function installPresentation({installed=false,dismissed=false,mobile=false,secure=false,native=false,ua='',touchPoints=0,platform='' }={}){
 if(installed||dismissed||!mobile||!secure)return 'hidden';
 if(native)return 'native';
 const ios=/iPhone|iPad|iPod/i.test(ua)||(platform==='MacIntel'&&touchPoints>1);
 const safari=/Safari/i.test(ua)&&!/CriOS|FxiOS|EdgiOS|OPiOS|GSA|DuckDuckGo/i.test(ua);
 if(ios&&safari)return 'ios';
 if(/Android/i.test(ua)&&/Chrome\//i.test(ua)&&!/SamsungBrowser|EdgA|OPR|; wv\)|FBAN|FBAV|Instagram/i.test(ua))return 'android';
 return 'hidden';
}
export function installPreferenceKey(path, demo){return 'octo-hive-install-dismissed:'+path+(demo?'demo':'personal')}
// Only an actual browser-supplied event is used, never a simulated install.
export async function requestInstall(event){if(!event||typeof event.prompt!=='function')return 'unavailable';try{await event.prompt();const choice=await event.userChoice;return choice?.outcome==='accepted'?'accepted':'dismissed'}catch{return 'unavailable'}}
