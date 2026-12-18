// One silhouette, three independent layers. The mark stays visible before
// hydration and needs neither a WebGL context nor a downloaded model.
const mark = 'M-109 -185H-48V-108H48V-185H109V-108H185V-48H109V48H185V108H109V185H48V108H-48V185H-109V108H-185V48H-109V-48H-185V-108H-109Z M-48 -48V48H48V-48Z';
export default function HashModel() {
  return <svg className="hd-object" viewBox="-315 -285 630 600" aria-hidden="true">
    <defs>
      <path id="hd-cut" d={mark} fillRule="evenodd" strokeLinejoin="round" strokeWidth="8"/>
      <linearGradient id="hd-face" x2=".85" y2="1">
        <stop stopColor="#939393"/><stop offset=".25" stopColor="#404041"/>
        <stop offset=".55" stopColor="#151515"/><stop offset=".8" stopColor="#383838"/><stop offset="1" stopColor="#090909"/>
      </linearGradient>
      <linearGradient id="hd-edge">
        {['#111','#676767','#191919','#070707','#505050','#090909','#343434','#101010'].map((c,i) =>
          <stop key={i} stopColor={c} offset={i/7}/>)}
      </linearGradient>
      <linearGradient id="hd-orange"><stop stopColor="#ff916a"/><stop offset=".6" stopColor="#ff602e"/><stop offset="1" stopColor="#df3e09"/></linearGradient>
      <radialGradient id="hd-shadow"><stop stopOpacity=".28"/><stop offset="1" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cy="237" rx="250" ry="48" fill="url(#hd-shadow)"/>
    {[0,1,2].map(layer => <g key={layer} className={'hd-layer layer-' + layer}>
      <g transform={'translate(0 '+ (54 - layer*66) +')'}>
        {Array.from({length:17},(_,i) => {
          const paint = layer === 1 ? 'hd-orange' : i===16 ? 'hd-face' : 'hd-edge';
          return <use key={i} href="#hd-cut" transform={'translate(0 '+(32-2*i)+') matrix(.87 -.43 .67 .56 0 0)'}
            fill={'url(#'+paint+')'} stroke={'url(#'+paint+')'}/>;
        })}
        <path d={mark} transform="matrix(.87 -.43 .67 .56 0 0)" fill="none" stroke="#fff" opacity=".24" style={{strokeWidth:1}}/>
      </g>
    </g>)}
  </svg>;
}
