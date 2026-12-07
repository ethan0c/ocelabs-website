import type { Metadata } from 'next';
import { clientPrefill, leadByQuestionnaireToken } from '@/lib/studio';
import QForm from './QForm';

export const metadata: Metadata = {
  title: 'Questionnaire — OCE Labs',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

/*
 * The project questionnaire (docs/client-onboarding.txt, Part 1) as a page
 * the client fills in from the recap email. Answers land on the lead. The
 * "how we work" material from the same doc sits underneath.
 */
export default async function QuestionnairePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const lead = await leadByQuestionnaireToken(token);

  if (!lead) {
    return (
      <header className="shell page-head">
        <h1 className="h1 rise rise-1">This link isn&rsquo;t valid.</h1>
        <p className="lede rise rise-2">Reply to our email and we will send a fresh one.</p>
      </header>
    );
  }

  const done = Boolean(lead.questionnaireAt);
  const prefill = done ? {} : clientPrefill(lead.questionnaire);
  const prefilled = Object.keys(prefill).length > 0;

  return (
    <>
      <header className="shell page-head">
        <h1 className="h1 rise rise-1">{done ? 'Thanks, we have your answers.' : 'A few questions.'}</h1>
        <p className="lede rise rise-2">
          {done
            ? 'We’ll send your fixed quote, launch date, and a short agreement to sign within two business days.'
            : `Short answers are fine. Skip anything that doesn\u2019t apply.${prefilled ? ' We\u2019ve added a few answers from our call; please change anything we got wrong.' : ''} Your answers save on this device as you type, so you can come back later.`}
        </p>
      </header>

      {!done && (
        <section className="shell q-wrap">
          <QForm token={token} name={lead.name ?? ''} company={lead.company ?? ''} prefill={prefill} />
        </section>
      )}

      <section className="shell legal q-how">
        <h2>Before we start</h2>
        <p>
          We can start once we have your deposit, this questionnaire, your logo and photos, and any
          existing text you want to keep. That&apos;s when the project timeline begins. If something is
          still missing after a week, we&apos;ll move the launch date back by the same number of days.
        </p>
        <h2>How we work</h2>
        <p>
          We build your site from scratch so it loads quickly and is easy for people and Google to
          understand. Your web address is registered in your name, and you own the site. There&apos;s no
          website-builder subscription; hosting usually costs nothing or a few dollars a month.
        </p>
        <h2>When it&rsquo;s done</h2>
        <p>
          We&apos;ll give you the live site on your own web address, the logins, and a short guide to
          making updates. We&apos;ll fix anything we missed for the period listed in your proposal.
          After that, you can ask us to look after the site on a monthly plan.
        </p>
        <p>Questions? <a href="mailto:hello@ocelabs.xyz" className="text-link">hello@ocelabs.xyz</a></p>
      </section>
    </>
  );
}
