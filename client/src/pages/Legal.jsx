import { Head, Rows } from './PublicPages.jsx'

const CONTACT = 'guptaji3112006@gmail.com'

export function Privacy() {
  return (
    <>
      <Head title="Privacy policy" text="What DriftWatch stores, why, and how to ask us to delete it. Draft for the beta. Last updated: january 27." />
      <Rows
        items={[
          ['Account data', 'Your email address and a hashed password. Passwords are never stored in plain text.'],
          ['Project data', 'Project names, hashed API keys, and the names of your routes.'],
          ['Schema data', 'Field names and types, status codes, response timing and release names. DriftWatch does not store the values in your responses.'],
          ['Field names', 'Names that look like an email address or an ID are replaced with * before they are sent. Other field names are stored as they are, so avoid putting personal data in them.'],
          ['Email', 'Password reset emails are sent through Brevo. Reset links expire after 30 minutes and work once.'],
          ['Hosting', 'The app runs on Render and the database is MongoDB Atlas. Both are processors acting on our instructions.'],
          ['Retention', 'Account and project data is kept while your account exists. '],
          ['Your rights', `Ask us to access, correct or delete your data at ${CONTACT}. We will reply within 2 days.`],
        ]}
      />
    </>
  )
}

export function Terms() {
  return (
    <>
      <Head title="Terms of service" text="The rules for using DriftWatch during the beta. Draft: have a legal professional review it before relying on it. Last updated: [date]." />
      <Rows
        items={[
          ['The service', 'DriftWatch is a beta tool that compares API response structures and reports changes. It is provided as is, without a guarantee of uptime or accuracy.'],
          ['Your responsibilities', 'Keep your account and API keys secret. Only send data from APIs you own or are allowed to monitor.'],
          ['Acceptable use', 'Do not try to break, overload or access other people\u2019s projects, or use DriftWatch to store personal data you do not need.'],
          ['Your decisions', 'Alerts are information, not instructions. You remain responsible for accepting changes, releases and your own API.'],
          ['Availability', 'The free beta may be slow, restart or lose events. Do not rely on it as your only safety check.'],
          ['Ending access', `You can delete your account at any time by contacting ${CONTACT}. We may suspend accounts that break these terms.`],
          ['Liability', 'To the extent the law allows, DriftWatch is not liable for losses caused by the service, including missed alerts or changes to your API.'],
          ['Changes', 'We may update these terms. Material changes will be announced in the changelog before they apply.'],
        ]}
      />
    </>
  )
}
