import styles from './ImageExpansionChapter.module.css';
import {EditorialStroke} from './LandingAccents';

/** One licensed illustrative workspace photograph becomes its own immersive backdrop through
 * native document scrolling. The figure remains a normal DOM image if CSS
 * timelines or motion are unavailable; no overlay, pointer capture or canvas. */
export default function ImageExpansionChapter(){
 return <>
  <section className={styles.statement} aria-labelledby="hd-build-necessary">
   <EditorialStroke />
   <h2 id="hd-build-necessary">Build what’s necessary,<br/>not extra.</h2>
   <p>Thoughtful design. Purposeful engineering. We build websites, apps and software around real needs, making complex things feel simple. Everything your product needs, nothing it doesn’t.</p>
  </section>
  <section className={styles.chapter} aria-label="Creative workspace photograph" data-image-expansion>
  <div className={styles.stage}>
   <figure className={styles.frame}>
    <picture><source media="(max-width:600px)" srcSet="/projects/scroll-chapter/photo-v2/mobile/studio-workspace.webp"/><img src="/projects/scroll-chapter/photo-v2/studio-workspace.webp" width={1800} height={1012} alt="Minimal creative workspace with a computer monitor, camera and warm wood desk" loading="lazy" decoding="async"/></picture>
   </figure>
  </div>
 </section></>;
}
