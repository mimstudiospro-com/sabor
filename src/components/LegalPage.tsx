const CONTACT = "hello@mimstudiospro.com";

function Contact() {
  return (
    <p>
      Questions? Email{" "}
      <a href={`mailto:${CONTACT}`} className="font-bold text-saffron underline underline-offset-4">
        {CONTACT}
      </a>
      .
    </p>
  );
}

export default function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const privacy = kind === "privacy";
  return (
    <article className="mx-auto max-w-3xl pb-4 pt-12">
      <h1 className="text-4xl font-black tracking-tight">{privacy ? "Privacy" : "Terms"}</h1>
      <p className="mt-2 text-sm text-zinc-500">Sabor by mimstudiospro · Last updated December 10, 2026</p>
      <div className="mt-8 space-y-5 leading-relaxed text-zinc-400">
        {privacy ? (
          <>
            <p>
              Sabor publishes food reviews and Top 5 lists. You can read everything published
              here without an account.
            </p>
            <p>
              Sign-in is for the site owner and authorized editors to write and manage reviews.
              If you sign in with Google or email, the authentication provider (Supabase, using
              the shared mimstudiospro account system) processes your email address, display
              name, and sign-in session so the site can recognize you. Your browser stores that
              session to keep you signed in. Published reviews and lists are public.
            </p>
            <p>
              We do not sell personal information. Service providers that host the site and
              database may process technical data, such as IP addresses and request logs, to
              deliver and secure the site.
            </p>
            <p>
              To ask about information connected to an account, or to request its deletion,
              contact us. Deleting an account may not remove reviews already published under
              the studio&apos;s name.
            </p>
          </>
        ) : (
          <>
            <p>
              Sabor is a food-review site by mimstudiospro. Reviews and Top 5 lists reflect the
              author&apos;s opinions and experience at the time of the visit; menus, prices,
              hours, and quality can change, so check with the restaurant before you go.
            </p>
            <p>
              Sign-in is limited to the owner and authorized editors. Keep your credentials to
              yourself and do not use the site to break the law, interfere with its operation,
              or attempt unauthorized access.
            </p>
            <p>
              The writing, photographs, and other content on Sabor belong to mimstudiospro or
              their respective owners. You may link to Sabor and quote briefly with credit;
              republishing content wholesale needs permission.
            </p>
            <p>
              Sabor is provided as-is, without warranties. To the extent allowed by law,
              mimstudiospro is not liable for losses arising from reliance on a review or from
              the site being unavailable. These terms may be updated; the date above will
              change when they are.
            </p>
          </>
        )}
        <Contact />
      </div>
    </article>
  );
}
