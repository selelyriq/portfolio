"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import styles from "./header.module.css";

const NAV_ITEMS = [
  { label: "Gallery", href: "/#gallery-section" },
  { label: "Albums", href: "/projects" },
];

const SOCIAL_ITEMS = [
  { label: "Instagram", href: "https://www.instagram.com/lyriqsele/", icon: "📷" },
];

export default function Header() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  function toggleMobile() {
    console.log("[Header] toggleMobile fired, mobileOpen will become:", !mobileOpen);
    setMobileOpen((prev) => !prev);
  }

  function closeMobile() {
    setMobileOpen(false);
  }

  // Gallery lives on the homepage now. On "/", intercept and smooth-scroll to
  // the section; from any other route let the "/#gallery-section" link navigate
  // home and the browser resolve the hash.
  function handleNavClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) {
    closeMobile();
    if (href === "/#gallery-section" && pathname === "/") {
      e.preventDefault();
      document
        .getElementById("gallery-section")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  }

  function handleLogoClick(e: React.MouseEvent<HTMLAnchorElement>) {
    closeMobile();
    if (pathname === "/") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        {/* Logo */}
        <Link href="/" className={styles.logo} onClick={handleLogoClick}>
          <Image
            src="/logo.png"
            alt="Lyriq Sele"
            height={36}
            width={64}
            className={styles.logoImage}
            priority
          />
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Main navigation">
          <ul className={styles.nav}>
            {NAV_ITEMS.map(({ label, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={(e) => handleNavClick(e, href)}
                  className={
                    styles.navLink +
                    (isActive(href) ? " " + styles.navLinkActive : "")
                  }
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Desktop social */}
        <span className={styles.divider} aria-hidden="true" />
        <ul className={styles.social} aria-label="Social links">
          {SOCIAL_ITEMS.map(({ label, href, icon }) => (
            <li key={label}>
              <a
                href={href}
                className={styles.socialLink}
                aria-label={label}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
              >
                {icon}
              </a>
            </li>
          ))}
        </ul>

        {/* Mobile toggle */}
        <button
          className={
            styles.menuToggle +
            (mobileOpen ? " " + styles.menuToggleOpen : "")
          }
          onClick={toggleMobile}
          onTouchEnd={(e) => { e.preventDefault(); toggleMobile(); }}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {/* Mobile drawer */}
      <div
        className={
          styles.mobileMenu +
          (mobileOpen ? " " + styles.mobileMenuOpen : "")
        }
        aria-hidden={!mobileOpen}
      >
        {NAV_ITEMS.map(({ label, href }) => (
          <Link
            key={href}
            href={href}
            className={
              styles.mobileNavLink +
              (isActive(href) ? " " + styles.mobileNavLinkActive : "")
            }
            onClick={(e) => handleNavClick(e, href)}
          >
            {label}
          </Link>
        ))}
        <div className={styles.mobileSocialRow}>
          {SOCIAL_ITEMS.map(({ label, href, icon }) => (
            <a
              key={label}
              href={href}
              className={styles.mobileSocialLink}
              aria-label={label}
              target={href.startsWith("http") ? "_blank" : undefined}
              rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
              onClick={closeMobile}
            >
              {icon}
            </a>
          ))}
        </div>
      </div>
    </header>
  );
}
