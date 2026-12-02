"use client";
import React from "react";
import { FooterWithModals } from "@/components/home/LegalModals";
import { Header } from "@/components/home/Header";
import { Hero } from "@/components/home/Hero";
import { FeaturesGrid } from "@/components/home/Features";
import { HowItWorks } from "@/components/home/HowItWorks";
import { PricingGrid } from "@/components/home/Pricing";
import { FAQ } from "@/components/home/FAQ";
import { CTA } from "@/components/home/CTA";

export default function Home() {
  return (
    <main className="min-h-screen bg-bg text-text selection:bg-accent/30 font-sans relative overflow-x-clip">
      {/* BACKGROUND DECORATION */}
      <div className="bg-noise pointer-events-none" />
      <div className="fixed top-[-10%] left-1/2 -translate-x-1/2 w-250 max-w-[100vw] h-150 bg-accent/10 blur-[120px] rounded-full pointer-events-none" />
      <Header />
      <Hero />
      <FeaturesGrid />
      <HowItWorks />
      <PricingGrid />
      <FAQ />
      <CTA />
      <FooterWithModals />
    </main>
  );
}
