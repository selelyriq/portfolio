import LandingPage from "@/components/Landing/LandingPage";
import VideoSection from "@/components/Landing/VideoSection";
import ProjectsCatalog from "@/components/Projects/ProjectsCatalog";
// The homepage is now one continuous arc: Landing → Reel → Albums, ending on the
// work. The albums catalog (formerly its own /projects page) lives here and
// reveals on scroll-in; see docs/superpowers/specs/2026-12-30-homepage-entrance-
// albums-reveal-design.md. AboutSection is still parked (src/components/About/)
// until there's a decided home for it.

export default function Home() {
  return (
    <main>
      <LandingPage />
      <VideoSection />
      <section id="albums">
        <ProjectsCatalog />
      </section>
    </main>
  );
}
