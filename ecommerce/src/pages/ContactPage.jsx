import { useState } from 'react';
import { socialLinks, supportEmail } from '../config/storefront';

export default function ContactPage() {
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!supportEmail) {
      setMessageType('error');
      setMessage('Support email is not configured yet. Please try again later.');
      return;
    }

    const subject = String(form.get('subject')).trim();
    const body = [
      `Name: ${String(form.get('name')).trim()}`,
      `Email: ${String(form.get('email')).trim()}`,
      '',
      String(form.get('message')).trim()
    ].join('\n');
    window.location.href = `mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setMessageType('success');
    setMessage('Your email app will open with your message ready to send.');
    event.currentTarget.reset();
  }

  return (
    <main className="contact-page container">
      <header className="contact-heading">
        <p className="eyebrow">WE'RE HERE TO HELP</p>
        <h1>Get in touch</h1>
        <p>Have a question? Send us a note and we’ll point you in the right direction.</p>
      </header>
      <div className="contact-layout">
        <form className="contact-form" onSubmit={submit}>
          <div className="form-group"><label className="form-label" htmlFor="contact-name">Name</label><input id="contact-name" name="name" className="form-control" autoComplete="name" required maxLength={100} /></div>
          <div className="form-group"><label className="form-label" htmlFor="contact-email">Email</label><input id="contact-email" name="email" type="email" className="form-control" autoComplete="email" required maxLength={254} /></div>
          <div className="form-group"><label className="form-label" htmlFor="contact-subject">Subject</label><input id="contact-subject" name="subject" className="form-control" required maxLength={150} /></div>
          <div className="form-group"><label className="form-label" htmlFor="contact-message">Message</label><textarea id="contact-message" name="message" className="form-control contact-message-input" required minLength={10} maxLength={3000} rows="6" /></div>
          {message && <p className={`contact-feedback ${messageType}`} role="status">{message}</p>}
          <button type="submit" className="btn btn-primary">Send message</button>
        </form>
        <aside className="contact-details">
          <h2>Contact details</h2>
          {supportEmail ? <p><span>Email</span><a href={`mailto:${supportEmail}`}>{supportEmail}</a></p> : <p className="contact-unconfigured">Support contact details have not been configured.</p>}
          <div className="contact-socials"><h3>Follow along</h3>{socialLinks.map(link => <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer">{link.label}{!link.configured && link.label === 'Instagram' ? ' (configure account)' : ''}</a>)}</div>
        </aside>
      </div>
    </main>
  );
}
