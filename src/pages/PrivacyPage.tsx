import { Link } from "react-router-dom";

const SUPPORT = import.meta.env.VITE_SUPPORT_EMAIL as string | undefined;

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-2">
    <h2 className="font-display text-xl font-semibold">{title}</h2>
    {children}
  </section>
);

export default function PrivacyPage() {
  return (
    <main className="app-surface mx-auto min-h-screen max-w-2xl space-y-6 bg-background px-4 py-8 leading-relaxed">
      <Link to="/" className="text-primary underline">Back to matches</Link>
      <header>
        <h1 className="font-display text-3xl font-bold">Privacy policy</h1>
        <p className="text-muted-foreground">NeoScorer. Last updated 25 December 2026.</p>
      </header>

      <Section title="What we collect">
        <p>
          If you create an account, your email address and password. The password is stored only in
          scrambled (hashed) form. We also store your role: viewer or admin.
        </p>
        <p>
          Admins enter team names, player names, jersey numbers, venues and ball-by-ball match
          records. <strong>Anyone can see these</strong>, without an account.
        </p>
        <p>Your appearance choices are saved on your device only.</p>
      </Section>

      <Section title="What we do not do">
        <p>We show no third-party adverts, use no analytics or tracking tools, and do not sell data.</p>
      </Section>

      <Section title="Who processes it">
        <p>
          Supabase stores accounts and match records. Vercel hosts the website. Both receive technical
          information such as your IP address when you use the app. Data is sent over encrypted
          (HTTPS) connections.
        </p>
      </Section>

      <Section title="Keeping and deleting">
        <p>
          We keep your account until you delete it. You can{" "}
          <Link to="/account" className="text-primary underline">delete your account</Link> at any time;
          your email address and role are removed. Match records are not linked to accounts and remain. If
          you are the only admin, make another account an admin first.
        </p>
        <p>If your name appears in a match as a player and you want it removed, contact us.</p>
      </Section>

      <Section title="Contact">
        {SUPPORT ? (
          <p><a className="text-primary underline" href={`mailto:${SUPPORT}`}>{SUPPORT}</a></p>
        ) : (
          <p>Use the developer email address shown on NeoScorer's Google Play listing.</p>
        )}
      </Section>
    </main>
  );
}
