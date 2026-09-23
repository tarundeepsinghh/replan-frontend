import { CalendarCheckIcon, MessageCircleIcon, RefreshCwIcon } from "lucide-react";
import { ApiStatus } from "@/components/api-status";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const steps = [
  {
    icon: MessageCircleIcon,
    title: "Describe your goal",
    body: "A short conversation, a few questions, and Replan understands where you're starting from.",
  },
  {
    icon: CalendarCheckIcon,
    title: "Get a real plan",
    body: "Weekly milestones broken into small daily tasks, sized to the time you actually have.",
  },
  {
    icon: RefreshCwIcon,
    title: "Fall behind? It replans",
    body: "Missed a week? The rest of the plan is rebuilt from where you are, not left as a dead checklist.",
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-16 sm:py-24">
      <section className="max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Goals that adapt when life happens.
        </h1>
        <p className="mt-4 text-lg text-pretty text-muted-foreground">
          Falling off a plan is normal. Replan expects it, and gets you back on track with a plan
          that fits the week you&apos;re actually having.
        </p>
      </section>

      <section aria-label="How it works" className="mt-12 grid gap-4 sm:grid-cols-3">
        {steps.map(({ icon: Icon, title, body }) => (
          <Card key={title}>
            <CardHeader>
              <span className="mb-2 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{body}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>

      <ApiStatus className="mt-auto pt-16" />
    </div>
  );
}
