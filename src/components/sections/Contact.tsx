import { SITE } from '@/data/site';
import { ScrollHeading } from '@/components/interactive/ScrollHeading';
import { ContactSendProvider } from '@/components/interactive/ContactSendContext';
import { ContactBoard } from '@/components/interactive/ContactBoard';
import { ContactForm } from '@/components/interactive/ContactForm';

export function Contact() {
  return (
    <section id="contact" className="section-block">
      <ScrollHeading mode="chars">{SITE.contact.heading}</ScrollHeading>
      <p style={{ fontSize: '18px', maxWidth: '560px', lineHeight: 1.55 }}>
        {SITE.contact.intro}
      </p>
      <ContactSendProvider>
        <ContactBoard />
        <ContactForm />
      </ContactSendProvider>
    </section>
  );
}
