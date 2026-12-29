/** Bound the single tiny mascot's backing buffer independently of the larger
 * hero. Even a HiDPI phone's 98×84 CSS launcher needs only 74k device pixels. */
export function mantaPixelRatio(width:number,height:number,deviceRatio:number,constrained:boolean):number {
  const w=Math.max(1,Math.ceil(Number.isFinite(width)?width:1));
  const h=Math.max(1,Math.ceil(Number.isFinite(height)?height:1));
  const dpr=Math.min(3,Math.max(1.5,Number.isFinite(deviceRatio)?deviceRatio:1));
  const pixelBudget=constrained?131072:196608;
  // Uniform ratios preserve framing/aspect; Three.setSize also sets gl.viewport.
  return Math.min(dpr,Math.sqrt(pixelBudget/(w*h)));
}
