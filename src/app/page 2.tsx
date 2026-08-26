import { FitnessPageLayout, type FitnessPageConfig } from "@/components/fitness-page-layout";

const pageConfig: FitnessPageConfig = {
  brand: {
    background: "#F8F7F2",
    foreground: "#19231E",
    primary: "#E15D3F",
    muted: "#66736A",
    surface: "#FFFFFF",
    headingFont: "sans",
    bodyFont: "sans",
  },
  sections: [
    {
      id: "hero",
      layout: "textLeftImageRight",
      paddingTop: "xl",
      paddingBottom: "xl",
      animation: { speed: "normal", fade: true, shift: "up", hover: "scale" },
      content: {
        eyebrow: "Training, reimagined",
        heading: "Build strength that carries into real life.",
        body: "A personal training experience shaped around your goals, your schedule, and the way you want to feel.",
        actions: [
          { label: "Book a free consult", href: "#contact" },
          { label: "Explore programs", href: "#programs", variant: "outline" },
        ],
        stat: { value: "4.9/5", label: "average member rating" },
      },
      media: { src: "/images/fitness-hero.svg", alt: "Illustration of an athlete exercising with a kettlebell", aspect: "portrait", priority: true },
    },
    {
      id: "programs",
      layout: "textRightImageLeft",
      background: "#E8EEE7",
      paddingTop: "lg",
      paddingBottom: "lg",
      animation: { speed: "subtle", fade: true, shift: "left", hover: "lift" },
      content: {
        eyebrow: "A better baseline",
        heading: "Coaching that meets you where you are.",
        body: "Progress comes from a plan you can sustain. We pair clear programming with feedback that keeps every session purposeful.",
        bullets: ["Personalized movement plans", "Small-group accountability", "Progress you can measure", "Flexible weekly schedules"],
      },
      media: { src: "/images/fitness-program.svg", alt: "Illustration of a trainer coaching a member", aspect: "video" },
    },
    {
      id: "contact",
      layout: "centeredVertical",
      paddingTop: "xl",
      paddingBottom: "xl",
      animation: { speed: "normal", fade: true, shift: "up", scale: 0.96 },
      content: {
        eyebrow: "Your first session is on us",
        heading: "Ready to train with intention?",
        body: "Tell us where you are today and where you want to go. We’ll build the next step together.",
        actions: [{ label: "Start your journey", href: "mailto:hello@example.com" }],
      },
    },
  ],
};

export default function Home() {
  return <FitnessPageLayout config={pageConfig} />;
}
