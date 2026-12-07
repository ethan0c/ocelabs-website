import ContactForm from '@/components/ContactForm';
import Arrow from './Arrow';

/**
 * The enquiry form with its notes beside it: what to send, how fast we
 * answer, and the address for people who would rather just write. Used on
 * Contact and at the foot of Starter. The form itself is the shared one;
 * .s-form only changes how it is set.
 */
export default function Ask({
  id,
  label,
  budgets,
  children,
}: {
  id?: string;
  label: string;
  budgets?: string[];
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="s-grid s-ask">
      <div className="s-ask-side">
        <p className="s-mono s-mute">({label})</p>
        {children}
        <a className="s-ask-mail" href="mailto:hello@ocelabs.xyz" data-lean="">
          hello@ocelabs.xyz <Arrow />
        </a>
      </div>
      <div className="s-form">
        <ContactForm budgets={budgets} />
      </div>
    </section>
  );
}
