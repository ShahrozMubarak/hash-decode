import styles from './ImageExpansionChapter.module.css';

/** One licensed illustrative photograph becomes its own immersive backdrop through
 * native document scrolling. The figure remains a normal DOM image if CSS
 * timelines or motion are unavailable; no overlay, pointer capture or canvas. */
export default function ImageExpansionChapter(){
 return <section className={styles.chapter} aria-label="Software development photograph" data-image-expansion>
  <div className={styles.stage}>
   <figure className={styles.frame}>
    <picture><source media="(max-width:600px)" srcSet="/projects/scroll-chapter/photo-v1/mobile/development-workspace.webp"/><img src="/projects/scroll-chapter/photo-v1/development-workspace.webp" width={1648} height={928} alt="Close-up photograph of developers discussing code at a computer workstation" loading="lazy" decoding="async"/></picture>
   </figure>
  </div>
 </section>;
}
