"use client";

import { useEffect } from "react";
import LandingPage from "@/components/Landing/LandingPage";
import VideoSection from "@/components/Landing/VideoSection";
import GalleryReveal from "@/components/Gallery/GalleryReveal";
import AboutSection from "@/components/About/AboutSection";

export default function Home() {
  useEffect(() => {
    console.log("[page] React hydrated — useEffect running");
  }, []);
  return (
    <main>
      <LandingPage />
      <VideoSection />
      <GalleryReveal />
      <AboutSection />
    </main>
  );
}
