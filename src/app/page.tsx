import LandingPage from "@/components/Landing/LandingPage";
import VideoSection from "@/components/Landing/VideoSection";
import GalleryReveal from "@/components/Gallery/GalleryReveal";
// AboutSection is intentionally omitted for now: it sat below ~350 gallery
// photos where virtually no one scrolls. The component is kept in the codebase
// (src/components/About/) so it can be re-added once there's a better home for it.

export default function Home() {
  return (
    <main>
      <LandingPage />
      <VideoSection />
      <GalleryReveal />
    </main>
  );
}
