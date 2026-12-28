// Procedural solid glyph contours adapted from the Gemini Neon response.
type ThreeMod=typeof import('three');
type Pt=readonly [number,number];
type GlyphKind='{'|'}'|'['|']'|'('|')'|'<'|'>'|'#'|';'|'$'|'%'|'='|'+';
export function makeGlyphGeometry(T:ThreeMod,kind:GlyphKind){
 const poly=(points:readonly Pt[],mirror=1,skew=0)=>{
  const g=new T.Shape();
  points.forEach(([x,y],i)=>{const px=(x+y*skew)*mirror;i?g.lineTo(px,y):g.moveTo(px,y);});
  return g.closePath();
 };
 const rect=(x0:number,y0:number,x1:number,y1:number)=>poly([[x0,y0],[x1,y0],[x1,y1],[x0,y1]]);
 const s='}])>'.includes(kind)?-1:1;
 const brace=()=>{
  const g=new T.Shape();
  const c=(a:number,b:number,d:number,e:number,x:number,y:number)=>g.bezierCurveTo(a*s,b,d*s,e,x*s,y);
  g.moveTo(.22*s,.5);
  c(-.08,.5,-.14,.4,-.14,.22);c(-.14,.08,-.2,.04,-.3,.03);
  g.lineTo(-.3*s,-.03);c(-.2,-.04,-.14,-.08,-.14,-.22);c(-.14,-.4,-.08,-.5,.22,-.5);
  g.lineTo(.22*s,-.34);c(.06,-.34,.02,-.3,.02,-.22);c(.02,-.08,-.03,-.03,-.11,-.015);
  g.lineTo(-.11*s,.015);c(-.03,.03,.02,.08,.02,.22);c(.02,.3,.06,.34,.22,.34);
  return g.closePath();
 };
 const paren=()=>{
  const g=new T.Shape();g.moveTo(.2*s,.5);
  g.bezierCurveTo(-.26*s,.34,-.26*s,-.34,.2*s,-.5);g.lineTo(.24*s,-.35);
  g.bezierCurveTo(-.04*s,-.22,-.04*s,.22,.24*s,.35);return g.closePath();
 };
 const ring=(x:number,y:number)=>{
  const g=new T.Shape().absarc(x,y,.17,0,Math.PI*2,false);
  g.holes.push(new T.Path().absarc(x,y,.075,0,Math.PI*2,true));return g;
 };
 let shapes:InstanceType<ThreeMod['Shape']>[];
 switch(kind){
  case '{':case '}':shapes=[brace()];break;
  case '(':case ')':shapes=[paren()];break;
  case '[':case ']':shapes=[poly([[.24,.5],[-.22,.5],[-.22,-.5],[.24,-.5],[.24,-.33],[-.04,-.33],[-.04,.33],[.24,.33]],s)];break;
  case '<':case '>':shapes=[poly([[.32,.42],[-.34,.07],[-.34,-.07],[.32,-.42],[.32,-.22],[-.08,0],[.32,.22]],s)];break;
  case '#':{
   const outline:Pt[]=[[-.26,.46],[-.26,.25],[-.44,.25],[-.44,.09],[-.26,.09],[-.26,-.09],[-.44,-.09],[-.44,-.25],[-.26,-.25],[-.26,-.46],[-.1,-.46],[-.1,-.25],[.1,-.25],[.1,-.46],[.26,-.46],[.26,-.25],[.44,-.25],[.44,-.09],[.26,-.09],[.26,.09],[.44,.09],[.44,.25],[.26,.25],[.26,.46],[.1,.46],[.1,.25],[-.1,.25],[-.1,.46]];
   const g=poly(outline,1,.12),hole=new T.Path();
   [[-.1,.09],[.1,.09],[.1,-.09],[-.1,-.09]].forEach(([x,y],i)=>i?hole.lineTo(x+y*.12,y):hole.moveTo(x+y*.12,y));
   g.holes.push(hole.closePath());shapes=[g];break;
  }
  case ';':{
   const dot=new T.Shape().absarc(.02,.28,.13,0,Math.PI*2,false),tail=new T.Shape();
   tail.moveTo(.15,-.06);tail.absarc(.02,-.06,.13,0,Math.PI*1.15,false);
   tail.quadraticCurveTo(-.05,-.26,-.18,-.39);tail.lineTo(-.08,-.48);
   tail.quadraticCurveTo(.16,-.32,.15,-.06);shapes=[dot,tail.closePath()];break;
  }
  case '$':{
   const half:Pt[]=[[.07,.5],[-.07,.5],[-.07,.38],[-.22,.38],[-.3,.3],[-.3,0],[-.22,-.08],[.14,-.08],[.14,-.22],[-.32,-.22],[-.32,-.38],[-.07,-.38]];
   shapes=[poly([...half,...half.map(([x,y]):Pt=>[-x,-y])])];break;
  }
  case '%':shapes=[ring(-.31,.30),ring(.31,-.30),poly([[-.37,-.42],[-.25,-.50],[.37,.42],[.25,.50]])];break;
  case '=':shapes=[rect(-.42,.09,.42,.27),rect(-.42,-.27,.42,-.09)];break;
  case '+':shapes=[poly([[-.1,.42],[-.1,.1],[-.42,.1],[-.42,-.1],[-.1,-.1],[-.1,-.42],[.1,-.42],[.1,-.1],[.42,-.1],[.42,.1],[.1,.1],[.1,.42]])];break;
 }
 return new T.ExtrudeGeometry(shapes,{depth:.21,bevelEnabled:true,bevelThickness:.04,bevelSize:.035,bevelSegments:3,curveSegments:12}).center();
}
