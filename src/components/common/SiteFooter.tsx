import { Camera } from "lucide-react";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="landing-dark-bg w-full px-6 py-14 text-purple-100/80">
      <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-4">
        {/* Brand */}
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white ring-1 ring-white/15">
              <Camera className="h-4 w-4" />
            </span>
            <span className="font-script text-2xl font-normal tracking-wide text-white">
              Photexa
            </span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-purple-100/70">
            A modern SaaS platform for wedding photographers and studios to
            share private galleries, collect client selections, and deliver
            timeless albums.
          </p>
        </div>

        {/* Product */}
        <div>
          <h3 className="mb-3 font-semibold text-white">Product</h3>
          <ul className="space-y-2 text-sm text-purple-100/75">
            <li>
              <Link href="/#how-it-works" className="transition-colors hover:text-white">
                How It Works
              </Link>
            </li>
            <li>
              <Link href="/#pricing" className="transition-colors hover:text-white">
                Pricing
              </Link>
            </li>
            <li>
              <Link href="/about-us" className="transition-colors hover:text-white">
                About Us
              </Link>
            </li>
            {/* <li>
              <Link href="/login" className="transition-colors hover:text-white">
                Studio Login
              </Link>
            </li> */}
          </ul>
        </div>

        {/* Company */}
        <div>
          <h3 className="mb-3 font-semibold text-white">Company</h3>
          <ul className="space-y-2 text-sm text-purple-100/75">
            <li>
              <Link href="/refund-policy" className="transition-colors hover:text-white">
                Refund Policy
              </Link>
            </li>
            <li>
              <Link href="/privacy-policy" className="transition-colors hover:text-white">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="transition-colors hover:text-white">
                Terms &amp; Conditions
              </Link>
            </li>
            {/* <li>
              <Link href="/register" className="transition-colors hover:text-white">
                Create Account
              </Link>
            </li> */}
          </ul>
        </div>

        {/* Connect */}
        <div>
          <h3 className="mb-3 font-semibold text-white">Connect</h3>
          <ul className="space-y-2 text-sm text-purple-100/75">
            <li>
              <a
                href="mailto:support@photexa.in"
                className="transition-colors hover:text-white"
              >
                Email
              </a>
            </li>
            <li>
              <a
                href="https://wa.me/918400223324"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-white"
              >
                WhatsApp
              </a>
            </li>
            <li>
              <Link href="/contact" className="transition-colors hover:text-white">
                Contact Form
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="mx-auto mt-12 max-w-7xl border-t border-white/10 pt-6 text-center text-sm text-purple-100/60">
        © {new Date().getFullYear()} Photexa (photexa.in) — All rights reserved.
      </div>
    </footer>
  );
}
