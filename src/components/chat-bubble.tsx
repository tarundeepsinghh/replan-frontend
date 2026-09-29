import { LogoMark } from "@/components/logo";
import { cn } from "@/lib/utils";

// One message in the onboarding chat: ink bubbles for you, paper bubbles
// with the Replan mark for the coach. Used live and in the goal's history.
export function ChatBubble({
  role,
  text,
  typing = false,
}: {
  role: "user" | "assistant";
  text: string;
  typing?: boolean;
}) {
  return (
    <li className={cn("flex items-end gap-2", role === "user" ? "justify-end" : "justify-start")}>
      {role === "assistant" && <LogoMark className="size-7 shrink-0" />}
      <p
        className={cn(
          "max-w-[85%] px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap",
          role === "user"
            ? "rounded-2xl rounded-br-md bg-foreground text-background"
            : "rounded-2xl rounded-bl-md border bg-card font-display",
        )}
      >
        {text}
        {typing && (
          <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-foreground/60 align-text-bottom" aria-hidden />
        )}
      </p>
    </li>
  );
}
