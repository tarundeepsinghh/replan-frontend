import { PushSync } from "@/components/push-sync";
import { RequireAuth } from "@/components/require-auth";

// Every page in the (app) group needs a login. Route groups (the parentheses)
// organise files without appearing in the URL: this is /goals, not /app/goals.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <RequireAuth>
      <PushSync />
      {children}
    </RequireAuth>
  );
}
