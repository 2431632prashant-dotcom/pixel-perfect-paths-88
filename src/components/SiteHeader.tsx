import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Compass, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";

export function SiteHeader() {
  const { user } = useUser();
  const navigate = useNavigate();
  const qc = useQueryClient();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-sunset text-primary-foreground">
            <Compass className="h-4 w-4" />
          </span>
          Yatra
        </Link>
        <nav className="flex items-center gap-1 text-sm sm:gap-3">
          <Link to="/explore" className="px-2 py-1 text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-semibold" }}>
            Explore
          </Link>
          {user ? (
            <>
              <Link to="/dashboard" className="px-2 py-1 text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-semibold" }}>
                My trips
              </Link>
              <Button size="sm" variant="ghost" onClick={signOut} aria-label="Sign out">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button asChild size="sm" variant="hero">
              <Link to="/auth">Sign in</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
