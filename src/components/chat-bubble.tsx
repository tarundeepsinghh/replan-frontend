import { CopyButton } from "@/components/copy-button";
import { LogoMark } from "@/components/logo";
import { cn } from "@/lib/utils";

// One message in a chat: ink bubbles for you, paper bubbles with the Replan
// mark for the coach. Used live, in the goal's history and for check-in
// feedback. A coach reply can be copied once it has finished arriving.
export function ChatBubble({
  role,
  text,
  typing = false,
}: {
  role: "user" | "assistant";
  text: string;
  typing?: boolean;
}) {
  const copyable = role === "assistant" && !typing && text.trim().length > 0;
  return (
    <li className={cn("group flex items-end gap-2", role === "user" ? "justify-end" : "justify-start")}>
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
      {copyable && (
        // Always visible on touch screens; on desktop it appears on hover or
        // keyboard focus, so a long chat isn't covered in icons.
        <CopyButton
          text={text}
          label="Copy response"
          className="shrink-0 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
        />
      )}
    </li>
  );
}
