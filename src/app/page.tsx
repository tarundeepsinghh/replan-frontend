import { HomeCta } from "@/components/home-cta";
import { TrailIllustration } from "@/components/trail-illustration";

const steps = [
  {
    title: "Say what you want",
    body: "A short conversation, a few questions, and Replan understands where you're starting from and how much time you really have.",
  },
  {
    title: "Get a plan that fits",
    body: "A milestone for every week and small daily tasks for the next two, sized to your week, not an ideal one.",
  },
  {
    title: "Fall behind? It bends",
    body: "Missed a week? The rest of the plan is rebuilt from where you are, instead of being left as a guilty checklist.",
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-12 pb-10 sm:pt-20">
      <section className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="mt-4 text-5xl leading-[1.02] font-semibold text-balance sm:text-6xl">
            Goals that <em className="text-primary">bend</em>,<br />
            not break.
          </h1>
          <p className="mt-6 max-w-md text-lg text-pretty text-muted-foreground">
            Falling off a plan is normal. Replan expects it, and redraws the route from wherever you are, so a bad week
            never means starting over.
          </p>
          <div className="mt-8">
            <HomeCta />
          </div>
        </div>
        <TrailIllustration className="w-full" />
      </section>

      <section aria-label="How it works" className="mt-20 grid gap-10 border-t pt-10 sm:grid-cols-3">
        {steps.map(({ title, body }, i) => (
          <div key={title}>
            <p className="font-display text-5xl font-light text-primary/80">{String(i + 1).padStart(2, "0")}</p>
            <h2 className="mt-3 text-xl font-semibold">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
          </div>
        ))}
      </section>

      {/* The page used to end after step 03; on a phone the only button was
          a long scroll back up. */}
      <section className="mt-20 rounded-2xl border bg-card/60 px-6 py-10 text-center sm:px-10">
        <h2 className="font-display text-3xl font-semibold text-balance sm:text-4xl">
          Your next attempt can be the one that <em className="text-primary">sticks</em>.
        </h2>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">
          Describe the goal in your own words. You&apos;ll have a week-by-week plan in about a minute.
        </p>
        <div className="mt-6 flex justify-center">
          <HomeCta />
        </div>
      </section>
    </div>
  );
}
