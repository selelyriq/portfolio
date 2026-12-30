import { portfolioData } from "@/data/projects";
import { orderAlbumsForLayout } from "./albumLayout";
import AlbumMasonry from "./AlbumMasonry";
import styles from "./projectsCatalog.module.css";

export default function ProjectsCatalog() {
  const { projects } = portfolioData;
  const ordered = orderAlbumsForLayout(projects);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Albums</h1>
        <p className={styles.subtitle}>{projects.length} series</p>
      </header>

      <AlbumMasonry projects={ordered} />
    </div>
  );
}
