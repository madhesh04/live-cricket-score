import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function AccountPage() {
  const { user, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);

  const deleteAccount = async () => {
    setDeleting(true);
    const { error } = await supabase.rpc("delete_own_account");
    if (error) {
      setDeleting(false);
      toast.error(error.message);
      return;
    }
    const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
    toast.success("Your account has been deleted");
    if (!signOutError) return navigate("/");
    // Sign-out keeps the session if its request fails. The account is gone, so drop it here.
    Object.keys(localStorage)
      .filter((key) => key.endsWith("-auth-token"))
      .forEach((key) => localStorage.removeItem(key));
    window.location.assign("/");
  };

  return (
    <main className="app-surface mx-auto min-h-screen max-w-md space-y-5 bg-background px-4 py-8">
      <Link to="/" className="text-primary underline">Back to matches</Link>
      <h1 className="font-display text-3xl font-bold">Your account</h1>
      {loading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : !isAuthenticated ? (
        <p>
          <Link to="/auth" className="text-primary underline">Sign in</Link> to manage or delete your account.
        </p>
      ) : (
        <>
          <p>Signed in as {user?.email}</p>
          <p className="text-muted-foreground">
            Deleting removes your email address and sign-in. Match records are not linked to accounts
            and remain.
          </p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={deleting}>Delete my account</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={deleteAccount}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
      <p><Link to="/privacy" className="text-primary underline">Privacy policy</Link></p>
    </main>
  );
}
